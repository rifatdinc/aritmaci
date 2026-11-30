'use server'

import {
  bookingSlot,
  isBookingDate,
  isBookingHour,
  isBookingService,
  normalizeBookingPhone,
  normalizeBookingReference,
  type BookingAvailability,
  type BookingReceipt,
} from '@/lib/booking'
import {
  bookingReceipt,
  cancelBooking,
  findBooking,
  getBookingAvailability,
  getBookingPayload,
  referenceForRequest,
} from '@/lib/booking-server'
import { redirectWithBookingState } from './native-state'

type BookingField = 'service' | 'slot' | 'fullName' | 'phone' | 'district' | 'note'
type BookingValues = Record<BookingField, string>

export type BookingState = {
  error?: string
  field?: BookingField
  values?: BookingValues
  availability?: BookingAvailability
  receipt?: BookingReceipt
}

export type LookupState = {
  error?: string
  code?: string
  phone?: string
  receipt?: BookingReceipt
}

function text(form: FormData, name: string, length: number) {
  const value = form.get(name)
  return typeof value === 'string' ? value.trim().slice(0, length + 1) : ''
}

export async function createBooking(
  requestId: string,
  _previous: BookingState,
  form: FormData,
): Promise<BookingState> {
  const result = await saveBooking(requestId, form)
  if (form.get('native') === '1') {
    const { availability: _availability, ...state } = result
    await redirectWithBookingState('/randevu', state)
  }
  return result
}

async function saveBooking(requestId: string, form: FormData): Promise<BookingState> {
  const values = {
    service: text(form, 'service', 16),
    slot: text(form, 'slot', 16),
    fullName: text(form, 'fullName', 100),
    phone: text(form, 'phone', 30),
    district: text(form, 'district', 100),
    note: text(form, 'note', 500),
  }
  const { service, slot, fullName, district, note } = values
  const phone = normalizeBookingPhone(values.phone)
  const [visitDate, visitTime] = slot.split('T')
  if (text(form, 'website', 100)) return { error: 'Talep gönderilemedi. Lütfen tekrar deneyin.' }
  const error = (field: BookingField, message: string) => ({ field, error: message, values })
  if (!isBookingService(service)) return error('service', 'Bir hizmet seçin.')
  if (
    !visitDate ||
    !visitTime ||
    !isBookingDate(visitDate) ||
    !isBookingHour(visitTime) ||
    slot !== bookingSlot(visitDate, visitTime)
  ) {
    return error('slot', 'Uygun bir gün ve saat seçin.')
  }
  if (fullName.length < 2 || fullName.length > 100) return error('fullName', 'Ad soyadınızı girin.')
  if (!phone)
    return error('phone', 'Türkiye alan koduyla birlikte geçerli bir telefon numarası girin.')
  if (district.length < 2 || district.length > 100)
    return error('district', 'İl ve ilçenizi girin.')
  if (note.length > 500) return error('note', 'Notunuzu 500 karakterle sınırlayın.')

  try {
    const payload = await getBookingPayload()
    const reference = referenceForRequest(requestId, payload.secret)
    const sameRequest = async () => {
      const appointment = await findBooking(payload, reference)
      return appointment &&
        appointment.phone === phone &&
        appointment.service === service &&
        appointment.visitDate === visitDate &&
        appointment.visitTime === visitTime
        ? bookingReceipt(appointment)
        : undefined
    }
    const existing = await sameRequest()
    if (existing) return { receipt: existing }

    const isAvailable = (availability: BookingAvailability) =>
      availability.days.some((day) => day.date === visitDate && day.hours.includes(visitTime))
    const unavailable = (availability: BookingAvailability): BookingState => ({
      ...error(
        'slot',
        availability.enabled
          ? 'Bu saat artık müsait değil. Takvimden başka bir saat seçin.'
          : 'Online randevu şu anda kapalı. Bizi telefonla arayabilirsiniz.',
      ),
      values: { ...values, slot: '' },
      availability,
    })
    const availability = await getBookingAvailability(payload)
    if (!isAvailable(availability)) return unavailable(availability)

    try {
      const appointment = await payload.create({
        collection: 'appointments',
        disableTransaction: true,
        data: {
          reference,
          visitDate,
          visitTime,
          service,
          fullName,
          phone,
          district,
          note,
          status: 'bekliyor',
        },
      })
      return { receipt: bookingReceipt(appointment) }
    } catch (cause) {
      const duplicate = await sameRequest()
      if (duplicate) return { receipt: duplicate }
      const latest = await getBookingAvailability(payload)
      if (!isAvailable(latest)) return unavailable(latest)
      throw cause
    }
  } catch (cause) {
    console.error('Appointment creation failed', cause instanceof Error ? cause.name : '')
    return { error: 'Randevu kaydedilemedi. Biraz sonra tekrar deneyin veya bizi arayın.', values }
  }
}

export async function lookupBooking(_previous: LookupState, form: FormData): Promise<LookupState> {
  const result = await queryBooking(form)
  if (form.get('native') === '1') await redirectWithBookingState('/randevu/sorgula', result)
  return result
}

async function queryBooking(form: FormData): Promise<LookupState> {
  const code = text(form, 'reference', 32)
  const phone = text(form, 'phone', 30)
  const values = { code, phone }
  const reference = normalizeBookingReference(code)
  const normalizedPhone = normalizeBookingPhone(phone)
  if (!reference || !normalizedPhone) {
    return {
      ...values,
      error: 'Takip kodunu ve randevuda kullandığınız telefon numarasını kontrol edin.',
    }
  }

  try {
    const payload = await getBookingPayload()
    const appointment = await findBooking(payload, reference)
    if (!appointment || normalizeBookingPhone(appointment.phone) !== normalizedPhone) {
      return {
        ...values,
        error: 'Randevu bulunamadı. Takip kodunu ve telefon numarasını kontrol edin.',
      }
    }

    if (form.get('intent') === `cancel:${reference}` && appointment.status !== 'iptal') {
      const cancelled = await cancelBooking(payload, appointment)
      const latest = await findBooking(payload, reference)
      return {
        ...values,
        receipt: latest && bookingReceipt(latest),
        error:
          cancelled || latest?.status === 'iptal'
            ? undefined
            : 'Randevu iptal edilemedi. Güncel durumu kontrol edin veya bizi arayın.',
      }
    }

    return { ...values, receipt: bookingReceipt(appointment) }
  } catch (cause) {
    console.error('Appointment lookup failed', cause instanceof Error ? cause.name : '')
    return { ...values, error: 'Randevuya şu anda erişilemiyor. Tekrar deneyin veya bizi arayın.' }
  }
}
