import config from '../../src/payload.config'
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

test('publishes crawlable canonical pages and product previews', async ({ request, baseURL }) => {
  const payload = await getPayload({ config })
  const product = await payload.create({
    collection: 'products',
    data: {
      title: 'SEO Test Cihazı',
      slug: 'seo-test-cihazi',
      category: 'evsel',
      summary: 'Katalogdaki örnek su arıtma cihazının özeti.',
    },
  })
  const productUrl = `${baseURL}/urunler/seo-test-cihazi`
  const crawlerHeaders = { 'user-agent': 'facebookexternalhit/1.1' }

  try {
    const [robots, sitemap] = await Promise.all([
      request.get('/robots.txt'),
      request.get('/sitemap.xml'),
    ])
    expect(robots.ok()).toBeTruthy()
    expect(await robots.text()).toContain(`Sitemap: ${baseURL}/sitemap.xml`)
    expect(sitemap.ok()).toBeTruthy()
    expect(sitemap.headers()['content-type']).toContain('xml')
    const xml = await sitemap.text()
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
    const expected = ['/', '/urunler', '/referanslar', '/iletisim', '/randevu'].map(
      (path) => `${baseURL}${path}`,
    )
    expect(urls).toEqual(expect.arrayContaining([...expected, productUrl]))
    expect(urls.every((url) => url.startsWith(`${baseURL}/`))).toBe(true)
    expect(xml).not.toMatch(/\/admin|\/api\/|\/randevu\/sorgula|\?sonuc=/)

    const pages = await Promise.all(
      urls.map(async (url) => {
        const page = await request.get(url, { headers: crawlerHeaders })
        expect(page.status(), url).toBe(200)
        const head = (await page.text()).split('</head>')[0]
        const canonical = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
        expect(canonical, url).toBeDefined()
        expect(new URL(canonical!).href).toBe(url)
        return [url, head] as const
      }),
    )
    const heads = new Map(pages)
    expect(heads.get(`${baseURL}/`)).toContain(
      `<meta property="og:image" content="${baseURL}/images/hero-kitchen.jpg"`,
    )
    expect(heads.get(productUrl)).toContain(
      `<meta property="og:image" content="${baseURL}/images/evsel-ro.jpg"`,
    )
  } finally {
    await payload.delete({ collection: 'products', id: product.id })
  }
})

test('canonicalizes service links and prevents indexing booking results', async ({
  request,
  baseURL,
}) => {
  const crawler = { headers: { 'user-agent': 'Googlebot' } }
  const booking = await request.get('/randevu?hizmet=bakim', crawler)
  expect(await booking.text()).toContain(`<link rel="canonical" href="${baseURL}/randevu"`)

  for (const path of ['/randevu?sonuc=1', '/randevu/sorgula', '/randevu/sorgula?sonuc=1']) {
    const response = await request.get(path, crawler)
    expect(response.status(), path).toBe(200)
    expect(await response.text(), path).toMatch(
      /<meta name="robots" content="noindex(?:, follow)?"/,
    )
  }
})
