import type { HomeVideo, Testimonial } from '@/payload-types'
import config from '@/payload.config'
import { getPayload } from 'payload'
import { cache } from 'react'
import type { FaqDoc, ProductDoc, ReferenceDoc, SiteSettingsDoc } from './types'

export * from './types'

export const getSiteSettings = cache(async (): Promise<SiteSettingsDoc> => {
  const payload = await getPayload({ config })
  const data = (await payload.findGlobal({
    slug: 'site-settings',
    depth: 1,
  })) as unknown as SiteSettingsDoc

  return {
    companyName: data?.companyName || 'Aritman Su Arıtma Sistemleri',
    logo: data?.logo,
    phoneDisplay: data?.phoneDisplay || '+90 536 554 71 80',
    whatsappNumber: data?.whatsappNumber || '905365547180',
    email: data?.email || 'muratbayram4101@gmail.com',
    address:
      data?.address ||
      'Dumlupınar Mahallesi, Ondokuz Mayıs Caddesi, 46. Sokak No:8 Kat:4, Gölcük / Kocaeli',
    serviceArea: data?.serviceArea || 'Gölcük, Kocaeli ve İstanbul Geneli',
    workingHours: data?.workingHours || 'Hafta içi 09:00 – 18:00 • 7/24 Teknik Destek',
    mapsQuery:
      data?.mapsQuery ||
      'Dumlupınar Mahallesi Ondokuz Mayıs Caddesi 46. Sokak No 8 Kat 4 Gölcük Kocaeli',
    heroEyebrow: data?.heroEyebrow || 'Gölcük, Kocaeli ve İstanbul — 20 yıllık saha deneyimi',
    heroTitle:
      data?.heroTitle || 'Eviniz ve işletmeniz için ölçülerek kurulan su arıtma sistemleri',
    heroSubtitle:
      data?.heroSubtitle ||
      'Kurulum öncesi yerinde su sertliği ve TDS ölçümü yapıyor, NSF ve TSE onaylı filtrelerle evinize veya işletmenize en doğru sistemi kuruyoruz.',
    heroImage: data?.heroImage,
    stats:
      data?.stats && data.stats.length > 0
        ? data.stats
        : [
            { value: '5.000+', label: 'Tamamlanan ev ve kurum kurulumu' },
            { value: '20 yıl', label: 'Kesintisiz saha ve servis deneyimi' },
            { value: '%99,9', label: 'Ters osmoz arıtma verimi' },
            { value: '2 yıl', label: 'Tam kapsamlı garanti ve 7/24 destek' },
          ],
    founderName: data?.founderName || 'Murat Bayram',
    founderRole: data?.founderRole || 'Kurucu ve Genel Müdür',
    aboutHeading: data?.aboutHeading || '20 yıldır tek işimiz: güvenle içilen, temiz ve dengeli su',
    aboutBody:
      data?.aboutBody ||
      "Aritman Su Arıtma Sistemleri, 20 yılı aşkın sektör deneyimiyle Gölcük, Kocaeli ve İstanbul genelinde 5.000'den fazla ev, kafe, restoran ve kamu kurumuna profesyonel su arıtma çözümleri sunmuştur.",
    founderBio:
      data?.founderBio ||
      '20 yıllık saha tecrübesiyle doğru keşif, temiz montaj işçiliği ve düzenli filtre takibi.',
  }
})

export async function getProducts(): Promise<ProductDoc[]> {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'products',
    sort: 'order',
    limit: 50,
    depth: 1,
  })
  return res.docs as unknown as ProductDoc[]
}

export async function getSitemapProducts() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'products',
    sort: 'slug',
    pagination: false,
    depth: 0,
    select: { slug: true, updatedAt: true },
    overrideAccess: false,
  })
  return docs
}

export const getProductBySlug = cache(async (slug: string): Promise<ProductDoc | null> => {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'products',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
  })
  return (res.docs[0] as unknown as ProductDoc) || null
})

export async function getReferences(): Promise<ReferenceDoc[]> {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'references',
    sort: 'order',
    limit: 100,
    depth: 1,
  })
  return res.docs as unknown as ReferenceDoc[]
}

export async function getExperienceEntries(
  kind: Testimonial['kind'],
  limit?: number,
): Promise<Testimonial[]> {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'testimonials',
    where: { kind: { equals: kind } },
    sort: ['order', 'id'],
    ...(limit ? { limit } : { pagination: false }),
    depth: 1,
    overrideAccess: false,
  })
  return res.docs
}

export async function getFaqs(): Promise<FaqDoc[]> {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'faqs',
    sort: 'order',
    limit: 50,
    depth: 0,
  })
  return res.docs as unknown as FaqDoc[]
}

export async function getHomeVideo(): Promise<HomeVideo | undefined> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'home-videos',
    where: { published: { equals: true } },
    sort: ['-updatedAt', '-id'],
    limit: 1,
    depth: 1,
  })
  return docs[0]
}
