import { expect, test } from '@playwright/test'

test('keeps the cookie banner anchored to the bottom on desktop and mobile', async ({ page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Analitik çerezler' })
  const reject = panel.getByRole('button', { name: 'Reddet' })
  const accept = panel.getByRole('button', { name: 'Kabul et' })

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 320, height: 720 },
  ]) {
    await page.setViewportSize(viewport)
    await expect(panel).toBeInViewport({ ratio: 1 })
    const bounds = await panel.boundingBox()
    const contentWidth = await page.evaluate(() => document.documentElement.clientWidth)
    expect(bounds).toMatchObject({ x: 0, width: contentWidth })
    expect(bounds!.y + bounds!.height).toBe(viewport.height)
    await expect(reject).toBeInViewport({ ratio: 1 })
    await expect(accept).toBeInViewport({ ratio: 1 })
  }
})

test('asks for consent on the fallback host and reports the canonical page URL', async ({
  page,
  context,
  baseURL,
}) => {
  const panel = page.getByRole('region', { name: 'Analitik çerezler' })
  const tag = page.locator('script[src*="googletagmanager.com/gtag/js"]')
  await context.route('https://www.googletagmanager.com/gtag/js?*', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }),
  )

  await page.goto(`${process.env.GA_FALLBACK_ORIGIN}/?source=fallback`)
  await expect(panel).toBeInViewport({ ratio: 1 })
  await expect(tag).toHaveCount(0)
  await panel.getByRole('button', { name: 'Kabul et' }).click()
  await expect(tag).toHaveCount(1)
  const loggedUrl = await page.evaluate(() => {
    const dataLayer = (window as Window & { dataLayer?: IArguments[] }).dataLayer
    return dataLayer?.find((command) => command[0] === 'event' && command[1] === 'page_view')?.[2]
      .page_location
  })
  expect(loggedUrl).toBe(`${baseURL}/`)

  await page.goto(`${baseURL}/`)
  await expect(panel).toBeVisible()
  await expect(tag).toHaveCount(0)
})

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
  await page.keyboard.press('Tab')
  await expect(panel.getByRole('button', { name: 'Reddet' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(panel.getByRole('button', { name: 'Kabul et' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(preferences).toBeFocused()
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
