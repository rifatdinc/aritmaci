import { test, expect, Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { login } from '../helpers/login'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'

test.describe('Admin Panel', () => {
  let page: Page

  test.beforeAll(async ({ browser, baseURL }) => {
    await seedTestUser()

    const context = await browser.newContext({ baseURL })
    page = await context.newPage()

    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('can navigate to dashboard', async () => {
    await page.goto('/admin')
    await expect(page).toHaveURL('/admin')
    const dashboardArtifact = page.getByRole('link', { name: 'Randevular', exact: true }).first()
    await expect(dashboardArtifact).toBeVisible()
  })

  test('can navigate to list view', async () => {
    await page.goto('/admin/collections/users')
    await expect(page).toHaveURL('/admin/collections/users')
    const listViewArtifact = page.locator('h1', { hasText: 'Yöneticiler' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  test('can navigate to edit view', async () => {
    await page.goto('/admin/collections/users/create')
    await expect(page).toHaveURL('/admin/collections/users/create')
    const editViewArtifact = page.locator('input[name="email"]')
    await expect(editViewArtifact).toBeVisible()
  })

  test('only exposes a testimonial cover and captions while its review is published', async ({
    request,
  }) => {
    const coverResponse = await page.request.post('/api/testimonial-photos', {
      multipart: {
        _payload: JSON.stringify({ alt: 'Test kapak görseli' }),
        file: {
          name: 'testimonial-cover-test.jpg',
          mimeType: 'image/jpeg',
          buffer: await readFile('public/images/hero-kitchen.jpg'),
        },
      },
    })
    expect(coverResponse.status()).toBe(201)
    const { doc: cover } = await coverResponse.json()
    let reviewId: number | undefined

    try {
      const reviewResponse = await page.request.post('/api/testimonials', {
        data: {
          author: 'Deneme Yorumu',
          location: 'Kocaeli',
          productName: 'Su Arıtma',
          quote: 'Deneme müşterisi yorumu.',
          poster: cover.id,
          captions: 'WEBVTT\n\n00:00.000 --> 00:01.000\nDeneme altyazısı.\n',
        },
      })
      expect(reviewResponse.status()).toBe(201)
      const { doc: review } = await reviewResponse.json()
      reviewId = review.id
      const reviewPath = `/api/testimonials/${review.id}`
      const captionsPath = `${reviewPath}/captions`

      expect((await request.get(cover.url)).status()).toBe(403)
      expect((await request.get(captionsPath)).status()).toBe(404)
      expect(await (await request.get('/referanslar')).text()).not.toContain('Deneme Yorumu')

      const published = await page.request.patch(reviewPath, { data: { published: true } })
      expect(published.ok()).toBeTruthy()
      const image = await request.get(cover.url)
      expect(image.ok()).toBeTruthy()
      expect(image.headers()['cache-control']).toContain('no-store')
      const captions = await request.get(captionsPath)
      expect(captions.headers()['content-type']).toContain('text/vtt')
      expect(await captions.text()).toContain('Deneme altyazısı.')
      expect(await (await request.get('/referanslar')).text()).toContain('Deneme Yorumu')

      const unpublished = await page.request.patch(reviewPath, { data: { published: false } })
      expect(unpublished.ok()).toBeTruthy()
      expect((await request.get(cover.url)).status()).toBe(403)
      expect((await request.get(captionsPath)).status()).toBe(404)
    } finally {
      if (reviewId) await page.request.delete(`/api/testimonials/${reviewId}`)
      await page.request.delete(`/api/testimonial-photos/${cover.id}`)
    }
  })

  test('shows field gallery entries separately from customer reviews', async ({
    page: visitor,
  }) => {
    const response = await page.request.post('/api/testimonials', {
      data: {
        kind: 'field',
        author: 'Saha Galerisi Örneği',
        productName: 'Su Arıtma',
        quote: 'Montaj sırasında bağlantılar kontrol ediliyor.',
        published: true,
      },
    })
    expect(response.status()).toBe(201)
    const { doc } = await response.json()

    try {
      await visitor.goto('/')
      await visitor.getByRole('link', { name: 'Galerinin tamamını gör' }).click()
      await expect(visitor).toHaveURL(/\/referanslar#saha-galerisi$/)
      const gallery = visitor.getByRole('region', { name: 'Sahadan fotoğraf ve videolar' })
      await expect(gallery.getByText(doc.author, { exact: true })).toBeVisible()
      await expect(visitor.locator('#musteri-deneyimleri').getByText(doc.author)).toHaveCount(0)
    } finally {
      await page.request.delete(`/api/testimonials/${doc.id}`)
    }
  })

  test('can verify and confirm a customer visit', async () => {
    const response = await page.request.post('/api/appointments', {
      data: {
        visitDate: '2040-01-02',
        visitTime: '09:00',
        service: 'servis',
        status: 'bekliyor',
        fullName: 'Deneme Müşteri',
        phone: '+905321234567',
        district: 'Kocaeli / Gölcük',
      },
    })
    expect(response.status()).toBe(201)
    const { doc } = await response.json()
    await page.goto(`/admin/collections/appointments/${doc.id}`)
    await expect(page.locator('input[name="fullName"]')).toHaveValue('Deneme Müşteri')
    const confirmed = await page.request.patch(`/api/appointments/${doc.id}`, {
      data: { status: 'onaylandi', staffNote: 'Telefonla teyit edildi.' },
    })
    expect(confirmed.ok()).toBe(true)

    await page.goto('/randevu/sorgula')
    await page.getByRole('textbox', { name: 'Takip kodu' }).fill(doc.reference)
    await page.getByRole('textbox', { name: 'Telefon', exact: true }).fill('05321234567')
    await page.getByRole('button', { name: 'Randevuyu sorgula' }).click()
    await expect(page.getByText('Onaylandı', { exact: true })).toBeVisible()
    await expect(page.getByText('Telefonla teyit edildi.', { exact: true })).toHaveCount(0)
  })
})
