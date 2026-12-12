import { expect, test } from '@playwright/test'

test('opens the Aritman homepage and reaches the product catalog', async ({ page }) => {
  await page.goto('')

  await expect(page).toHaveTitle('Aritman | Su Arıtma Sistemleri')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page
    .getByRole('navigation', { name: 'Ana menü' })
    .getByRole('link', { name: 'Ürünler' })
    .click()
  await expect(page).toHaveURL(/\/urunler$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Su arıtma cihazları' })).toBeVisible()
})

test('uses information requests on WhatsApp and keeps the booking form accessible', async ({
  page,
}) => {
  await page.goto('/')
  for (const [name, message] of [
    [/^Bilgi al \(WhatsApp/, 'Merhaba, su arıtma sistemleriniz hakkında bilgi almak istiyorum.'],
    [
      /^Su arıtma hakkında bilgi al \(WhatsApp/,
      'Merhaba, su arıtma sistemleriniz hakkında bilgi almak istiyorum.',
    ],
    [
      /^Bakım hakkında bilgi al \(WhatsApp/,
      'Merhaba, filtre bakımı hakkında bilgi almak istiyorum.',
    ],
  ] as const) {
    const link = page.getByRole('link', { name })
    await expect(link).toHaveAttribute(
      'href',
      `https://wa.me/905365547180?text=${encodeURIComponent(message)}`,
    )
    await expect(link).toHaveAttribute('target', '_blank')
  }
  await page.getByRole('link', { name: 'Online randevu formu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Servis randevusu' })).toBeVisible()
})

test('keeps the sticky navigation above the linked section', async ({ page }) => {
  await page.goto('')
  const header = page.locator('.site-header')
  const initial = (await header.boundingBox())!

  await header.getByRole('link', { name: 'Cihaz seçimi' }).click()
  await expect(page).toHaveURL(/#cihaz-secimi$/)

  const heading = page.getByRole('heading', { name: 'Cihaz seçim rehberi' })
  await expect
    .poll(async () => (await heading.boundingBox())?.y ?? 0)
    .toBeGreaterThan(initial.height)
  const scrolled = (await header.boundingBox())!
  expect(scrolled.y).toBeCloseTo(initial.y)
  expect(scrolled.width).toBeCloseTo(initial.width)
})

test('fits all five filtration stages above the panel on a tablet', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('')

  const list = page.getByRole('tablist', { name: 'Arıtma aşamaları' })
  const membrane = list.getByRole('tab', { name: '04 RO membran' })
  const lastStage = list.getByRole('tab', { name: '05 Tat düzenleyici' })
  await expect(list.getByRole('tab', { name: '01 Sediment' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await list.scrollIntoViewIfNeeded()

  for (const tab of await list.getByRole('tab').all()) {
    await expect(tab).toBeInViewport({ ratio: 1 })
  }

  await membrane.focus()
  await page.keyboard.press('ArrowRight')
  await expect(lastStage).toHaveAttribute('aria-selected', 'true')
  const panel = page.getByRole('tabpanel', { name: '05 Tat düzenleyici' })
  await expect(panel.getByRole('heading')).toHaveText('Hindistan cevizi post karbon ve mineral')

  const listBox = await list.boundingBox()
  const lastTabBox = await lastStage.boundingBox()
  const panelBox = await panel.boundingBox()
  expect(lastTabBox!.y + lastTabBox!.height).toBeLessThanOrEqual(listBox!.y + listBox!.height)
  expect(listBox!.y + listBox!.height).toBeLessThan(panelBox!.y)
})

test('keeps water flowing between stages and supports pausing and reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#filtration-heading')
  const canvas = page.locator('canvas.filtration-canvas')
  const readFrame = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())
  const readTwoFrames = () =>
    canvas.evaluate(async (element: HTMLCanvasElement) => {
      const first = element.toDataURL()
      for (let frame = 0; frame < 5; frame++) {
        await new Promise(requestAnimationFrame)
      }
      return [first, element.toDataURL()]
    })

  await canvas.scrollIntoViewIfNeeded()
  await expect(canvas).toHaveAttribute('data-ready', 'true')
  const initial = await readFrame()
  await expect.poll(async () => (await readFrame()) !== initial).toBe(true)

  await page.getByRole('button', { name: 'Otomatik geçişi duraklat' }).click()
  const [paused, stillPaused] = await readTwoFrames()
  expect(stillPaused === paused).toBe(true)
  await page.getByRole('button', { name: 'Otomatik geçişi başlat' }).click()
  await expect.poll(async () => (await readFrame()) !== paused).toBe(true)

  await page.getByRole('tab', { name: '04 RO membran' }).click()
  await page.getByRole('tab', { name: '05 Tat düzenleyici' }).click()
  const switched = await readFrame()
  await expect.poll(async () => (await readFrame()) !== switched).toBe(true)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.filtration-stream button')).toBeHidden()
  const [reduced, stillReduced] = await readTwoFrames()
  expect(stillReduced === reduced).toBe(true)
})

test('cycles the visible filtration stages every four seconds and can be paused', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install()
  await page.goto('')

  const list = page.getByRole('tablist', { name: 'Arıtma aşamaları' })
  const progress = page.locator('.stage-progress')

  await page.clock.runFor(8000)
  await expect(progress).toHaveText('Aşama 1 / 5')
  await list.scrollIntoViewIfNeeded()
  await expect(progress).toHaveAttribute('aria-live', 'off')

  for (const step of [2, 3, 4, 5, 1]) {
    await page.clock.runFor(4000)
    await expect(progress).toHaveText(`Aşama ${step} / 5`)
  }

  await page.getByRole('button', { name: 'Otomatik geçişi duraklat' }).click()
  await page.clock.runFor(8000)
  await expect(progress).toHaveText('Aşama 1 / 5')

  await page.getByRole('button', { name: 'Otomatik geçişi başlat' }).click()
  await page.clock.runFor(4000)
  await expect(progress).toHaveText('Aşama 2 / 5')

  await list.getByRole('tab', { name: '02 Granül karbon' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.clock.runFor(8000)
  await expect(progress).toHaveText('Aşama 3 / 5')
})
