'use client'

import { Brand } from '@/components/Brand'
import { BookingWhatsappLink } from '@/components/BookingWhatsappLink'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import type { SiteSettingsDoc } from '@/lib/types'
import { Call02Icon, Menu01Icon, WhatsappIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navigation = [
  { href: '/urunler', label: 'Ürünler' },
  { href: '/#cihaz-secimi', label: 'Cihaz seçimi' },
  { href: '/referanslar', label: 'Referanslar' },
  { href: '/#filtre-bakim', label: 'Filtre bakımı' },
  { href: '/iletisim', label: 'İletişim' },
]

function Navigation({ pathname, mobile = false }: { pathname: string; mobile?: boolean }) {
  return (
    <nav aria-label="Ana menü" className={mobile ? 'sheet-nav' : 'site-nav'}>
      <ul>
        {navigation.map(({ href, label }) => {
          const link = (
            <Link
              href={href}
              aria-current={pathname === href ? 'page' : undefined}
              data-section={pathname.startsWith(`${href}/`) || undefined}
            >
              {label}
            </Link>
          )
          return <li key={href}>{mobile ? <SheetClose asChild>{link}</SheetClose> : link}</li>
        })}
      </ul>
    </nav>
  )
}

export function SiteHeader({ settings }: { settings: SiteSettingsDoc }) {
  const pathname = usePathname()
  const phoneHref = `tel:${settings.phoneDisplay.replace(/[^+\d]/g, '')}`

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Brand settings={settings} />
        <Navigation pathname={pathname} />
        <div className="header-actions">
          <Button className="px-3.5" asChild>
            <BookingWhatsappLink whatsappNumber={settings.whatsappNumber}>
              <HugeiconsIcon icon={WhatsappIcon} aria-hidden="true" />
              Randevu al
            </BookingWhatsappLink>
          </Button>
          <div className="mobile-menu">
            <Sheet>
              <SheetTrigger asChild>
                <Button size="icon" variant="outline" aria-label="Menüyü aç">
                  <HugeiconsIcon icon={Menu01Icon} aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent
                aria-describedby={undefined}
                className="w-[min(21rem,calc(100%-1rem))] overflow-y-auto motion-reduce:animate-none"
              >
                <SheetHeader>
                  <SheetTitle>Menü</SheetTitle>
                </SheetHeader>
                <Navigation pathname={pathname} mobile />
                <SheetFooter>
                  <Button variant="outline" asChild>
                    <a href={phoneHref}>
                      <HugeiconsIcon icon={Call02Icon} aria-hidden="true" /> {settings.phoneDisplay}
                    </a>
                  </Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}
