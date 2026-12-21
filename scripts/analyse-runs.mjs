// Replays tester run codes and prints one summary line per run.
// Usage: node scripts/analyse-runs.mjs <file with run codes, share links or pasted "Copy my results" messages> (Node 22.18+)
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { summariseRun } from '../src/core/analysis.ts'
import { decodeRunCode } from '../src/core/replay.ts'

const BARE_CODE = /^[A-Za-z0-9_-]+$/
const RUN_CODE_LINE = /^Run code:/
const RATED_LEG = /^Leg (\d+): (\d+) darts, \d+ busts, (won|not finished), landed where aimed: (mostly|sometimes|rarely)\b/
// The header line of each visit block in a pasted "Copy my results" message (see resultsText in src/ui/feedback.ts):
// the current visit, then each earlier visit. Visit ids are hex.
const RESULTS_HEADER = /^Tungstrike results \(build [^,]*, visit ([^\s)]+)\)/
const EARLIER_HEADER = /^Earlier visit (\S+) \(started /
// "Log gap detected: ..." (the second wording is what builds before the earlier-visit fix printed for the current visit).
const GAP_LINE = /^(Log gap detected|Throw log has a gap)\b/

const pct = (v) => (v === null ? 'n/a' : `${(v * 100).toFixed(0)}%`)

function summaryLine(n, s, logGap) {
  // Per-turn average (not a real darts average): points scored in turns that did not bust, divided by completed turns (a bust turn counts as a
  // turn that scored nothing; a turn still in progress when the run stops is left out). See turnStats in src/core/analysis.ts.
  // Timing share: of the darts that missed their target bed, the share whose crosshair was already outside it at release
  // (spec target: 65%+). T20 / in 20 / near 20 (sectors 20, 1, 5): landing rates of darts aimed at T20
  // (first-timer targets: in 20 55%+, T20 15-25%, near 20 90%+).
  return (
    `run ${n}: throws ${s.throws}, legs started ${s.legsStarted}, won ${s.legsWon}, ` +
    `darts per won leg ${s.dartsPerWonLeg === null ? 'n/a' : s.dartsPerWonLeg.toFixed(1)}, busts ${s.busts}, ` +
    `on-target ${(s.hitRate * 100).toFixed(0)}%, mean miss ${s.meanMissTrebleWidths.toFixed(2)} treble widths, ` +
    `timing ${pct(s.timingMissShare)} of ${s.misses} misses, ` +
    `T20 ${pct(s.t20Rate)} of ${s.aimedAtT20} aimed, in 20 ${pct(s.in20Rate)}, near 20 ${pct(s.near20Rate)}, ` +
    `per-turn avg ${s.threeDartAverage === null ? 'n/a' : s.threeDartAverage.toFixed(1)} over ${s.turns} turns` +
    (logGap ? ', log gap detected (run code may not replay every dart)' : '')
  )
}

const URL_RUN = /[?#&]run=([A-Za-z0-9_-]+)/

/**
 * One line per run code found in `text`: a `Run code: <code>` line, a bare code on its own line, or a share link
 * containing `run=<code>`. A token that is not a valid code is reported as `line N: not a valid run code`; every other
 * line (headers, device, warm-up code, prose, blanks) is skipped. Pasted results put each visit's `Leg N:` lines just
 * before its `Run code:` line (several visits in one message are several such blocks), so rated legs are listed right
 * after the run they belong to, as `run N leg M: ...`. Rated legs with no run after them are listed at the end.
 *
 * Copies are cumulative: a tester who taps Copy twice in one visit sends the same visit id twice, the later block holding
 * every dart of the earlier one. Only the fullest block per visit id (most darts, ties to the later one) is analysed (so legs and darts are not counted twice),
 * and a `dropped N earlier copy/copies of visit <id>` line says what was left out. Bare codes and share links have no
 * visit id and are never dropped. A visit block with a log gap gets `log gap detected` on its run line.
 */
export function analyse(text) {
  // Pass 1: one entry per run-code line, remembering the visit id and gap flag of the block it sits in.
  const entries = []
  let pending = []
  let visit = null
  let gap = false
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim()
    const header = RESULTS_HEADER.exec(line) ?? EARLIER_HEADER.exec(line)
    if (header) {
      visit = header[1]
      gap = false
      return
    }
    if (GAP_LINE.test(line)) {
      gap = true
      return
    }
    let code
    const fromUrl = URL_RUN.exec(line)
    if (RUN_CODE_LINE.test(line)) code = line.replace(RUN_CODE_LINE, '').trim()
    else if (BARE_CODE.test(line)) code = line
    else if (fromUrl) code = fromUrl[1]
    else {
      const m = RATED_LEG.exec(line)
      if (m) pending.push({ n: m[1], text: `${m[2]} darts, ${m[3]}, landed where aimed: ${m[4]}` })
      return
    }
    const entry = { line: i + 1, code, legs: pending, visit, gap, valid: true, summary: null, throws: 0 }
    try {
      // Decode AND replay here, so a code that decodes but throws during replay is reported as invalid, not a crash.
      const log = decodeRunCode(code)
      entry.summary = summariseRun(log)
      entry.throws = log.throws.length
    } catch {
      entry.valid = false
      entry.visit = null // a broken code is only reported; it never replaces a good copy of its visit
    }
    entries.push(entry)
    pending = []
    visit = null
    gap = false
  })

  // Keep one entry for each visit id: the copy with the most decoded throws, ties going to the later one (so the
  // order the copies were pasted in does not matter); count what was dropped.
  const lastFor = new Map()
  entries.forEach((e, idx) => {
    if (e.visit === null) return
    const best = lastFor.get(e.visit)
    if (best === undefined || e.throws >= entries[best].throws) lastFor.set(e.visit, idx)
  })
  const droppedBefore = new Map()
  const kept = []
  entries.forEach((e, idx) => {
    if (e.visit !== null && lastFor.get(e.visit) !== idx) droppedBefore.set(e.visit, (droppedBefore.get(e.visit) ?? 0) + 1)
    else kept.push(e)
  })

  // Pass 2: print.
  const out = []
  let runCount = 0
  for (const e of kept) {
    const dropped = e.visit === null ? 0 : (droppedBefore.get(e.visit) ?? 0)
    if (dropped > 0) out.push(`dropped ${dropped} earlier ${dropped === 1 ? 'copy' : 'copies'} of visit ${e.visit}`)
    if (e.valid) {
      runCount += 1
      out.push(summaryLine(runCount, e.summary, e.gap))
      for (const l of e.legs) out.push(`run ${runCount} leg ${l.n}: ${l.text}`)
    } else {
      out.push(`line ${e.line}: not a valid run code`)
      for (const l of e.legs) out.push(`leg ${l.n}: ${l.text}`)
    }
  }
  for (const l of pending) out.push(`leg ${l.n}: ${l.text}`)
  return out
}

