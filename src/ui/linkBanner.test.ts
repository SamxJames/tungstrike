import { describe, it, expect } from 'vitest'
import { DAMAGED_LINK_TEXT, STORAGE_BLOCKED_TEXT, isDamagedSettingsCode, linkProblem } from './linkBanner.ts'
import { encodeSettings, DEFAULT_SETTINGS } from '../core/settings.ts'

describe('isDamagedSettingsCode', () => {
  it('accepts no code and a code made by the app', () => {
    expect(isDamagedSettingsCode('')).toBe(false)
    expect(isDamagedSettingsCode('#')).toBe(false)
    expect(isDamagedSettingsCode(encodeSettings(DEFAULT_SETTINGS))).toBe(false)
    expect(isDamagedSettingsCode('#v1&rad=10')).toBe(false)
    expect(isDamagedSettingsCode('#v1&rad=10&run=abc123')).toBe(false)
  })
  it('flags garbage, cut-off, unknown or repeated parts', () => {
    for (const h of ['#garbage', '#v2&rad=10', '#v1&rad=', '#v1&rad=abc', '#v1&bogus=3', '#v1&rad=10&rad=12', '#v1&rad=10&', '#rad=10']) {
      expect(isDamagedSettingsCode(h), h).toBe(true)
    }
  })
})

describe('linkProblem', () => {
  it('prefers the blocked-storage message', () => {
    expect(linkProblem('#garbage', false)).toBe(STORAGE_BLOCKED_TEXT)
  })
  it('names a damaged link, and is silent for a good one', () => {
    expect(linkProblem('#garbage', true)).toBe(DAMAGED_LINK_TEXT)
    expect(linkProblem('', true)).toBeNull()
  })
})
