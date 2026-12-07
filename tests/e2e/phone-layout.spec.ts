import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { bedCentre, makeBed } from '../../src/core/board.ts'
import type { Ring } from '../../src/core/types.ts'
import { makeView, toPx } from '../../src/render/view.ts'

// Read-only layout check: on every main screen, no visible button or link is under 44x44 px and nothing scrolls sideways.
// It only measures; it never changes the page. The failure message names each offender.
const EASY = '/#v1&rad=10&loop=2500&shp=100&sct=0&zm=350'
const MIN = 44
const SIZES = [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
]

async function audit(page: Page, screen: string) {
  const { problems, measured } = await page.evaluate((min) => {
    const out: string[] = []
    let measured = 0
    const name = (el: Element) => {
      const id = el.getAttribute('data-testid')
      const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 30)
      return `<${el.tagName.toLowerCase()}${id ? ` data-testid="${id}"` : ''}> "${text}"`
    }
    for (const el of Array.from(document.querySelectorAll('button, a[href], [role="button"]'))) {
      const cs = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || r.height === 0) continue
      measured += 1
      if (r.width < min - 0.5 || r.height < min - 0.5) out.push(`${name(el)} is ${Math.round(r.width)}x${Math.round(r.height)}`)
    }
    const root = document.documentElement
    if (root.scrollWidth > root.clientWidth + 1) out.push(`page scrolls sideways (content ${root.scrollWidth}px, screen ${root.clientWidth}px)`)
    return { problems: out, measured }
  }, MIN)
  expect(measured, `${screen}: no buttons found, so nothing was checked`).toBeGreaterThan(0)
  expect(problems, `${screen}: ${problems.join('; ')}`).toEqual([])
}

/** Aim by tapping the whole-board view at a bed's centre (the whole view never moves), then throw. */
async function throwAt(page: Page, ring: Ring, sector: number) {
  if ((await page.getByTestId('rating-mostly').count()) > 0) return // the win screen is already up
  await page.getByTestId('whole-board').click({ timeout: 5000 })
  const box = (await page.getByTestId('board').boundingBox())!
  const { px, py } = toPx(makeView(box.width, box.height, { x: 0, y: 0 }, 100), bedCentre(makeBed(ring, sector)))
  // Send the tap straight to the board: on a short screen the Results button can sit over the bed being aimed at.
  await page.getByTestId('board').dispatchEvent('pointerdown', { isPrimary: true, pointerId: 1, pointerType: 'touch', clientX: box.x + px, clientY: box.y + py })
  await page.waitForTimeout(700) // the previous throw's lock-out
  await page.getByTestId('release-pad').click()
}

/** Walk the score down to 50 with big beds, then finish on the bull (a double, and easy to hit). Never busts from 51 or more. */
function nextBed(r: number): [Ring, number] {
  const d = r - 50
  if (d < 0) return r % 2 === 0 && r <= 40 ? ['double', r / 2] : ['outerSingle', 1] // a stray dart left it low: finish the old way
  if (d === 0) return ['bull', 0]
  if (d > 60) return ['treble', 20]
  if (d > 20) return d % 3 === 0 ? ['treble', d / 3] : ['outerSingle', 20]
  return ['outerSingle', d]
}

async function winLeg(page: Page) {
  const remaining = page.getByTestId('remaining')
  const rating = page.getByTestId('rating-mostly')
  for (let dart = 0; dart < 90 && (await rating.count()) === 0; dart++) {
    const before = await page.getByTestId('darts-used').textContent()
    const [ring, sector] = nextBed(Number(await remaining.textContent()))
    try {
      await throwAt(page, ring, sector)
    } catch (e) {
      if ((await rating.count()) > 0) break // the win screen covered the board mid-tap: that is the goal
      throw e
    }
    // Wait for the dart to register (the counter moves, or the win screen covers the HUD). A release the game ignored
    // (still locked out) just means we try again on the next pass.
    await expect.poll(async () => (await rating.count()) > 0 || (await page.getByTestId('darts-used').textContent()) !== before, { timeout: 4000 }).toBe(true).catch(() => {})
    await page.waitForTimeout(300) // let the win screen finish appearing
  }
  await expect(page.getByTestId('rating-mostly')).toBeVisible()
}

for (const size of SIZES) {
  test(`phone layout ${size.width}x${size.height}: buttons are 44px and nothing scrolls sideways`, async ({ page }) => {
    test.setTimeout(300_000)
    await page.setViewportSize(size)
    await page.goto(EASY)
    await expect(page.getByTestId('skip-calibration')).toBeVisible()
    await audit(page, 'landing')
    await page.getByTestId('skip-calibration').click()
    await expect(page.getByTestId('skip-warmup')).toBeVisible()
    await audit(page, 'warm-up')
    await page.getByTestId('skip-warmup').click()
    await expect(page.getByTestId('remaining')).toBeVisible()
    await page.waitForTimeout(700)
    await page.getByTestId('release-pad').click()
    await expect(page.getByTestId('darts-used')).toHaveText('1', { timeout: 3000 })
    await audit(page, 'mid-leg')
    await page.getByTestId('open-results').click()
    await audit(page, 'results panel')
    await page.getByTestId('close-results').click()
    await winLeg(page)
    await audit(page, 'won leg (rating)')
    await page.getByTestId('rating-mostly').click()
    await expect(page.getByTestId('another-leg')).toBeVisible()
    await audit(page, 'won leg (another leg)')
    await page.goto('/lab')
    await expect(page.getByTestId('board')).toBeVisible()
    await expect(page.getByTestId('start-drill')).toBeVisible()
    await audit(page, 'lab')
  })
}
