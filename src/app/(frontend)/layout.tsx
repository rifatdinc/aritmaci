import '@fontsource-variable/geist'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { getSiteSettings } from '@/lib/cms'
import { getSiteOrigin, siteDescription, siteTitle } from '@/lib/seo'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './styles.css'

export const metadata: Metadata = {
  metadataBase: new URL(getSiteOrigin()),
  title: {
    default: siteTitle,
    template: '%s | Aritman',
  },
  description: siteDescription,
}

export const dynamic = 'force-dynamic'

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const settings = await getSiteSettings()
  const origin = getSiteOrigin()
  const isAritmanProduction = origin === 'https://www.aritman.com.tr'
  const measurementId =
    process.env.GA_MEASUREMENT_ID?.trim() || (isAritmanProduction ? 'G-LRP4KX3333' : '')
  const fallbackOrigin =
    process.env.GA_FALLBACK_ORIGIN?.trim() ||
    (isAritmanProduction ? 'https://aritman.dincnet.com' : undefined)

  return (
    <html lang="tr">
      <body>
        <a className="skip-link" href="#main-content">
          İçeriğe geç
        </a>
        <SiteHeader settings={settings} />
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter
          settings={settings}
          analytics={
            /^G-[A-Z0-9]+$/.test(measurementId)
              ? { origin, fallbackOrigin, measurementId }
              : undefined
          }
        />
      </body>
    </html>
  )
}
