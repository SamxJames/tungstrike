// Plain-English hints for a tester whose link or browser is broken. Reads nothing that changes the throw.
export const STORAGE_BLOCKED_TEXT = 'Open this link in Safari or Chrome.'
export const DAMAGED_LINK_TEXT = 'This link looks damaged. Ask for a new one.'

const KEYS = ['rad', 'loop', 'shp', 'sct', 'zm']
// Lab share links after a drill also carry `run=<code>`; it is not a setting, so it is never "damaged".
const EXTRA = /^run=[\w.~-]*$/

/** True when the link carries a settings code that is not a clean `#v1&key=number&...` (a plain link has none). */
export function isDamagedSettingsCode(hash: string): boolean {
  const body = hash.replace(/^#/, '')
  if (body === '') return false
  const parts = body.split('&')
  if (parts[0] !== 'v1') return true
  const seen = new Set<string>()
  for (const part of parts.slice(1)) {
    if (EXTRA.test(part)) continue
    const m = /^([a-z]+)=(-?\d+)$/.exec(part)
    if (!m || !KEYS.includes(m[1]) || seen.has(m[1])) return true
    seen.add(m[1])
  }
  return false
}

/** Which banner to show, if any. Blocked storage wins: nothing else matters if the page cannot keep anything. */
export function linkProblem(hash: string, storageOk: boolean): string | null {
  if (!storageOk) return STORAGE_BLOCKED_TEXT
  return isDamagedSettingsCode(hash) ? DAMAGED_LINK_TEXT : null
}
