import { describe, it, expect } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { measureJs, checkBudget, format } from './perf-budget.mjs'

describe('checkBudget', () => {
  it('passes at the baseline and exactly at +20%', () => {
    expect(checkBudget(1000, 1000, 20).ok).toBe(true)
    expect(checkBudget(1200, 1000, 20).ok).toBe(true)
  })
  it('fails one byte over +20% and says how far', () => {
    const r = checkBudget(1201, 1000, 20)
    expect(r.ok).toBe(false)
    expect(r.overBy).toBe(1)
    expect(format(r)).toMatch(/FAILED/)
  })
})

describe('measureJs', () => {
  const build = (sizes: Record<string, number>) => {
    const dir = mkdtempSync(join(tmpdir(), 'perf-'))
    mkdirSync(join(dir, 'assets'))
    for (const [name, n] of Object.entries(sizes)) writeFileSync(join(dir, 'assets', name), randomBytes(n))
    return dir
  }
  it('sums only .js files and a bloated build trips the budget', () => {
    const small = measureJs(build({ 'a.js': 2000, 'a.css': 5000 }))
    expect(small.files).toHaveLength(1)
    const bloated = measureJs(build({ 'a.js': 2000, 'bloat.js': 2000 }))
    expect(bloated.total).toBeGreaterThan(small.total)
    expect(checkBudget(bloated.total, small.total, 20).ok).toBe(false)
  })
  it('explains a missing build', () => {
    expect(() => measureJs(join(tmpdir(), 'no-such-dist'))).toThrow(/npm run build/)
  })
})
