// JS size budget: fails when the built JavaScript (gzipped) grows past the baseline plus an allowance.
// Usage: `npm run build && npm run perf:budget` (CI runs this after the build).
// To reset the baseline on purpose: `node scripts/perf-budget.mjs --write-baseline` and say why in the PR.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const budgetFile = join(here, '..', 'perf-budget.json')

/** Total gzipped size of every .js file under dist/assets, plus a per-file list. */
export function measureJs(distDir) {
  const dir = join(distDir, 'assets')
  if (!existsSync(dir)) throw new Error(`No build found at ${dir}. Run "npm run build" first.`)
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.js'))
    .sort()
    .map((f) => ({ file: f, gzip: gzipSync(readFileSync(join(dir, f))).length }))
  return { files, total: files.reduce((s, f) => s + f.gzip, 0) }
}

/** Pure check: ok while total <= baseline * (1 + allowancePct/100). */
export function checkBudget(total, baseline, allowancePct) {
  const limit = Math.floor(baseline * (1 + allowancePct / 100))
  return { ok: total <= limit, total, baseline, limit, overBy: Math.max(0, total - limit) }
}

export function format(r) {
  const kb = (n) => (n / 1000).toFixed(2) + ' kB'
  return r.ok
    ? `JS budget OK: ${kb(r.total)} gzipped (limit ${kb(r.limit)}, baseline ${kb(r.baseline)}).`
    : `JS budget FAILED: ${kb(r.total)} gzipped is ${kb(r.overBy)} over the limit of ${kb(r.limit)} (baseline ${kb(r.baseline)} + allowance). ` +
      `If the growth is intended, run "node scripts/perf-budget.mjs --write-baseline" and explain why in the PR.`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const m = measureJs(join(here, '..', 'dist'))
  if (process.argv.includes('--write-baseline')) {
    const prev = existsSync(budgetFile) ? JSON.parse(readFileSync(budgetFile, 'utf8')) : {}
    writeFileSync(budgetFile, JSON.stringify({ jsGzipBytes: m.total, allowancePct: prev.allowancePct ?? 20 }, null, 2) + '\n')
    console.log(`Baseline written: ${m.total} bytes gzipped.`)
  } else {
    const b = JSON.parse(readFileSync(budgetFile, 'utf8'))
    for (const f of m.files) console.log(`  ${f.file}  ${f.gzip} B`)
    const r = checkBudget(m.total, b.jsGzipBytes, b.allowancePct)
    console.log(format(r))
    process.exit(r.ok ? 0 : 1)
  }
}
