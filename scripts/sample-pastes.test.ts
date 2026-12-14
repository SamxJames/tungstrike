import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { readout } from './analyse-runs.mjs'
import { samplePastes, FROZEN_KEY } from './gen-sample-pastes.mjs'

describe('sample pastes (docs/playtests/sample-pastes.txt)', () => {
  it('the committed file is exactly what the generator writes (rerun `node scripts/gen-sample-pastes.mjs` if this fails)', () => {
    expect(readFileSync('docs/playtests/sample-pastes.txt', 'utf8')).toBe(samplePastes())
  })

  it('the readout prints 5 rows, the expected warnings and a NOT YET verdict', () => {
    const r = readout(readFileSync('docs/playtests/sample-pastes.txt', 'utf8'), { frozen: FROZEN_KEY })
    expect(r.lines.slice(0, -1)).toEqual([
      'tester | phone | legs started | won | mostly/sometimes/rarely | reached 10 | started another | darts after last win | lead (ms) | legs off frozen settings',
      'Ana | Pixel 8, Chrome | 12 | 11 | 11/0/0 | yes | yes | 5 | 60 | 0',
      'Ben | iPhone 14, Safari | 12 | 11 | 7/3/1 | yes | yes | 3 | 60 | 0',
      'Caz | Galaxy A14, Chrome | 8 | 8 | 0/8/0 | no | no | 0 | 90 | 8',
      'Dev | iPhone SE, Safari | 5 | 4 | 4/0/0 | no | no | 2 | 60 | 0',
      'Eli | Moto G, Chrome | 10 | 10 | 10/0/0 | yes | no | 0 | 60 | 0',
      `frozen settings used for the check: ${FROZEN_KEY}`,
      'WARNING: some legs were played on settings other than the frozen set (see the last column).',
      'WARNING: Caz has 8 legs on settings other than the frozen set.',
      'WARNING: Caz: 8 legs, bar is 10.',
      'WARNING: Dev: 5 legs, bar is 10.',
      'WARNING: Eli has 1 visit (eli) whose run code does not replay, so its throws are not counted (its rated legs still are).',
    ])
    expect(r.lines.at(-1)).toBe('NOT YET: 4 of 5 testers say darts landed where aimed "mostly" (need 4 of 5), 2 of 5 started another leg (need 3 of 5)')
  })

  it('works from the command line, as Sam would run it', () => {
    const out = execFileSync('node', ['scripts/analyse-runs.mjs', 'docs/playtests/sample-pastes.txt', '--readout'], { encoding: 'utf8' })
    expect(out.split('\n').filter((l) => /^(Ana|Ben|Caz|Dev|Eli) \|/.test(l))).toHaveLength(5)
  })
})
