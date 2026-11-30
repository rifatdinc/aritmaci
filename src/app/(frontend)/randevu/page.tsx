import { bookingHorizon, isBookingService } from '@/lib/booking'
import { getBookingAvailability, getBookingPayload } from '@/lib/booking-server'
import { getSiteSettings } from '@/lib/cms'
import { ArrowUpRight, CalendarSearch, MapPin, Phone } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { randomUUID } from 'node:crypto'
import { BookingForm } from './BookingForm'
import { readBookingState } from './native-state'
import './booking.css'

export const metadata: Metadata = {
  title: 'Servis randevusu',
  description: 'Ücretsiz su analizi, filtre bakımı ve teknik servis için uygun gün ve saati seçin.',
}

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ hizmet?: string | string[]; sonuc?: string }>
}) {
  const [{ hizmet, sonuc }, settings, payload] = await Promise.all([
    searchParams,
    getSiteSettings(),
    getBookingPayload(),
  ])
  const [availability, initialState] = await Promise.all([
    getBookingAvailability(payload),
    sonuc === '1' ? readBookingState('/randevu') : undefined,
  ])
  const service = typeof hizmet === 'string' && isBookingService(hizmet) ? hizmet : 'kesif'
  const phoneHref = `tel:${settings.phoneDisplay.replace(/[^+\d]/g, '')}`

  return (
    <div className="booking-page">
      <div className="shell booking-layout">
        <div className="booking-intro">
          <h1>Servis randevusu</h1>
          <p className="booking-lead">
            Ücretsiz keşif, filtre bakımı veya teknik servis için size uyan saati seçin.
          </p>
          <p className="booking-area">
            <MapPin size={17} aria-hidden="true" /> {settings.serviceArea}
          </p>
          <div className="booking-photo">
            <Image
              src="/images/hero-navy-faucet.jpg"
              alt=""
              fill
              sizes="(max-width: 768px) 1px, (min-width: 900px) 390px, 36vw"
              loading="eager"
            />
          </div>
          <div className="booking-intro-info">
            <Link href="/randevu/sorgula" className="booking-aside-link">
              <CalendarSearch size={21} aria-hidden="true" />
              <span>
                <strong>Randevumu sorgula</strong>
                <small>Takip kodunuzla durumu görüntüleyin.</small>
              </span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <a href={phoneHref} className="booking-aside-link">
              <Phone size={19} aria-hidden="true" />
              <span>
                <strong>{settings.phoneDisplay}</strong>
                <small>Yardım ve randevu değişikliği</small>
              </span>
            </a>
          </div>
          <p className="booking-help booking-availability-note">
            Takvim önümüzdeki {bookingHorizon} günün hafta içi ziyaret saatlerini Türkiye saatine
            göre gösterir.
          </p>
        </div>
        <BookingForm
          requestId={randomUUID()}
          initialService={service}
          initialState={initialState}
          initialAvailability={availability}
          phoneHref={phoneHref}
          phoneDisplay={settings.phoneDisplay}
        />
      </div>
    </div>
  )
}
