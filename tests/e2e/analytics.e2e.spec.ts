import { expect, test } from '@playwright/test'

test('loads analytics only after consent and stops tracking when consent is withdrawn', async ({
  page,
  baseURL,
  context,
}) => {
  const id = 'G-ARITMANE2E'
  const tag = page.locator(`script[src="https://www.googletagmanager.com/gtag/js?id=${id}"]`)
  const panel = page.getByRole('region', { name: 'Analitik çerezler' })
  const preferences = page.getByRole('button', { name: 'Çerez tercihleri' })
  const pageLocations = () =>
    page.evaluate(() => {
      const dataLayer = (window as Window & { dataLayer?: IArguments[] }).dataLayer ?? []
      return dataLayer
        .filter((command) => command[0] === 'event' && command[1] === 'page_view')
        .map((command) => command[2].page_location)
    })

  await context.route('https://www.googletagmanager.com/gtag/js?*', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }),
  )
  await page.goto('/?ornek=gizli')
  await expect(panel).toBeVisible()
  await expect(tag).toHaveCount(0)
  await panel.getByRole('button', { name: 'Reddet' }).click()
  await page.reload()
  await expect(preferences).toBeVisible()
  await expect(panel).toBeHidden()
  await expect(tag).toHaveCount(0)

  await preferences.click()
  await panel.getByRole('button', { name: 'Kabul et' }).click()
  await expect(tag).toHaveCount(1)
  await expect.poll(pageLocations).toEqual([`${baseURL}/`])
  await page
    .getByRole('navigation', { name: 'Ana menü' })
    .getByRole('link', { name: 'Ürünler' })
    .click()
  await expect.poll(pageLocations).toEqual([`${baseURL}/`, `${baseURL}/urunler`])

  await page.getByRole('link', { name: 'Randevumu sorgula' }).click()
  await expect(page).toHaveURL(/\/randevu\/sorgula$/)
  await expect.poll(pageLocations).toEqual([`${baseURL}/`, `${baseURL}/urunler`])

  await context.addCookies([{ name: '_ga', value: 'test', url: baseURL! }])
  await preferences.click()
  await panel.getByRole('button', { name: 'Reddet' }).click()
  await expect
    .poll(async () => (await context.cookies()).map((cookie) => cookie.name))
    .not.toContain('_ga')
  await page
    .getByRole('navigation', { name: 'Ana menü' })
    .getByRole('link', { name: 'Ürünler' })
    .click()
  await expect(page).toHaveURL(/\/urunler$/)
  await expect.poll(pageLocations).toEqual([`${baseURL}/`, `${baseURL}/urunler`])
  await page.reload()
  await expect(preferences).toBeVisible()
  await expect(tag).toHaveCount(0)
})
