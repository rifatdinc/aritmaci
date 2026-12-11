'use client'

import { Button } from '@/components/ui/button'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'

export type AnalyticsConfig = { origin: string; fallbackOrigin?: string; measurementId: string }
type Choice = 'granted' | 'denied'
type AnalyticsWindow = Window & { dataLayer?: IArguments[] }

const preferenceKey = 'aritman.analytics-consent.v1'
const choiceChanged = 'aritman:analytics-consent'
const publicPaths = new Set(['/', '/urunler', '/referanslar', '/iletisim'])
const deniedConsent = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
}

let temporaryChoice: Choice | null = null

function readChoice(): Choice | null {
  if (temporaryChoice) return temporaryChoice
  try {
    const stored = localStorage.getItem(preferenceKey)
    return stored === 'granted' || stored === 'denied' ? stored : null
  } catch {
    return null
  }
}

function subscribe(listener: () => void) {
  function handleStorage(event: StorageEvent) {
    if (event.key === preferenceKey || event.key === null) listener()
  }

  window.addEventListener(choiceChanged, listener)
  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener(choiceChanged, listener)
    window.removeEventListener('storage', handleStorage)
  }
}

function writeChoice(choice: Choice) {
  try {
    localStorage.setItem(preferenceKey, choice)
    temporaryChoice = null
  } catch {
    temporaryChoice = choice
  }
  window.dispatchEvent(new Event(choiceChanged))
}

function gtag(..._command: unknown[]) {
  const browser = window as AnalyticsWindow
  const dataLayer = (browser.dataLayer ??= [])
  // The Google tag snippet queues commands as arguments objects.
  // eslint-disable-next-line prefer-rest-params
  dataLayer.push(arguments)
}

function setAnalyticsDisabled(measurementId: string, disabled: boolean) {
  Reflect.set(window, `ga-disable-${measurementId}`, disabled)
}

function stopAnalytics(measurementId: string) {
  setAnalyticsDisabled(measurementId, true)

  const hostname = window.location.hostname
  for (const name of ['_ga', `_ga_${measurementId.slice(2)}`]) {
    const expired = `${name}=; Max-Age=0; Path=/`
    document.cookie = expired
    document.cookie = `${expired}; Domain=${hostname}`
    // Also clear cookies issued on the apex before host-only storage took effect.
    if (hostname === 'www.aritman.com.tr') document.cookie = `${expired}; Domain=aritman.com.tr`
  }
}

function isPublicPage(pathname: string) {
  return publicPaths.has(pathname) || /^\/urunler\/[a-z0-9-]+$/.test(pathname)
}

export function AnalyticsConsent({ origin, fallbackOrigin, measurementId }: AnalyticsConfig) {
  const choice = useSyncExternalStore(
    subscribe,
    () => {
      const currentOrigin = window.location.origin
      return currentOrigin === origin || currentOrigin === fallbackOrigin ? readChoice() : undefined
    },
    () => undefined,
  )
  const [settingsOpen, setSettingsOpen] = useState<boolean | null>(null)
  const pathname = usePathname()
  const panelId = useId()
  const preferencesButton = useRef<HTMLButtonElement>(null)
  const lastPath = useRef<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (choice !== 'granted') {
      if (choice === 'denied' || started.current) stopAnalytics(measurementId)
      lastPath.current = null
      return
    }

    const track = isPublicPage(pathname)
    setAnalyticsDisabled(measurementId, !track)
    if (!track) {
      lastPath.current = null
      return
    }
    if (lastPath.current === pathname) return

    const page = {
      page_location: `${origin}${pathname}`,
      page_referrer: lastPath.current
        ? `${origin}${lastPath.current}`
        : (URL.parse(document.referrer)?.origin ?? ''),
      page_title: document.title,
    }
    lastPath.current = pathname

    if (!started.current) {
      gtag('consent', 'default', deniedConsent)
      gtag('consent', 'update', { analytics_storage: 'granted' })
      gtag('set', { cookie_domain: 'none', cookie_expires: 60 * 60 * 24 * 180 })
    }
    gtag('set', page)
    if (!started.current) {
      gtag('js', new Date())
      gtag('config', measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      })
      const script = document.createElement('script')
      script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
      document.head.append(script)
      started.current = true
    }

    gtag('event', 'page_view', { ...page, send_to: measurementId })
  }, [choice, measurementId, origin, pathname])

  if (choice === undefined) return null

  const showPanel = settingsOpen ?? choice === null

  function choose(value: Choice) {
    if (value === 'denied') setAnalyticsDisabled(measurementId, true)
    writeChoice(value)
    setSettingsOpen(false)
    if (settingsOpen) preferencesButton.current?.focus({ preventScroll: true })
  }

  return (
    <>
      <button
        ref={preferencesButton}
        type="button"
        className="cursor-pointer hover:text-foreground hover:underline hover:underline-offset-2"
        aria-expanded={showPanel}
        aria-controls={showPanel ? panelId : undefined}
        onClick={() => setSettingsOpen(!showPanel)}
      >
        Çerez tercihleri
      </button>
      {showPanel && (
        <section
          id={panelId}
          aria-labelledby={`${panelId}-heading`}
          className="analytics-consent-banner fixed inset-x-0 bottom-0 z-40 max-h-[50dvh] overflow-y-auto border-t bg-background pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm text-foreground shadow-[0_-4px_24px_#0000000d]"
        >
          <div className="shell flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div>
              <h2 id={`${panelId}-heading`} className="text-sm/5 font-semibold tracking-normal">
                Analitik çerezler
              </h2>
              <p className="mt-0.5 text-sm/5 text-muted-foreground">
                İzin verirsen Google Analytics ile site kullanımını ölçeriz.
              </p>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-11 px-5"
                onClick={() => choose('denied')}
              >
                Reddet
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 px-5"
                onClick={() => choose('granted')}
              >
                Kabul et
              </Button>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
