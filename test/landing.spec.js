import { test, expect } from '@playwright/test'
test('stadium follows scroll and respects reduced motion', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 1366, height: 760 })
  await page.goto('/match')
  const canvas = page.locator('.flight canvas')
  await expect(canvas).toBeVisible()
  if (await canvas.evaluate((node) => !!node.getContext('webgl2'))) {
    await expect(canvas).toHaveAttribute('width', '320')
  }
  const offset = () => page.locator('.flight').evaluate((node) => getComputedStyle(node).transform)
  const initial = await offset()
  await page.evaluate(() => window.scrollTo(0, 210))
  await expect.poll(offset).not.toBe(initial)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(canvas).toHaveCount(0)
  await expect(page.locator('.ground')).toBeVisible()
  await page.getByRole('button', { name: 'Leaderboard', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(errors).toEqual([])
})

test('home introduces the match and separates future ideas', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('h1')).toContainText('Cricket')
  await expect(page.locator('.score')).toHaveCount(0)
  const ball = page.locator('.orbit canvas')
  if (await ball.evaluate((node) => !!node.getContext('webgl2')))
    await expect(ball).toHaveAttribute('data-drawn', 'true')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(ball).toHaveCSS('opacity', '1')
  const ring = await page.locator('.orbit svg').boundingBox()
  const model = await ball.boundingBox()
  expect(Math.abs(ring.x + ring.width / 2 - model.x - model.width / 2)).toBeLessThan(2)
  await page.getByRole('button', { name: '3D shot replays' }).click()
  await expect(page.getByText(/Rotate the field/)).toBeVisible()
  await page.getByRole('link', { name: 'Enter match centre' }).first().click()
  await expect(page).toHaveURL(/\/match$/)
  await expect(page.locator('.status')).toHaveText('Live')
  expect(errors).toEqual([])
})
