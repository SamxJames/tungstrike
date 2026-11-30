import { describe, it, expect } from 'vitest'
import { findViolations, format } from './freeze-guard.mjs'

describe('freeze guard', () => {
  it('passes a docs-only change', () => {
    expect(findViolations(['docs/handover.md', 'README.md'])).toEqual([])
    expect(format([])).toContain('OK')
  })
  it('fails on throw maths, constants, defaults, tables and golden files', () => {
    for (const f of ['src/core/throw.ts', 'src/core/constants.ts', 'src/core/settings.ts', 'src/core/tables/sine.ts', 'tests/golden/replay-v1.json', 'src/ui/ThrowStage.tsx']) {
      expect(findViolations([f])).toHaveLength(1)
    }
  })
  it('allows other core and ui files', () => {
    expect(findViolations(['src/core/analysis.ts', 'src/ui/Leg.tsx', 'src/ui/visits.ts'])).toEqual([])
  })
  it('fails when the css diff touches stage or pad rules', () => {
    const diff = '-.pad { min-height: 56px; }\n+.pad { min-height: 60px; }'
    expect(findViolations(['src/ui/styles.css'], diff)).toHaveLength(1)
    expect(findViolations(['src/ui/styles.css'], '+.lab-stage .pad { min-height: 1px; }')).toHaveLength(1)
  })
  it('allows other css edits', () => {
    expect(findViolations(['src/ui/styles.css'], '+.landing { color: red; }\n+++ b/src/ui/styles.css')).toEqual([])
  })
  it('the failure message is plain and names the file', () => {
    const msg = format(findViolations(['src/core/throw.ts']))
    expect(msg).toContain('FAIL')
    expect(msg).toContain('src/core/throw.ts')
    expect(msg).toContain('Sam')
  })
})
