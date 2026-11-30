import { getBookingAvailability, getBookingPayload } from '@/lib/booking-server'
import { describe, expect, it } from 'vitest'

describe('Service availability', () => {
  it('honors Türkiye time, the notice period, closures and the online switch', async () => {
    const payload = await getBookingPayload()
    const now = new Date('2026-11-30T08:15:00Z')

    const initial = await getBookingAvailability(payload, now)
    expect(initial.days[0]).toEqual({ date: '2026-12-01', hours: ['14:00', '16:00'] })
    expect(initial.days.some(({ date }) => date === '2026-12-05')).toBe(false)
    expect(initial.days.at(-1)?.date).toBe('2026-12-30')

    await payload.updateGlobal({
      slug: 'booking-settings',
      data: { enabled: true, hours: '14:00', closedDates: '2026-12-01' },
    })
    const narrowed = await getBookingAvailability(payload, now)
    expect(narrowed.days[0]).toEqual({ date: '2026-12-02', hours: ['14:00'] })

    await payload.updateGlobal({ slug: 'booking-settings', data: { enabled: false } })
    await expect(getBookingAvailability(payload, now)).resolves.toEqual({
      enabled: false,
      days: [],
    })
    await payload.destroy()
  })
})
