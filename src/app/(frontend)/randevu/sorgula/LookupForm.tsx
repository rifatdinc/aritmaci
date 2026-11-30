'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { lookupBooking, type LookupState } from '../actions'
import { BookingSummary } from '../BookingSummary'

const subscribeToHydration = () => () => {}

export function LookupForm({ initialState }: { initialState?: LookupState }) {
  const [state, action, pending] = useActionState(
    lookupBooking,
    initialState ?? {},
    '/randevu/sorgula',
  )
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  )
  const [reference, setReference] = useState(state.code ?? '')
  const [phone, setPhone] = useState(state.phone ?? '')
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const errorSummary = useRef<HTMLParagraphElement>(null)
  const current = reference.trim() === state.code && phone.trim() === state.phone
  const receipt = current ? state.receipt : undefined

  useEffect(() => {
    if (state.error) errorSummary.current?.focus()
    else if (state.receipt) resultHeading.current?.focus()
  }, [state])

  return (
    <form
      action={action}
      className="booking-panel rounded-xl border bg-card text-card-foreground shadow-xs"
      aria-labelledby="booking-lookup-title"
      aria-busy={pending}
    >
      <input type="hidden" name="native" value={hydrated ? '0' : '1'} />
      <h2 id="booking-lookup-title">Randevu bilgileri</h2>
      {state.error && current && (
        <p id="lookup-error" className="booking-error" ref={errorSummary} tabIndex={-1}>
          {state.error}
        </p>
      )}
      <fieldset className="booking-lookup-fields" disabled={pending}>
        <legend className="sr-only">Takip kodu ve telefon</legend>
        <label className="booking-field">
          Takip kodu
          <Input
            name="reference"
            className="h-11 uppercase text-base md:text-sm"
            required
            maxLength={32}
            placeholder="AR-XXXX-XXXX-XXXX-XXXX"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={current && state.error && !receipt ? true : undefined}
            aria-describedby={current && state.error && !receipt ? 'lookup-error' : undefined}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
        </label>
        <label className="booking-field">
          Telefon
          <Input
            name="phone"
            className="h-11 text-base md:text-sm"
            type="tel"
            autoComplete="tel"
            required
            maxLength={30}
            placeholder="05XX XXX XX XX"
            aria-invalid={current && state.error && !receipt ? true : undefined}
            aria-describedby={current && state.error && !receipt ? 'lookup-error' : undefined}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>
        <Button type="submit" disabled={pending}>
          <Search size={17} aria-hidden="true" /> {pending ? 'İşleniyor…' : 'Randevuyu sorgula'}
        </Button>
      </fieldset>
      {receipt && (
        <div className="booking-lookup-result">
          <h3 tabIndex={-1} ref={resultHeading}>
            {receipt.status === 'iptal' ? 'Randevu iptal edildi' : 'Randevu bulundu'}
          </h3>
          <BookingSummary receipt={receipt} />
          {receipt.canCancel && (
            <details key={receipt.reference} className="booking-cancel">
              <summary>Randevuyu iptal et</summary>
              <p>İptali onayladığınızda bu saat yeniden müsait olacak.</p>
              <Button
                type="submit"
                variant="destructive"
                disabled={pending}
                name="intent"
                value={`cancel:${receipt.reference}`}
              >
                İptali onayla
              </Button>
            </details>
          )}
        </div>
      )}
    </form>
  )
}
