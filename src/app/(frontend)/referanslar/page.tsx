import { WhatsappInfoLink } from '@/components/WhatsappInfoLink'
import { ReferenceGrid } from '@/components/ReferenceGrid'
import { ExperienceSection } from '@/components/ExperienceSection'
import { Button } from '@/components/ui/button'
import { getExperienceEntries, getReferences, getSiteSettings } from '@/lib/cms'
import { WhatsappIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  alternates: { canonical: '/referanslar' },
  title: 'Referanslar',
  description:
    'TRT yayın merkezleri, Kocaeli Büyükşehir Belediyesi birimleri, kafe, restoran ve ev tipi su arıtma kurulum referanslarımız.',
}

export default async function ReferencesPage() {
  const [references, reviews, fieldMedia, settings] = await Promise.all([
    getReferences(),
    getExperienceEntries('review'),
    getExperienceEntries('field'),
    getSiteSettings(),
  ])

  return (
    <>
      <div className="page-mast">
        <div className="shell">
          <h1>Referanslar</h1>
          <p>
            Kocaeli ve İstanbul’da evler, işletmeler ve kamu kurumları için tamamladığımız
            kurulumlar.
          </p>
          {(reviews.length > 0 || fieldMedia.length > 0) && (
            <nav className="mt-5 flex flex-wrap gap-2" aria-label="Referanslar bölümleri">
              {reviews.length > 0 && (
                <Button variant="outline" asChild>
                  <Link href="#musteri-deneyimleri">Müşteri deneyimleri</Link>
                </Button>
              )}
              {fieldMedia.length > 0 && (
                <Button variant="outline" asChild>
                  <Link href="#saha-galerisi">Saha galerisi</Link>
                </Button>
              )}
            </nav>
          )}
        </div>
      </div>
      <section className="shell page-content" aria-label="Kurulumlar">
        <ReferenceGrid references={references} />
        <ExperienceSection entries={reviews} kind="review" />
        <ExperienceSection entries={fieldMedia} kind="field" />
        <div className="inline-cta">
          <div>
            <h2>Sizin için de bir sistem seçelim</h2>
            <p>Şebeke suyunuzu yerinde ölçüp ihtiyacınıza uygun kapasiteyi önerelim.</p>
          </div>
          <Button asChild>
            <WhatsappInfoLink whatsappNumber={settings.whatsappNumber} service="kesif">
              Keşif hakkında bilgi al{' '}
              <HugeiconsIcon icon={WhatsappIcon} size={18} aria-hidden="true" />
            </WhatsappInfoLink>
          </Button>
        </div>
      </section>
    </>
  )
}
