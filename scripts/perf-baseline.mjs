// Measures frame drops and release-to-dart delay on a 390x844 phone profile with the CPU slowed 4x.
// Usage: `npm run build && npm run perf:baseline` (builds are served with `vite preview`). Not part of CI: numbers are for humans.
// Measures only. It changes nothing in the app.
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const PORT = 4174
const THROWS = 6
const SLOWDOWN = Number(process.env.CPU_SLOWDOWN ?? 4)
const EASY = `http://localhost:${PORT}/#v1&rad=10&loop=2500&shp=100&sct=0&zm=350`

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
const stop = () => server.kill()
process.on('exit', stop)
for (let i = 0; i < 60; i++) {
  try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 250))
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const page = await ctx.newPage()
const cdp = await ctx.newCDPSession(page)
await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOWDOWN })

await page.addInitScript(() => {
  const w = window
  w.__frames = []
  let last = 0
  const tick = (t) => { if (last) w.__frames.push(t - last); last = t; requestAnimationFrame(tick) }
  requestAnimationFrame(tick)
})
await page.goto(EASY)
await page.getByTestId('skip-calibration').click()
await page.getByTestId('skip-warmup').click()
await page.getByTestId('board').waitFor()
await page.evaluate(() => { window.__frames.length = 0 })

const delays = []
for (let n = 1; n <= THROWS; n++) {
  await page.waitForTimeout(900) // let the previous throw's lock-out end
  // Page side: remember when the finger lands, then when the darts counter changes. Playwright does the real tap.
  await page.evaluate((expect) => {
    window.__delay = new Promise((resolve) => {
      const counter = document.querySelector('[data-testid="darts-used"]')
      let down = 0
      document.addEventListener('pointerdown', () => { down = performance.now() }, { capture: true, once: true })
      const mo = new MutationObserver(() => {
        if (counter.textContent === String(expect)) { mo.disconnect(); resolve(performance.now() - down) }
      })
      mo.observe(counter, { childList: true, characterData: true, subtree: true })
      setTimeout(() => { mo.disconnect(); resolve(NaN) }, 5000) // a throw that never registers shows up as NaN
    })
  }, n)
  await page.getByTestId('release-pad').tap()
  const d = await page.evaluate(() => window.__delay)
  delays.push(d)
}
const frames = await page.evaluate(() => window.__frames)
await browser.close()
stop()
if (delays.some(Number.isNaN)) console.log(`Warning: ${delays.filter(Number.isNaN).length} throw(s) did not register within 5 s.`)

const sorted = [...frames].sort((a, b) => a - b)
const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))]
const dropped = frames.filter((f) => f > 25).length // slower than ~40 fps
const long = frames.filter((f) => f > 50).length
const dl = delays.filter((x) => !Number.isNaN(x)).sort((a, b) => a - b)
const r = (x) => Math.round(x * 10) / 10
console.log(`CPU slowdown: ${SLOWDOWN}x, viewport 390x844, ${THROWS} throws`)
console.log(`Frames: ${frames.length}, median gap ${r(pct(0.5))} ms, p95 ${r(pct(0.95))} ms, worst ${r(sorted.at(-1))} ms`)
console.log(`Dropped frames (>25 ms): ${dropped} (${r((100 * dropped) / frames.length)}%), long frames (>50 ms): ${long}`)
console.log(`Release-to-dart delay (tap to darts counter update): median ${r(dl[Math.floor(dl.length / 2)])} ms, worst ${r(dl.at(-1))} ms`)
