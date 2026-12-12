import { BookingWhatsappLink } from '@/components/BookingWhatsappLink'
import { Button } from '@/components/ui/button'
import type { SiteSettingsDoc } from '@/lib/types'
import { Location01Icon, WhatsappIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import Image from 'next/image'
import Link from 'next/link'

export function HeroSection({
  settings,
  heroImageUrl,
}: {
  settings: SiteSettingsDoc
  heroImageUrl: string
}) {
  const image = typeof settings.heroImage === 'object' ? settings.heroImage : null
  const area = settings.heroEyebrow || settings.serviceArea

  return (
    <section className="home-hero" aria-labelledby="hero-title">
      <div className="shell hero-layout">
        <div className="hero-copy">
          {area && (
            <p className="hero-service-area">
              <HugeiconsIcon icon={Location01Icon} size={16} aria-hidden="true" />
              {area}
            </p>
          )}
          <h1 id="hero-title">{settings.heroTitle}</h1>
          {settings.heroSubtitle && <p className="hero-description">{settings.heroSubtitle}</p>}
          <div className="action-row">
            <Button size="lg" className="px-4" asChild>
              <BookingWhatsappLink whatsappNumber={settings.whatsappNumber} service="kesif">
                <HugeiconsIcon icon={WhatsappIcon} aria-hidden="true" />
                Ücretsiz keşif randevusu
              </BookingWhatsappLink>
            </Button>
            <Button variant="outline" size="lg" className="px-4" asChild>
              <Link href="/urunler">Cihazları incele</Link>
            </Button>
          </div>
        </div>
        <div className="hero-photo">
          <Image
            src={heroImageUrl}
            alt={image?.alt || 'Mutfak tezgâhındaki arıtma musluğundan bardağa akan su'}
            fill
            fetchPriority="high"
            loading="eager"
            quality={85}
            sizes="(min-width: 76rem) 590px, (min-width: 52rem) 48vw, calc(100vw - 32px)"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  )
}
