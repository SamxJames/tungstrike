import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

// Link previews and the browser tab: both pages need a title, a description, Open Graph tags and a favicon.
async function meta(page: Page, selector: string) {
  return page.locator(selector).first().getAttribute('content')
}

for (const [path, title] of [
  ['/', /Tungstrike/],
  ['/lab', /Throw Lab/],
] as const) {
  test(`${path} has title, description, Open Graph tags and favicon`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveTitle(title)
    expect(((await meta(page, 'meta[name="description"]')) ?? '').length).toBeGreaterThan(30)
    expect(await meta(page, 'meta[property="og:title"]')).toMatch(title)
    expect(((await meta(page, 'meta[property="og:description"]')) ?? '').length).toBeGreaterThan(30)
    expect(await meta(page, 'meta[property="og:type"]')).toBe('website')
    const href = await page.locator('link[rel="icon"]').first().getAttribute('href')
    expect(href).toBeTruthy()
    const res = await page.request.get(href as string)
    expect(res.ok()).toBe(true)
    expect(res.headers()['content-type']).toContain('svg')
  })
}
