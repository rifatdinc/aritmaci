import { expect, test, type Page } from '@playwright/test'

const phone = '05321234567'
const submit = (page: Page) => page.getByRole('button', { name: 'Randevu talebi gönder' })
const confirmed = (page: Page) => page.getByRole('heading', { name: 'Randevu talebiniz alındı' })

async function enterContact(page: Page) {
  await page.getByLabel('Ad soyad').fill('Deneme Müşteri')
  await page.locator('main input[name=phone]').fill(phone)
  await page.getByLabel('İl / ilçe').fill('Kocaeli / Gölcük')
}

test('prevents concurrent reservations and releases a cancelled visit', async ({
  page,
  context,
}) => {
  const other = await context.newPage()
  await page.setViewportSize({ width: 390, height: 844 })
  await Promise.all([page.goto('/randevu?hizmet=bakim'), other.goto('/randevu?hizmet=bakim')])
  await expect(page.locator('input[value=bakim]')).toBeChecked()

  const firstHour = page.locator('.booking-hour').first()
  const slot = await firstHour.locator('input').getAttribute('value')
  const otherHour = other.locator('.booking-hour').first()
  await expect(otherHour.locator('input')).toHaveAttribute('value', slot!)
  await Promise.all([firstHour.click(), otherHour.click()])
  await Promise.all([enterContact(page), enterContact(other)])
  await Promise.all([submit(page).click(), submit(other).click()])

  const outcome = async (tab: Page) => {
    const conflict = tab.getByText('Bu saat artık müsait değil.', { exact: false })
    await expect(confirmed(tab).or(conflict)).toBeVisible()
    return confirmed(tab).isVisible()
  }
  const outcomes = await Promise.all([outcome(page), outcome(other)])
  expect(outcomes.filter(Boolean)).toHaveLength(1)
  const [winner, loser] = outcomes[0] ? [page, other] : [other, page]
  await expect(loser.locator('main input[name=phone]')).toHaveValue(phone)
  await expect(loser.locator(`input[name=slot][value="${slot}"]`)).toHaveCount(0)

  const reference = await winner.locator('.booking-reference code').textContent()
  await winner.getByRole('link', { name: 'Randevu durumunu sorgula' }).click()
  await winner.getByRole('textbox', { name: 'Takip kodu' }).fill(reference!)
  await winner.getByRole('textbox', { name: 'Telefon' }).fill('05555555555')
  await winner.getByRole('button', { name: 'Randevuyu sorgula' }).click()
  await expect(winner.getByText('Randevu bulunamadı.', { exact: false })).toBeVisible()
  await winner.getByRole('textbox', { name: 'Telefon' }).fill(phone)
  await winner.getByRole('button', { name: 'Randevuyu sorgula' }).click()
  await expect(winner.getByRole('heading', { name: 'Randevu bulundu' })).toBeVisible()
  await winner.getByText('Randevuyu iptal et', { exact: true }).click()
  await winner.getByRole('button', { name: 'İptali onayla' }).click()
  await expect(winner.getByRole('heading', { name: 'Randevu iptal edildi' })).toBeVisible()

  await loser.reload()
  await expect(loser.locator(`input[name=slot][value="${slot}"]`)).toBeAttached()
  const records = await loser.request.get('/api/appointments')
  expect(records.status()).toBe(403)
})

test('accepts an appointment without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  try {
    const page = await context.newPage()
    await page.goto('/randevu')
    const select = page.getByLabel('Müsait gün ve saat')
    const slot = await select.locator('optgroup option').first().getAttribute('value')
    await select.selectOption(slot!)
    await enterContact(page)
    await submit(page).click()
    await expect(confirmed(page)).toBeVisible()
    const reference = await page.locator('.booking-reference code').textContent()
    await page.getByRole('link', { name: 'Randevu durumunu sorgula' }).click()
    await page.getByRole('textbox', { name: 'Takip kodu' }).fill(reference!)
    await page.getByRole('textbox', { name: 'Telefon' }).fill(phone)
    await page.getByRole('button', { name: 'Randevuyu sorgula' }).click()
    await expect(page.getByRole('heading', { name: 'Randevu bulundu' })).toBeVisible()
    await page.getByText('Randevuyu iptal et', { exact: true }).click()
    await page.getByRole('button', { name: 'İptali onayla' }).click()
    await expect(page.getByRole('heading', { name: 'Randevu iptal edildi' })).toBeVisible()
  } finally {
    await context.close()
  }
})
