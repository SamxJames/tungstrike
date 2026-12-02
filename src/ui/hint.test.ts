import { describe, it, expect } from 'vitest'
import { hintDismissed, dismissHint } from './hint.ts'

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
const broken: Storage = new Proxy({} as Storage, { get() { throw new Error('blocked') } })

describe('first-leg hint memory', () => {
  it('shows until dismissed, then stays dismissed', () => {
    const s = memory()
    expect(hintDismissed(s)).toBe(false)
    dismissHint(s)
    expect(hintDismissed(s)).toBe(true)
  })
  it('is not dismissed when storage is blocked, and never throws', () => {
    expect(hintDismissed(broken)).toBe(false)
    expect(() => dismissHint(broken)).not.toThrow()
  })
  it('ignores junk in storage', () => {
    const s = memory()
    s.setItem('ts.hint.v1', '{nope')
    expect(hintDismissed(s)).toBe(false)
  })
})
