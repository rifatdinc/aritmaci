import { getSitemapProducts } from '@/lib/cms'
import { getSiteOrigin, productPath } from '@/lib/seo'
import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic'

const publicPaths = ['/', '/urunler', '/referanslar', '/iletisim', '/randevu']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOrigin()
  const products = await getSitemapProducts()
  const productEntries = products.flatMap(({ slug, updatedAt }) => {
    if (!slug?.trim() || slug === '.' || slug === '..') return []

    return [{ url: new URL(productPath(slug), origin).href, lastModified: updatedAt }]
  })

  return [...publicPaths.map((path) => ({ url: new URL(path, origin).href })), ...productEntries]
}
