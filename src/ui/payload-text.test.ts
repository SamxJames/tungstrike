import { describe, it, expect } from 'vitest'
import { decodeRunCode, encodeRunCode } from '../core/replay.ts'
import { DEFAULT_SETTINGS, decodeSettings, encodeSettings } from '../core/settings.ts'
import { buildPayload, LOG_GAP_LINE, resultsText } from './feedback.ts'
import type { LegRecord, PayloadInput } from './feedback.ts'
import { earlierEntries, MAX_VISITS, saveVisit, loadUnsentVisits, markSent } from './visits.ts'
import type { VisitRecord } from './visits.ts'

// Pins the exact wording of what Copy and Send produce, so a changed string fails a test.

function memory(): Storage {
  const m = new Map<string, string>()
  return {
    get length() { return m.size },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  }
}

const dart = (tick: number) => ({ target: { x: 0, y: 1030 }, releaseTick: tick, rawMs: tick * 8 })
const log = (seed: number, n: number) => ({ v: 1 as const, seed, settings: DEFAULT_SETTINGS, throws: Array.from({ length: n }, (_, i) => dart(10 + i)) })
const key = '#v1&rad=25&loop=1600&shp=100&sct=10&zm=200;lead=60'
const leg = (visit: string, over: Partial<LegRecord> = {}): LegRecord => ({
  darts: 30, busts: 0, won: true, rating: 'mostly', build: 'b1', settingsKey: key, visit, startThrow: 0, ...over,
})
const visit = (id: string, over: Partial<VisitRecord> = {}): VisitRecord => ({
  visit: id, startedAt: 0, seed: 7, played: DEFAULT_SETTINGS, inputs: [dart(10), dart(20)],
  warmSeed: 8, warmSettings: DEFAULT_SETTINGS, warmInputs: [dart(5)], sent: false, ...over,
})
const input = (over: Partial<PayloadInput> = {}): PayloadInput => ({
  build: 'b1', visit: 'now', device: 'phone', settings: DEFAULT_SETTINGS, legs: [], run: log(1, 2), warm: null, earlier: [], logGap: false, ...over,
})
const runCode = encodeRunCode(log(1, 2))

describe('resultsText wording', () => {
  it('zero legs: says no legs finished, then the run code, with no warm-up line', () => {
    const text = resultsText(buildPayload(input()))
    expect(text).toBe(['Tungstrike results (build b1, visit now)', 'Device: phone', 'No legs finished yet', `Run code: ${runCode}`].join('\n'))
  })

  it('one leg: the exact leg line, a warm-up line when present', () => {
    const warm = log(2, 1)
    const text = resultsText(buildPayload(input({ legs: [leg('now', { darts: 31, busts: 1, rating: 'sometimes', startThrow: 4 })], warm })))
    expect(text).toBe(
      [
        'Tungstrike results (build b1, visit now)',
        'Device: phone',
        `Leg 1: 31 darts, 1 busts, won, landed where aimed: sometimes (settings ${key}, starts at throw 4)`,
        `Run code: ${runCode}`,
        `Warm-up code: ${encodeRunCode(warm)}`,
      ].join('\n'),
    )
  })

  it('an unfinished, unrated leg reads "not finished" and "not rated"', () => {
    const text = resultsText(buildPayload(input({ legs: [leg('now', { won: false, rating: null })] })))
    expect(text).toContain(`Leg 1: 30 darts, 0 busts, not finished, landed where aimed: not rated (settings ${key}, starts at throw 0)`)
  })

  it('a sent visit is left out and an unsent one is listed under its own heading', () => {
    const s = memory()
    saveVisit(visit('sent', { startedAt: 1000 }), s)
    saveVisit(visit('unsent', { startedAt: 2000, warmInputs: [] }), s)
    markSent(['sent'], s)
    const legs = [leg('now'), leg('unsent', { darts: 44 }), leg('sent', { darts: 99 })]
    const text = resultsText(buildPayload(input({ legs, earlier: loadUnsentVisits('now', s) })))
    const lines = text.split('\n')
    expect(lines).toContain('Earlier visit unsent (started 1970-01-01T00:00:02.000Z, not sent before)')
    expect(lines).toContain(`Leg 1: 44 darts, 0 busts, won, landed where aimed: mostly (settings ${key}, starts at throw 0)`)
    expect(text).not.toContain('visit sent')
    expect(text).not.toContain('99 darts')
    // The earlier visit has no warm-up, so exactly one warm-up-free block follows its heading.
    expect(text).not.toContain('Warm-up code')
  })

  it('the log-gap line is printed first in the block it belongs to', () => {
    const lines = resultsText(buildPayload(input({ logGap: true }))).split('\n')
    expect(lines[2]).toBe(LOG_GAP_LINE)
    expect(LOG_GAP_LINE).toBe('Log gap detected: the throw log has a gap, so this run code may not replay every dart.')
  })
})

describe('buildPayload shape', () => {
  it('has the v1 keys and omits logGap unless true', () => {
    const p = buildPayload(input())
    expect(Object.keys(p).sort()).toEqual(['build', 'device', 'earlier', 'legs', 'run', 'settings', 'v', 'visit', 'warmup'])
    expect(p.v).toBe(1)
    expect(p.warmup).toBeNull()
    expect(buildPayload(input({ logGap: true })).logGap).toBe(true)
  })
})

describe('visit store limits', () => {
  it('keeps at most MAX_VISITS (5) and a visit over the cap drops the oldest sent one first', () => {
    expect(MAX_VISITS).toBe(5)
    const s = memory()
    for (let i = 1; i <= 5; i++) saveVisit(visit(`v${i}`, { startedAt: i }), s)
    markSent(['v3'], s)
    saveVisit(visit('v6', { startedAt: 6 }), s)
    expect(loadUnsentVisits('none', s).map((v) => v.visit)).toEqual(['v1', 'v2', 'v4', 'v5', 'v6'])
  })

  it('earlierEntries pairs each visit with only its own legs', () => {
    const e = earlierEntries([visit('a'), visit('b')], [leg('a'), leg('b', { darts: 12 }), leg('c')])
    expect(e.map((x) => [x.visit, x.legs.map((l) => l.darts)])).toEqual([['a', [30]], ['b', [12]]])
  })
})

describe('Lab share link', () => {
  it('encodes the settings in a fixed order and round-trips them (lead is not in the link)', () => {
    const s = { ...DEFAULT_SETTINGS, wobbleRadius: 18, loopMs: 2000, shape: 40, scatterCap: 5, zoomPct: 250 }
    expect(encodeSettings(s)).toBe('#v1&rad=18&loop=2000&shp=40&sct=5&zm=250')
    expect(decodeSettings(encodeSettings(s))).toEqual({ ...s, leadMs: DEFAULT_SETTINGS.leadMs })
  })

  it('an out-of-range value in a pasted link is clamped, not trusted', () => {
    expect(decodeSettings('#v1&rad=999&loop=1&shp=-5&sct=50&zm=9999')).toEqual({
      ...DEFAULT_SETTINGS, wobbleRadius: 40, loopMs: 800, shape: 0, scatterCap: 20, zoomPct: 350,
    })
  })

  it('a share link with a run code keeps the settings and the run intact', () => {
    const l = log(42, 3)
    const hash = encodeSettings(l.settings) + '&run=' + encodeRunCode(l)
    expect(decodeSettings(hash)).toEqual(DEFAULT_SETTINGS)
    expect(decodeRunCode(hash.split('&run=')[1] as string)).toEqual(l)
  })
})
