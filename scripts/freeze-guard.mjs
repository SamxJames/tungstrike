// Freeze guard (issue #24): until Gate 1 is read (2026-12-06) the tester throw must not change.
// CI runs `node scripts/freeze-guard.mjs origin/main`; it fails with a plain message if a PR edits a frozen file.
// Remove this guard (and its CI step) only when Sam says so, after Gate 1.
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

/** Files that define the frozen tester throw. A path ending in `/` freezes the whole folder. */
export const FROZEN = [
  'src/core/throw.ts',
  'src/core/constants.ts',
  'src/core/settings.ts',
  'src/core/lead.ts',
  'src/core/board.ts',
  'src/core/rng.ts',
  'src/core/tables/',
  'src/ui/ThrowStage.tsx',
  'tests/golden/',
  'scripts/freeze-guard.mjs',
]
export const CSS_FILE = 'src/ui/styles.css'
/** In the shared stylesheet only the stage and release-pad rules are frozen. */
const CSS_FROZEN_RE = /\.(stage|pad|lab-stage)\b/

const isFrozen = (f) => FROZEN.some((p) => (p.endsWith('/') ? f.startsWith(p) : f === p))

/** Pure: changed file names + the css diff text -> list of plain-English problems. */
export function findViolations(changedFiles, cssDiff = '') {
  const out = changedFiles.filter(isFrozen).map((f) => `${f} is frozen until Gate 1 is read`)
  if (changedFiles.includes(CSS_FILE)) {
    const hit = cssDiff.split('\n').some((l) => /^[+-](?![+-])/.test(l) && CSS_FROZEN_RE.test(l))
    if (hit) out.push(`${CSS_FILE}: the stage or release-pad styling is frozen until Gate 1 is read`)
  }
  return out
}

export function format(violations) {
  if (violations.length === 0) return 'Freeze guard: OK (no frozen throw files touched).'
  return [
    'Freeze guard: FAIL. This PR changes the tester throw, which is frozen until Gate 1 is read (2026-12-06):',
    ...violations.map((v) => `  - ${v}`),
    'Sam must approve this. Do not merge on your own.',
  ].join('\n')
}

function main(base) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' })
  const range = `${base}...HEAD`
  const changed = git('diff', '--name-only', range).split('\n').filter(Boolean)
  const css = changed.includes(CSS_FILE) ? git('diff', '-U0', range, '--', CSS_FILE) : ''
  const v = findViolations(changed, css)
  console.log(format(v))
  process.exit(v.length ? 1 : 0)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main(process.argv[2] ?? 'origin/main')
