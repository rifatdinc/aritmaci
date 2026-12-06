import { getSiteSettings } from '@/lib/cms'
import { ArrowLeft, Phone } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import '../booking.css'
import { readBookingState } from '../native-state'
import { LookupForm } from './LookupForm'

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: 'Randevu sorgula',
  description: 'Takip kodunuzla servis randevunuzun durumunu görüntüleyin.',
}

export default async function LookupPage({
  searchParams,
}: {
  searchParams: Promise<{ sonuc?: string }>
}) {
  const [{ phoneDisplay }, { sonuc }] = await Promise.all([getSiteSettings(), searchParams])
  const initialState = sonuc === '1' ? await readBookingState('/randevu/sorgula') : undefined

  return (
    <div className="booking-page booking-lookup-page">
      <div className="shell booking-layout">
        <div className="booking-intro">
          <Link href="/randevu" className="booking-back">
            <ArrowLeft size={17} aria-hidden="true" /> Yeni randevu
          </Link>
          <h1>Randevumu sorgula</h1>
          <p className="booking-lead">
            Takip kodunuz ve talepte kullandığınız telefon numarasıyla randevunuzun durumuna bakın.
          </p>
          <a href={`tel:${phoneDisplay.replace(/[^+\d]/g, '')}`} className="booking-aside-link">
            <Phone size={19} aria-hidden="true" />
            <span>
              <strong>{phoneDisplay}</strong>
              <small>Takip kodunuzu bulamıyorsanız bizi arayın.</small>
            </span>
          </a>
        </div>
        <LookupForm initialState={initialState} />
      </div>
    </div>
  )
}
