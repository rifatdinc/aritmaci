'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import {
  bookingServices,
  bookingSlot,
  formatBookingDate,
  type BookingAvailability,
  type BookingService,
} from '@/lib/booking'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clipboard } from 'lucide-react'
import Link from 'next/link'
import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createBooking, type BookingState } from './actions'
import { BookingSummary } from './BookingSummary'

const dayPageSize = 5
const subscribeToHydration = () => () => {}
const datePart = (date: string) => new Date(`${date}T00:00:00Z`)
const dayName = new Intl.DateTimeFormat('tr-TR', { weekday: 'short', timeZone: 'UTC' })
const monthName = new Intl.DateTimeFormat('tr-TR', { month: 'long', timeZone: 'UTC' })
const shortDate = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

export function BookingForm({
  requestId,
  initialAvailability,
  initialService,
  initialState,
  phoneHref,
  phoneDisplay,
}: {
  requestId: string
  initialAvailability: BookingAvailability
  initialService: BookingService
  initialState?: BookingState
  phoneHref: string
  phoneDisplay: string
}) {
  const [state, action, pending] = useActionState(
    createBooking.bind(null, requestId),
    initialState ?? {},
    '/randevu',
  )
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  )
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSlot, setSelectedSlot] = useState<string>()
  const [service, setService] = useState(state.values?.service || initialService)
  const [contact, setContact] = useState(() => ({
    fullName: state.values?.fullName ?? '',
    phone: state.values?.phone ?? '',
    district: state.values?.district ?? '',
    note: state.values?.note ?? '',
  }))
  const [copied, setCopied] = useState('')
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const errorSummary = useRef<HTMLParagraphElement>(null)
  const code = useRef<HTMLElement>(null)
  const { days, enabled } = state.availability ?? initialAvailability
  const restoredSlot = state.values?.slot ?? ''
  const currentDay =
    days.find(({ date }) => date === (selectedDate || restoredSlot.slice(0, 10))) ?? days[0]
  const candidateSlot = selectedSlot ?? restoredSlot
  const currentSlot = currentDay?.hours.some(
    (hour) => bookingSlot(currentDay.date, hour) === candidateSlot,
  )
    ? candidateSlot
    : ''
  const page = Math.max(0, Math.floor(days.indexOf(currentDay) / dayPageSize))
  const visibleDays = days.slice(page * dayPageSize, (page + 1) * dayPageSize)

  useEffect(() => {
    if (state.receipt) resultHeading.current?.focus()
    else if (state.error) errorSummary.current?.focus()
  }, [state])

  async function copyReference(reference: string) {
    try {
      await navigator.clipboard.writeText(reference)
      setCopied('Takip kodu kopyalandı.')
    } catch {
      const selection = window.getSelection()
      if (code.current && selection) selection.selectAllChildren(code.current)
      setCopied('Takip kodunu seçip kopyalayabilirsiniz.')
    }
  }

  function changePage(next: number) {
    setSelectedDate(days[next * dayPageSize].date)
    setSelectedSlot('')
  }

  if (state.receipt) {
    const { receipt } = state
    return (
      <section className="booking-panel booking-result rounded-xl border bg-card text-card-foreground shadow-xs">
        <span className="booking-result-icon">
          <Check aria-hidden="true" size={24} />
        </span>
        <h2 ref={resultHeading} tabIndex={-1}>
          Randevu talebiniz alındı
        </h2>
        <p>Ekibimiz ziyaret saatini ve adresi doğrulamak için sizi arayacak.</p>
        <BookingSummary receipt={receipt} />
        <div className="booking-reference">
          <div>
            <span>Takip kodunuz</span>
            <code ref={code}>{receipt.reference}</code>
          </div>
          <Button type="button" variant="outline" onClick={() => copyReference(receipt.reference)}>
            <Clipboard size={16} aria-hidden="true" /> Kopyala
          </Button>
        </div>
        <p className="booking-help">
          Durumu sorgulamak veya randevuyu iptal etmek için bu kodu saklayın.
        </p>
        <p role="status" className="booking-copy-status">
          {copied}
        </p>
        <Button asChild>
          <Link href="/randevu/sorgula">Randevu durumunu sorgula</Link>
        </Button>
      </section>
    )
  }

  if (!currentDay) {
    return (
      <section className="booking-panel booking-result rounded-xl border bg-card text-card-foreground shadow-xs">
        <span className="booking-result-icon">
          <CalendarDays aria-hidden="true" size={24} />
        </span>
        <h2>{enabled ? 'Şu anda müsait saat yok' : 'Online randevu geçici olarak kapalı'}</h2>
        <p>Uygun bir ziyaret saati için bizi arayabilirsiniz.</p>
        <Button asChild>
          <a href={phoneHref}>{phoneDisplay}</a>
        </Button>
      </section>
    )
  }

  const invalidProps = (field: BookingState['field']) => ({
    'aria-invalid': state.field === field && Boolean(state.error) ? true : undefined,
    'aria-describedby': state.field === field && state.error ? 'booking-error' : undefined,
  })

  return (
    <form
      action={action}
      className="booking-panel rounded-xl border bg-card text-card-foreground shadow-xs"
      aria-labelledby="booking-form-title"
      aria-busy={pending}
    >
      <input type="hidden" name="native" value={hydrated ? '0' : '1'} />
      <div className="booking-panel-heading">
        <h2 id="booking-form-title">Randevu talebi oluştur</h2>
        <p>Ekibimiz ziyaret saatini telefonla doğrulayacak.</p>
      </div>
      {state.error && (
        <p id="booking-error" className="booking-error" tabIndex={-1} ref={errorSummary}>
          {state.error}
        </p>
      )}
      <fieldset className="booking-group" disabled={pending}>
        <legend>Hizmet seçin</legend>
        <div className="booking-services">
          {bookingServices.map(({ value, label, detail }) => (
            <label className="booking-choice booking-service" key={value}>
              <input
                type="radio"
                name="service"
                value={value}
                required
                checked={value === service}
                onChange={() => setService(value)}
                {...invalidProps('service')}
              />
              <span className="booking-service-copy">
                <strong>{label}</strong>
                <small>{detail}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="booking-group booking-schedule" disabled={pending}>
        <legend>Gün ve saat seçin</legend>
        <noscript>
          <style>{'.booking-enhanced-calendar { display: none }'}</style>
          <label className="booking-field">
            Müsait gün ve saat <span aria-hidden="true">*</span>
            <NativeSelect
              className="w-full"
              name="slot"
              defaultValue={currentSlot}
              required
              {...invalidProps('slot')}
            >
              <option value="">Seçin</option>
              {days.map(({ date, hours }) => (
                <optgroup key={date} label={formatBookingDate(date)}>
                  {hours.map((hour) => (
                    <option key={hour} value={bookingSlot(date, hour)}>
                      {hour}
                    </option>
                  ))}
                </optgroup>
              ))}
            </NativeSelect>
          </label>
        </noscript>
        <div className="booking-enhanced-calendar">
          <div className="booking-period">
            <span aria-live="polite">
              {shortDate.format(datePart(visibleDays[0].date))}
              {visibleDays.length > 1 &&
                ` – ${shortDate.format(datePart(visibleDays[visibleDays.length - 1].date))}`}
            </span>
            <div>
              <Button
                size="icon"
                variant="outline"
                className="booking-page-button"
                type="button"
                aria-label="Önceki günler"
                aria-disabled={page === 0}
                onClick={() => page > 0 && changePage(page - 1)}
              >
                <ChevronLeft size={19} aria-hidden="true" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="booking-page-button"
                type="button"
                aria-label="Sonraki günler"
                aria-disabled={(page + 1) * dayPageSize >= days.length}
                onClick={() => (page + 1) * dayPageSize < days.length && changePage(page + 1)}
              >
                <ChevronRight size={19} aria-hidden="true" />
              </Button>
            </div>
          </div>
          <div className="booking-days">
            {visibleDays.map(({ date }) => (
              <Button
                key={date}
                variant={date === currentDay.date ? 'default' : 'outline'}
                className="booking-day"
                type="button"
                aria-label={formatBookingDate(date)}
                aria-pressed={date === currentDay.date}
                onClick={() => {
                  if (date === currentDay.date) return
                  setSelectedDate(date)
                  setSelectedSlot('')
                }}
              >
                <span>{dayName.format(datePart(date))}</span>
                <strong>{Number(date.slice(-2))}</strong>
                <span>{monthName.format(datePart(date))}</span>
              </Button>
            ))}
          </div>
          <fieldset className="booking-hours">
            <legend>{shortDate.format(datePart(currentDay.date))} için müsait saatler</legend>
            <div className="booking-time-options">
              {currentDay.hours.map((hour) => {
                const slot = bookingSlot(currentDay.date, hour)
                return (
                  <label className="booking-choice booking-hour" key={slot}>
                    <input
                      type="radio"
                      name={hydrated ? 'slot' : undefined}
                      required={hydrated}
                      value={slot}
                      checked={currentSlot === slot}
                      onChange={() => setSelectedSlot(slot)}
                      {...invalidProps('slot')}
                    />
                    <span>{hour}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        </div>
      </fieldset>

      <fieldset className="booking-group" disabled={pending}>
        <legend>İletişim bilgileri</legend>
        <div className="booking-fields">
          <label className="booking-field">
            <span>
              Ad soyad <span aria-hidden="true">*</span>
            </span>
            <Input
              className="h-11 text-base md:text-sm"
              name="fullName"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
              value={contact.fullName}
              onChange={(event) => setContact({ ...contact, fullName: event.target.value })}
              {...invalidProps('fullName')}
            />
          </label>
          <label className="booking-field">
            <span>
              Telefon <span aria-hidden="true">*</span>
            </span>
            <Input
              className="h-11 text-base md:text-sm"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              maxLength={30}
              placeholder="05XX XXX XX XX"
              value={contact.phone}
              onChange={(event) => setContact({ ...contact, phone: event.target.value })}
              {...invalidProps('phone')}
            />
          </label>
          <label className="booking-field booking-wide">
            <span>
              İl / ilçe <span aria-hidden="true">*</span>
            </span>
            <Input
              className="h-11 text-base md:text-sm"
              name="district"
              autoComplete="address-level2"
              required
              minLength={2}
              maxLength={100}
              placeholder="Ör. Kocaeli / Gölcük"
              value={contact.district}
              onChange={(event) => setContact({ ...contact, district: event.target.value })}
              {...invalidProps('district')}
            />
          </label>
          <label className="booking-field booking-wide">
            <span>
              Not <small>(isteğe bağlı)</small>
            </span>
            <Textarea
              className="resize-y text-base md:text-sm"
              name="note"
              rows={2}
              maxLength={500}
              value={contact.note}
              onChange={(event) => setContact({ ...contact, note: event.target.value })}
              {...invalidProps('note')}
            />
          </label>
        </div>
      </fieldset>
      <div className="booking-trap" aria-hidden="true">
        <label>
          Web sitesi <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="booking-submit">
        <p className="booking-help">
          İletişim bilgilerinizi ziyaret talebinizi yönetmek için kullanırız.
        </p>
        <Button size="lg" type="submit" disabled={pending}>
          {pending ? 'Gönderiliyor…' : 'Randevu talebi gönder'}
        </Button>
      </div>
    </form>
  )
}
