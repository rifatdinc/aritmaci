import '@fontsource-variable/geist'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { getSiteSettings } from '@/lib/cms'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './styles.css'

export const metadata: Metadata = {
  title: {
    default: 'Aritman | Su Arıtma Sistemleri',
    template: '%s | Aritman',
  },
  description:
    'Gölcük, Kocaeli ve İstanbul’da evsel ve kurumsal su arıtma, su yumuşatma ve filtre bakımı. Yerinde su analizi ve ücretsiz keşif.',
}

export const dynamic = 'force-dynamic'

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const settings = await getSiteSettings()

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
        <SiteFooter settings={settings} />
      </body>
    </html>
  )
}
