export const bookingServices = [
  { value: 'kesif', label: 'Ücretsiz keşif', detail: 'Yerinde su analizi ve cihaz önerisi' },
  { value: 'bakim', label: 'Filtre bakımı', detail: 'Filtre değişimi ve cihaz kontrolü' },
  { value: 'servis', label: 'Teknik servis', detail: 'Kurulum veya arıza desteği' },
] as const

export const bookingStatuses = [
  { value: 'bekliyor', label: 'Onay bekliyor' },
  { value: 'onaylandi', label: 'Onaylandı' },
  { value: 'tamamlandi', label: 'Tamamlandı' },
  { value: 'iptal', label: 'İptal edildi' },
] as const

export const bookingHours = ['09:00', '11:00', '14:00', '16:00'] as const
export const bookingHorizon = 30
export const bookingLeadHours = 24
export const cancellableStatuses = ['bekliyor', 'onaylandi'] as const

export type BookingService = (typeof bookingServices)[number]['value']
export type BookingStatus = (typeof bookingStatuses)[number]['value']
export type BookingDay = { date: string; hours: string[] }
export type BookingAvailability = { enabled: boolean; days: BookingDay[] }
export type BookingReceipt = {
  reference: string
  visitDate: string
  visitTime: string
  service: BookingService
  status: BookingStatus
  canCancel: boolean
}

const istanbulDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export const bookingDateLabel = new Intl.DateTimeFormat('tr-TR', {
  dateStyle: 'full',
  timeZone: 'UTC',
})

export function isBookingDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

export function isBookingHour(value: string): value is (typeof bookingHours)[number] {
  return bookingHours.some((hour) => hour === value)
}

export function isBookingService(value: string): value is BookingService {
  return bookingServices.some((service) => service.value === value)
}

export function bookingSlot(date: string, hour: string) {
  return `${date}T${hour}`
}

export function bookingStart(date: string, hour: string) {
  // Public dates are modern Türkiye local dates (UTC+03:00).
  return new Date(`${bookingSlot(date, hour)}:00+03:00`).getTime()
}

export function formatBookingDate(date: string) {
  return bookingDateLabel.format(new Date(`${date}T00:00:00Z`))
}

export function bookingDates(now: Date) {
  const date = new Date(`${istanbulDate.format(now)}T00:00:00Z`)
  return Array.from({ length: bookingHorizon }, (_, offset) => {
    const day = new Date(date)
    day.setUTCDate(day.getUTCDate() + offset + 1)
    return day
  })
    .filter((day) => day.getUTCDay() !== 0 && day.getUTCDay() !== 6)
    .map((day) => day.toISOString().slice(0, 10))
}

export function normalizeBookingPhone(value: string) {
  if (!/^[+\d\s().-]{10,30}$/.test(value)) return ''
  const digits = value.replace(/\D/g, '').replace(/^(?:(?:0090|90)0?|0)(?=[2-5]\d{9}$)/, '')
  return /^[2-5]\d{9}$/.test(digits) ? `+90${digits}` : ''
}

export function normalizeBookingReference(value: string) {
  const code = value.toUpperCase().replace(/[\s-]/g, '')
  if (!/^AR[0-9A-F]{16}$/.test(code)) return ''
  return `AR-${code.slice(2, 6)}-${code.slice(6, 10)}-${code.slice(10, 14)}-${code.slice(14)}`
}
