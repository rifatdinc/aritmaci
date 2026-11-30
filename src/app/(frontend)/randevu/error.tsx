'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import './booking.css'

export default function BookingError({ retry }: { retry: () => void }) {
  return (
    <div className="booking-page">
      <div className="shell">
        <div className="booking-panel booking-result rounded-xl border bg-card text-card-foreground shadow-xs">
          <h1>Randevu sayfası yüklenemedi</h1>
          <p>Biraz sonra tekrar deneyin veya iletişim sayfasından bize ulaşın.</p>
          <div className="action-row">
            <Button type="button" onClick={retry}>
              Tekrar dene
            </Button>
            <Button variant="outline" asChild>
              <Link href="/iletisim">İletişim</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
