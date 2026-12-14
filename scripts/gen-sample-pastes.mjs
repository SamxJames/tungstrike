// Writes docs/playtests/sample-pastes.txt: five made-up testers in the real "Copy my results" format, for a readout dry run.
// Usage: node scripts/gen-sample-pastes.mjs [output file]   (Node 22.18+). Fully deterministic: same file every time.
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { DEFAULT_SETTINGS } from '../src/core/settings.ts'
import { encodeRunCode } from '../src/core/replay.ts'
import { resultsText } from '../src/ui/feedback.ts'

export const FROZEN_KEY = '#v1&rad=25;lead=60'
const OTHER_KEY = '#v1&rad=30;lead=90'

// A tester who finished `ratings.length` legs of 20 darts each, then threw `extra` darts of an unfinished leg.
function tester(name, device, ratings, extra, opts = {}) {
  const key = opts.settingsKey ?? FROZEN_KEY
  const visit = opts.visit ?? name.toLowerCase().replace(/\W/g, '')
  const legs = ratings.map((rating, i) => ({ darts: 20, busts: i % 3, won: true, rating, build: 'sample01', settingsKey: key, visit, startThrow: i * 20 }))
  const total = ratings.length * 20 + extra
  const run = encodeRunCode({
    v: 1,
    seed: opts.seed ?? 7,
    settings: DEFAULT_SETTINGS,
    throws: Array.from({ length: total }, (_, i) => ({ target: { x: 0, y: 0 }, releaseTick: (i * 7) % 100 })),
  })
  const text = resultsText({ v: 1, build: 'sample01', visit, device, settings: DEFAULT_SETTINGS, legs, run, warmup: null, earlier: [] })
  return `Tester: ${name}\n${opts.corrupt ? text.replace(/^Run code: .*$/m, 'Run code: !!corrupt-paste') : text}`
}

const times = (k, r) => Array.from({ length: k }, () => r)

export function samplePastes() {
  return [
    tester('Ana', 'Pixel 8, Chrome', times(11, 'mostly'), 5, { seed: 1 }), // good: 11 won, started a 12th
    tester('Ben', 'iPhone 14, Safari', [...times(7, 'mostly'), ...times(3, 'sometimes'), 'rarely'], 3, { seed: 2 }), // good: mostly on most legs
    tester('Caz', 'Galaxy A14, Chrome', times(8, 'sometimes'), 0, { seed: 3, settingsKey: OTHER_KEY }), // played on other settings
    tester('Dev', 'iPhone SE, Safari', times(4, 'mostly'), 2, { seed: 4 }), // under 10 legs
    tester('Eli', 'Moto G, Chrome', times(10, 'mostly'), 0, { seed: 5, corrupt: true }), // corrupt run code
  ].join('\n\n') + '\n'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2] ?? 'docs/playtests/sample-pastes.txt'
  writeFileSync(out, samplePastes())
  console.log(`wrote ${out}`)
}
