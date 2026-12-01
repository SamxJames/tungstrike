import { test, expect } from '@playwright/test'

const EASY = '/#v1&rad=10&loop=2500&shp=100&sct=0&zm=350'

test('a11y: intro is a labelled dialog, buttons are at least 44px', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('dialog', { name: 'Quick timing check' })).toBeVisible()
  const box = await page.getByTestId('skip-calibration').boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(44)
  expect(box!.width).toBeGreaterThanOrEqual(44)
})

test('a11y: the landing chip is announced through a status region', async ({ page }) => {
  await page.goto(EASY)
  await page.getByTestId('skip-calibration').click()
  await page.getByTestId('skip-warmup').click()
  await page.waitForTimeout(700)
  await page.getByTestId('release-pad').click()
  await expect(page.getByRole('status').filter({ hasText: /\S/ }).first()).toBeAttached({ timeout: 3000 })
})

test('a11y: keyboard focus is visible on the results button', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('skip-calibration').click()
  await page.getByTestId('skip-warmup').click()
  await page.getByTestId('open-results').focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  const outline = await page.getByTestId('open-results').evaluate((e) => getComputedStyle(e).outlineStyle)
  expect(outline).not.toBe('none')
})
