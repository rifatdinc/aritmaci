import { test, expect, Page } from '@playwright/test'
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
