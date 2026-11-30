import config from '@/payload.config'
import type { Appointment } from '@/payload-types'
import { sql } from '@payloadcms/db-sqlite'
import { createHmac } from 'node:crypto'
import { getPayload, type Payload } from 'payload'
import {
  bookingDates,
  bookingHours,
  bookingLeadHours,
  bookingSlot,
  bookingStart,
  cancellableStatuses,
  normalizeBookingReference,
  type BookingAvailability,
  type BookingReceipt,
} from './booking'

export function getBookingPayload() {
  return getPayload({ config })
}

export function referenceForRequest(requestId: string, secret: string) {
  const code = createHmac('sha256', secret)
    .update(`booking:${requestId}`)
    .digest('hex')
    .slice(0, 16)
  return normalizeBookingReference(`AR${code}`)
}

export async function getBookingAvailability(
  payload: Payload,
  now = new Date(),
): Promise<BookingAvailability> {
  const settings = await payload.findGlobal({ slug: 'booking-settings', depth: 0 })
  if (settings.enabled === false) return { enabled: false, days: [] }

  const dates = bookingDates(now)
  const closedDates = new Set(settings.closedDates?.split(/\s+/).filter(Boolean))
  const configuredHours = settings.hours?.split(',').map((hour) => hour.trim()) ?? bookingHours
  const hours = bookingHours.filter((hour) => configuredHours.includes(hour))
  const earliest = now.getTime() + bookingLeadHours * 60 * 60 * 1000

  const occupied = await payload.find({
    collection: 'appointments',
    where: {
      and: [
        { visitDate: { greater_than_equal: dates[0] } },
        { visitDate: { less_than_equal: dates[dates.length - 1] } },
        { slotKey: { exists: true } },
      ],
    },
    select: { slotKey: true },
    depth: 0,
    pagination: false,
  })
  const slots = new Set(occupied.docs.map(({ slotKey }) => slotKey))
  const days = dates
    .filter((date) => !closedDates.has(date))
    .map((date) => ({
      date,
      hours: hours.filter(
        (hour) => bookingStart(date, hour) >= earliest && !slots.has(bookingSlot(date, hour)),
      ),
    }))
    .filter((day) => day.hours.length > 0)

  return { enabled: true, days }
}

export async function findBooking(payload: Payload, reference: string) {
  const { docs } = await payload.find({
    collection: 'appointments',
    where: { reference: { equals: reference } },
    limit: 1,
    depth: 0,
  })
  return docs[0]
}

export function bookingReceipt(appointment: Appointment): BookingReceipt {
  const { reference, visitDate, visitTime, service, status } = appointment
  return {
    reference: reference || '',
    visitDate,
    visitTime,
    service,
    status,
    canCancel:
      cancellableStatuses.some((value) => value === status) &&
      bookingStart(visitDate, visitTime) > Date.now(),
  }
}

export async function cancelBooking(payload: Payload, appointment: Appointment) {
  // Compare the state and slot at write time so a simultaneous staff update wins cleanly.
  const result = await payload.db.drizzle.run(sql`UPDATE appointments
    SET status = 'iptal', slot_key = NULL, updated_at = ${new Date().toISOString()}
    WHERE id = ${appointment.id} AND status IN ('bekliyor', 'onaylandi')
      AND phone = ${appointment.phone} AND slot_key = ${appointment.slotKey}
      AND unixepoch(visit_date || 'T' || visit_time || ':00+03:00') > unixepoch('now')`)
  return result.rowsAffected > 0
}