// ---- Gate 1 readout: one row per tester, one verdict ----
const LEG_FULL = /^Leg \d+: (\d+) darts, \d+ busts, (won|not finished), landed where aimed: ([a-z ]+?) \(settings (.*), starts at throw (\d+)\)\s*$/
const TESTER_LINE = /^(?:#+\s*)?Tester\s*[:-]\s*(\S.*)$/i
const DEVICE_LINE = /^Device:\s*(.*)$/
const GATE_LEGS = 10

/**
 * Gate 1 readout (rule in docs/roadmap.md). Paste every tester's "Copy my results" text into one file and put a line
 * `Tester: <name>` before each tester's paste (without it, testers are told apart by their Device line).
 * Returns { rows, lines, decisionDraft }. `opts.frozen` is the frozen settings key (the part of a leg's
 * "settings ..." text, e.g. `#v1&rad=25;lead=60`); without it the most common key is taken as frozen.
 * Proxies, since the spoken answers are the real measure: criterion 1 = "mostly" is at least half of a tester's rated
 * legs; criterion 2 = the tester won 10 legs and then started an 11th.
 */
export function readout(text, opts = {}) {
  const testers = new Map() // name -> { name, device, visits }
  let tester = null
  let visit = null
  let current = null
  const touch = (name) => {
    if (!testers.has(name)) testers.set(name, { name, visits: new Map(), device: '' })
    return testers.get(name)
  }
  let pendingHeader = null
  const beginVisit = (v) => {
    const rec = touch(tester ?? 'unknown')
    visit = { id: v.id, isCurrent: v.isCurrent, legs: [], throws: 0, valid: true }
    rec.visits.set(`${v.id}#${rec.visits.size}`, visit)
  }
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  let explicit = null
  for (const line of lines) {
    const t = TESTER_LINE.exec(line)
    if (t && !/^Tungstrike/.test(line)) {
      explicit = t[1].trim()
      tester = null
      visit = null
      continue
    }
    const d = DEVICE_LINE.exec(line)
    if (RESULTS_HEADER.test(line)) {
      current = { id: RESULTS_HEADER.exec(line)[1], isCurrent: true }
      visit = null
      tester = explicit
      pendingHeader = current
      continue
    }
    if (d && pendingHeader) {
      tester = explicit ?? (d[1] || 'unknown')
      explicit = null
      touch(tester).device = d[1]
      pendingHeader = null
      beginVisit(current)
      continue
    }
    const e = EARLIER_HEADER.exec(line)
    if (e) {
      beginVisit({ id: e[1], isCurrent: false })
      continue
    }
    if (!visit) continue
    const m = LEG_FULL.exec(line)
    if (m) visit.legs.push({ darts: +m[1], won: m[2] === 'won', rating: m[3], key: m[4], start: +m[5] })
    else if (RUN_CODE_LINE.test(line)) {
      const code = line.replace(RUN_CODE_LINE, '').trim()
      try {
        const log = decodeRunCode(code)
        summariseRun(log) // replay too, so a code that decodes but throws is flagged
        visit.throws = log.throws.length
        visit.valid = true
      } catch {
        visit.valid = false
      }
    }
  }
  return summarise(testers, opts)
}

function summarise(testers, opts) {
  // Warnings (never change the verdict): the same visit id under two testers, and visits whose run code fails replay.
  const idOwners = new Map()
  for (const t of testers.values()) for (const v of t.visits.values()) idOwners.set(v.id, (idOwners.get(v.id) ?? new Set()).add(t.name))
  const warnings = []
  for (const [id, owners] of idOwners) if (owners.size > 1) warnings.push(`WARNING: visit ${id} appears under ${[...owners].join(' and ')}. One paste may be under the wrong tester.`)
  // Dedupe copies of one visit: keep the one with the most throws (ties to the later one).
  for (const t of testers.values()) {
    const best = new Map()
    for (const [k, v] of t.visits) {
      if (!v.valid) continue
      const prev = best.get(v.id)
      if (!prev || v.throws >= t.visits.get(prev).throws) best.set(v.id, k)
    }
    for (const [k, v] of [...t.visits]) if (v.valid ? best.get(v.id) !== k : best.has(v.id)) t.visits.delete(k)
    const bad = [...t.visits.values()].filter((v) => !v.valid)
    if (bad.length > 0) warnings.push(`WARNING: ${t.name} has ${bad.length} visit${bad.length === 1 ? '' : 's'} (${bad.map((v) => v.id).join(', ')}) whose run code does not replay, so its throws are not counted (its rated legs still are).`)
  }
  const allKeys = new Map()
  for (const t of testers.values()) for (const v of t.visits.values()) for (const l of v.legs) allKeys.set(l.key, (allKeys.get(l.key) ?? 0) + 1)
  const frozen = opts.frozen ?? [...allKeys.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
  const leadOf = (key) => /;lead=(\d+)/.exec(key)?.[1] ?? '?'

  const rows = []
  for (const t of testers.values()) {
    const visits = [...t.visits.values()]
    const legs = visits.flatMap((v) => v.legs)
    const won = legs.filter((l) => l.won).length
    const rated = legs.filter((l) => l.rating !== 'not rated')
    const count = (r) => rated.filter((l) => l.rating === r).length
    const cur = visits.findLast((v) => v.isCurrent) ?? visits.at(-1)
    const lastWon = cur ? cur.legs.filter((l) => l.won).at(-1) : undefined
    const quitDarts = cur ? Math.max(0, cur.throws - (lastWon ? lastWon.start + lastWon.darts : 0)) : 0
    const lastLeg = cur?.legs.at(-1)
    const inProgress = cur && cur.throws > (lastLeg ? lastLeg.start + lastLeg.darts : 0) ? 1 : 0
    const started = legs.length + inProgress
    const leads = [...new Set(legs.map((l) => leadOf(l.key)))]
    const off = legs.filter((l) => l.key !== frozen).length
    const mostly = count('mostly')
    rows.push({
      name: t.name, device: t.device, started, won, mostly, sometimes: count('sometimes'), rarely: count('rarely'),
      reached10: won >= GATE_LEGS, startedAnother: started > GATE_LEGS, quitDarts,
      lead: leads.join('/') || '?', offSettings: off,
      aimedOk: rated.length > 0 && mostly * 2 >= rated.length,
    })
  }
  const n = rows.length
  const ok1 = rows.filter((r) => r.aimedOk).length
  const ok2 = rows.filter((r) => r.reached10 && r.startedAnother).length
  const pass = n >= 5 && ok1 >= 4 && ok2 >= 3
  const verdict = `${pass ? 'PASS' : 'NOT YET'}: ${ok1} of ${n} testers say darts landed where aimed "mostly" (need 4 of 5), ${ok2} of ${n} started another leg (need 3 of 5)` +
    (n < 5 ? `. Only ${n} testers pasted: Gate 1 needs 5.` : '')
  const out = ['tester | phone | legs started | won | mostly/sometimes/rarely | reached 10 | started another | darts after last win | lead (ms) | legs off frozen settings']
  for (const r of rows) {
    out.push(
      `${r.name} | ${r.device || 'n/a'} | ${r.started} | ${r.won} | ${r.mostly}/${r.sometimes}/${r.rarely} | ${r.reached10 ? 'yes' : 'no'} | ${r.startedAnother ? 'yes' : 'no'} | ${r.quitDarts} | ${r.lead} | ${r.offSettings}`,
    )
  }
  out.push(`frozen settings used for the check: ${frozen || 'none found'}`)
  if (rows.some((r) => r.offSettings > 0)) out.push('WARNING: some legs were played on settings other than the frozen set (see the last column).')
  for (const r of rows) {
    if (r.offSettings > 0) out.push(`WARNING: ${r.name} has ${r.offSettings} leg${r.offSettings === 1 ? '' : 's'} on settings other than the frozen set.`)
    if (r.started < GATE_LEGS) out.push(`WARNING: ${r.name}: ${r.started} leg${r.started === 1 ? '' : 's'}, bar is ${GATE_LEGS}.`)
  }
  out.push(...warnings)
  out.push(verdict)
  const decisionDraft = [
    `- **${new Date().toISOString().slice(0, 10)} · Gate 1 (throw feel) read.** ${pass ? 'Passed' : 'Not passed (check the spoken answers before deciding)'}.`,
    `  From pasted results (proxies): ${ok1} of ${n} said "mostly" on at least half their rated legs; ${ok2} of ${n} started an 11th leg.`,
    '  Spoken answers (Sam to fill in): aimed Mostly/Sometimes/Rarely, wanted another leg Yes/No.',
    `  Frozen settings: ${frozen || 'unknown'}. Why: the roadmap rule, 4 of 5 "mostly" and 3 of 5 start another leg.`,
  ].join('\n')
  return { rows, lines: out, decisionDraft, pass, verdict, frozen }
}

/**
 * A ready-to-paste docs/decisions.md entry (`--decision-md`). `opts.date` is YYYY-MM-DD (default today), `opts.attempt`
 * is 1 (first read) or 2 (after the fail-once week). Bar and next steps come from docs/roadmap.md and
 * docs/playtests/fail-once-kit.md. Gate numbers are not changed here.
 */
export function decisionMarkdown(text, opts = {}) {
  const r = readout(text, opts)
  const date = opts.date ?? new Date().toISOString().slice(0, 10)
  const attempt = opts.attempt ?? 1
  const next = r.rows.length < 5
    ? `Next: not a fail yet. Only ${r.rows.length} testers pasted and Gate 1 needs 5. Collect the rest and run this again.`
    : r.pass
    ? 'Next: Gate 1 passed, so M1 can start (issue #30 spec shortlist). Sam confirms in this file first.'
    : attempt >= 2
      ? 'Next: failed twice. Stop: snooker fallback or drop (rule in docs/roadmap.md). Sam decides.'
      : 'Next: failed once. One more week of tuning with notes on what felt wrong: use docs/playtests/fail-once-kit.md (pick one Forgiving setting, Sam decides). Fail twice means stop.'
  const table = [
    '  | Tester | Phone | Legs started | Won | Mostly/Sometimes/Rarely | Reached 10 | Started another |',
    '  |---|---|---|---|---|---|---|',
    ...r.rows.map((x) => `  | ${x.name} | ${x.device || 'n/a'} | ${x.started} | ${x.won} | ${x.mostly}/${x.sometimes}/${x.rarely} | ${x.reached10 ? 'yes' : 'no'} | ${x.startedAnother ? 'yes' : 'no'} |`),
  ]
  return [
    `- **${date} · Gate 1 (throw feel) read${attempt >= 2 ? ' (second read)' : ''}.** ${r.verdict}`,
    '  Bar: 4 of 5 say darts landed where aimed "most of the time"; 3 of 5 start another leg.',
    ...table,
    `  Frozen settings: ${r.frozen || 'unknown'}.`,
    '  Spoken answers (Sam to fill in): aimed Mostly/Sometimes/Rarely, wanted another leg Yes/No.',
    `  ${next}`,
  ].join('\n')
}


if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2]
  if (!file) {
    console.error('Usage: node scripts/analyse-runs.mjs <file with run codes, share links or pasted results> (needs Node 22.18 or newer)')
    process.exitCode = 1
  } else {
    const text = readFileSync(file, 'utf8')
    const fi = process.argv.indexOf('--frozen')
    const frozen = fi > 0 && !process.argv[fi + 1]?.startsWith('--') ? process.argv[fi + 1] : undefined
    if (process.argv.includes('--readout') && process.argv.includes('--decision-md')) {
      console.log(decisionMarkdown(text, { frozen, attempt: process.argv.includes('--second-read') ? 2 : 1 }))
    } else if (process.argv.includes('--readout')) {
      const r = readout(text, { frozen })
      console.log(`${r.lines.join('\n')}\n\nDraft for docs/decisions.md:\n${r.decisionDraft}`)
    } else console.log(analyse(text).join('\n'))
  }
}
