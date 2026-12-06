import type { Metadata } from 'next'

export const siteTitle = 'Aritman | Su Arıtma Sistemleri'
export const siteDescription =
  'Gölcük, Kocaeli ve İstanbul’da evsel ve kurumsal su arıtma, su yumuşatma ve filtre bakımı. Yerinde su analizi ve ücretsiz keşif.'

export function getSiteOrigin() {
  // Read at runtime so the same standalone build can be used on different hosts.
  const env = process.env
  const fallback =
    env.NODE_ENV === 'production' ? 'https://aritman.dincnet.com' : 'http://localhost:3000'
  const configured = env.SITE_URL?.trim() || env.NEXT_PUBLIC_SITE_URL?.trim() || fallback
  const url = URL.parse(configured)

  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error('SITE_URL must be an HTTP(S) origin without a path, query, or credentials.')
  }

  return url.origin
}

export function productPath(slug: string) {
  return `/urunler/${encodeURIComponent(slug)}`
}

export function socialMetadata({
  title,
  description,
  path,
  image,
}: {
  title: string
  description: string
  path: string
  image: { url: string; alt: string }
}): Pick<Metadata, 'openGraph' | 'twitter'> {
  return {
    openGraph: {
      type: 'website',
      locale: 'tr_TR',
      siteName: 'Aritman',
      url: path,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  }
}
