import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

// The Gate 1 data path: a tester's throws must survive a private tab, a failed Send and a reload.
// The dev server is started with VITE_FEEDBACK_URL pointing here (see playwright.config.ts), so the Send button shows.
const EASY = '/#v1&rad=10&loop=2500&shp=100&sct=0&zm=350'
const FEEDBACK = '**/__feedback-test'

async function startPlaying(page: Page) {
  await page.goto(EASY)
  await page.getByTestId('skip-calibration').click()
  await page.getByTestId('skip-warmup').click()
  await expect(page.getByTestId('board')).toBeVisible()
}

async function throwOneDart(page: Page) {
  await page.waitForTimeout(700) // lock-out
  await page.getByTestId('release-pad').click()
  await expect(page.getByTestId('darts-used')).toHaveText('1', { timeout: 3000 })
}

test('storage blocked: results panel shows the private-tab notice', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('blocked', 'QuotaExceededError')
    }
  })
  await startPlaying(page)
  await page.getByTestId('open-results').click()
  await expect(page.getByTestId('not-saved')).toBeVisible()
})

test('Send fails offline: failure line shows and the throw log is kept', async ({ page }) => {
  await page.route(FEEDBACK, (route) => route.abort())
  await startPlaying(page)
  await throwOneDart(page)
  await page.getByTestId('open-results').click()
  await expect(page.getByTestId('not-saved')).toHaveCount(0)
  await page.getByTestId('send-results').click()
  await expect(page.getByText('Could not send.')).toBeVisible()
  const visits = await page.evaluate(() => JSON.parse(localStorage.getItem('ts.visits.v1') ?? '[]') as { sent: boolean; inputs: unknown[] }[])
  expect(visits).toHaveLength(1)
  expect(visits[0].sent).toBe(false)
  expect(visits[0].inputs.length).toBeGreaterThan(0)
})

test('after a reload the unsent visit is still there', async ({ page }) => {
  await page.route(FEEDBACK, (route) => route.abort())
  await startPlaying(page)
  await throwOneDart(page)
  await page.getByTestId('open-results').click()
  await page.getByTestId('send-results').click()
  await expect(page.getByText('Could not send.')).toBeVisible()
  await page.reload()
  const skip = page.getByTestId('skip-calibration')
  if (await skip.isVisible().catch(() => false)) await skip.click()
  await page.getByTestId('skip-warmup').click()
  await page.getByTestId('open-results').click()
  await expect(page.getByTestId('earlier-visits')).toContainText('1 earlier visit')
})

test('a crash shows a plain message and keeps the unsent visit', async ({ page }) => {
  await page.route(FEEDBACK, (route) => route.abort())
  await startPlaying(page)
  await throwOneDart(page)
  await page.getByTestId('open-results').click()
  await page.getByTestId('send-results').click()
  await expect(page.getByText('Could not send.')).toBeVisible()
  await page.evaluate(() => setTimeout(() => { throw new Error('forced crash') }, 0))
  await expect(page.getByTestId('crash-screen')).toContainText('Something broke. Reload the page.')
  const visits = await page.evaluate(() => JSON.parse(localStorage.getItem('ts.visits.v1') ?? '[]') as { sent: boolean }[])
  expect(visits).toHaveLength(1)
  await page.getByTestId('crash-reload').click()
  await expect(page.getByTestId('crash-screen')).toHaveCount(0)
})

test('banner: a garbage settings code says the link looks damaged, and play still works', async ({ page }) => {
  await page.goto('/#garbage')
  await expect(page.getByTestId('link-banner')).toHaveText(/This link looks damaged\. Ask for a new one\./)
  await page.getByTestId('skip-calibration').click({ force: true })
  await expect(page.getByTestId('link-banner')).toHaveCount(0)
})

test('banner: blocked storage says to open the link in Safari or Chrome', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') }, configurable: true })
  })
  await page.goto('/')
  await expect(page.getByTestId('link-banner')).toHaveText(/Open this link in Safari or Chrome\./)
})

test('banner: a good link and working storage show no banner', async ({ page }) => {
  await page.goto('/#v1&rad=10&loop=2500&shp=100&sct=0&zm=350')
  await expect(page.getByTestId('skip-calibration')).toBeVisible()
  await expect(page.getByTestId('link-banner')).toHaveCount(0)
})
