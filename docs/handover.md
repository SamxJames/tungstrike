# Handover

Kept current by `/handover` at the end of every Claude Code session. Read this first.

## Status
- **Milestone:** M0 (Foundations and Throw Lab) is **merged to `main`**. The Gate 1 test build lives on the long-lived
  `gate1` branch, which has a Vercel preview at `https://tungstrike-git-gate1-sam-dev-projects.vercel.app` (preview only, nothing in production).
- What it does: `/` is a solo 501 leg with par, warm-up and lead check, and a "did darts land where you aimed?" rating per
  won leg; `/lab` tunes the throw with sliders (release pad at the bottom, in thumb reach), a 10-dart drill report and
  share links. Results go out by Send (form) or Copy; throw logs survive reloads until sent.
- Perf tooling: `npm run perf:budget` (JS size, runs in CI) and `npm run perf:baseline` (slow-CPU frame check, run by hand).
- Gate 1 tooling: `npm run preflight -- <tester link>` checks the link before you send it; `node scripts/analyse-runs.mjs <file> --readout`
  gives one row per tester and the pass/fail line. Playtest pack: `docs/playtests/2026-11-28-gate1-throw-feel.md`.
- The tester throw setting is **frozen until Gate 1 is read on 2026-12-06** (a CI guard for this is in PR #43).
- Spec: `docs/superpowers/specs/2026-11-16-m0-foundations-throw-lab.md`.

## Open threads
- Board: `agent-ready` issues #24-#29, #31-#35 (polish, accessibility, performance, auto-send #29, fail-once kit).
- #12 still has two items that change a setting default or the frozen throw (60 ms default lead, rating a won leg after reload): hold until Gate 1 is read.
- #36 (HUD over board numbers on short screens) held until Gate 1 is read. #30 (M1 spec shortlist) starts when Gate 1 passes.
- Deferred on purpose: extra Lab stats (timing share, T20 rate, 3-dart average are in the analysis script).

## Waiting on Sam
- Freeze the tester throw setting from `/lab` on your phone (share the link) for Gate 1.
- Feedback form: create one (Formspree recommended), set `VITE_FEEDBACK_URL` in Vercel (preview and production), and add the name to `.env.example` by hand.
- Line up 5 non-Sam phone testers for Gate 1 (#8, target 2026-12-06).
- Name checks: domain, UKIPO/EUIPO/USPTO, handles (#7; see `docs/brief.md`).
- Open PRs that are yours: #9 (board setup) and #43 (freeze guard, touches the frozen throw files list).

## Session log
(newest first, one or two lines each)
- 2026-12-22: #77 `src/ui/contrast.test.ts` checks WCAG contrast (4.5:1 text, 3:1 pad) for the colour pairs in `styles.css`, read from the CSS itself; a bad colour fails it (tried). All pairs already pass, no CSS change. Test only.
- 2026-12-21: #76 `node scripts/analyse-runs.mjs <file> --readout --decision-md` prints a ready decisions.md entry (date, tester table, verdict vs the bar, fail-once/fail-twice next step; `--second-read` for the retest). Tooling only; gate numbers untouched.
- 2026-12-21: #75 link banner: a yellow strip says 'Open this link in Safari or Chrome.' when storage is blocked and 'This link looks damaged. Ask for a new one.' for a bad settings code (`src/ui/linkBanner.ts`, `LinkBanner.tsx`). Taps pass through it; first tap or 12 s hides it. Settings and throw untouched. Chromium e2e green; webkit not installed in the cloud sandbox.
- 2026-12-21: #74 crash screen: if `/` or `/lab` crashes the tester sees 'Something broke. Reload the page.' and a Reload button; stored visits and ratings are untouched (`src/ui/crash.tsx`, test in `tests/e2e/data-path.spec.ts`). Throw untouched. Chromium e2e green; webkit not installed in the cloud sandbox.
- 2026-12-15: #68 pinned the exact Copy/Send text, visit cap and Lab share-link round trip in `src/ui/payload-text.test.ts` (changing a string now fails a test). Tests only.
- 2026-12-15: #67 README rewritten: how to play, the Lab, a commands table, Gate 1 pack link, frozen-setting note. Docs only.
- 2026-12-14: #66 sample tester pastes (`docs/playtests/sample-pastes.txt`, made by `scripts/gen-sample-pastes.mjs`): 5 fake testers incl. other settings, under 10 legs and a corrupt code; a test pins the readout table and warnings. Tooling/docs only.
- 2026-12-14: #65 Gate 1 playtest pack refreshed to match the app: Send/Copy my results wording, when Send appears, 'last verified' date, a fewer-than-5-testers line. Gate numbers untouched. Docs only.
- 2026-12-14: #64 Sam's Gate 1 runbook (`docs/playtests/sam-runbook.md`, 6 steps, 17 lines). Docs only.
- 2026-12-08: #58 page meta: description, Open Graph tags and an original SVG favicon on `/` and `/lab`; Lab title is now 'Throw Lab · Tungstrike'. Markup only (`tests/e2e/page-meta.spec.ts`); throw untouched. Chromium e2e green; webkit could not install in the cloud sandbox.
- 2026-12-08: #57 data-path e2e (`tests/e2e/data-path.spec.ts`): blocked storage shows the private-tab notice; failed Send keeps the throw log; unsent visit survives a reload. Playwright dev server now gets a fake `VITE_FEEDBACK_URL` so Send shows. Test only.
- 2026-12-07: #56 phone layout test (`tests/e2e/phone-layout.spec.ts`): at 390x844 and 360x640 it checks landing, warm-up, mid-leg, results, won-leg and /lab for buttons under 44px and sideways scroll, naming offenders. Test only.
- 2026-12-07: #55 tester support sheet (`docs/playtests/tester-support-sheet.md`), linked from the playtest pack. Docs only.
- 2026-12-07: #54 readout warnings: `--readout` now prints per-tester warnings (off frozen settings, fewer than 10 legs, visit id under two testers, visit that fails replay). Verdict unchanged. Tooling only.
- 2026-12-03: #35 warm-up Skip moved 8px lower with the top safe-area inset (44px tall); end-of-warm-up advice now reads 'Your taps land a bit late. Shift your timing by 40 ms?'. Copy/layout only; calibration numbers and throw untouched. Chromium e2e green; webkit could not install in the cloud sandbox.
- 2026-12-02: #34 won-leg screen: rating buttons and 'Another leg' now sit pinned at the bottom edge (bottom half at 390x844 and 360x640, before and after rating). Layout only; throw untouched.
- 2026-12-02: #32 after Copy, the line now says to paste it into chat or email and send it back to whoever invited you; the send-failed line says the same. Copy only; throw untouched.
- 2026-12-02: #31 landing screen: one line on how to play, plain-English timing-check note, Skip is now a yellow 'Skip and play' button above the TAP box (first screen only). Copy/layout only; throw untouched.
- 2026-12-01: #28 fail-once week kit written (`docs/playtests/fail-once-kit.md`): notes template, pattern table, 4 candidate Forgiving settings (none applied). Docs only.
- 2026-12-01: #26 performance baseline: CI now fails if built JS (gzipped) grows past 21.9 kB + 20% (`npm run perf:budget`, baseline in `perf-budget.json`); `npm run perf:baseline` measures frame drops and tap-to-dart delay at 4x slow CPU. Tooling only.
- 2026-11-30: #25 handover tidied: M0 merged, gate1 preview, waiting-on-Sam list refreshed; decisions logged.
- 2026-11-30: #12 (part) full visit store now drops already-sent visits before unsent ones. Still open on #12: 60 ms default lead (a setting default, after Gate 1), rating a won leg after a reload.
- 2026-11-29: #23 Gate 1 readout: `node scripts/analyse-runs.mjs <file> --readout` gives one row per tester, the pass/fail line and a decisions.md draft. Add `Tester: <name>` lines in the paste file.
- 2026-11-29: #22 `npm run preflight -- <tester link>` checks login wall, frozen settings, feedback form and build vs `gate1`. Run it before sending the link.
- 2026-11-29: #19 Gate 1 playtest pack written (`docs/playtests/2026-11-28-gate1-throw-feel.md`). Sam still pastes the frozen Lab settings into the link.
- 2026-11-29: #12 Lab layout: board above, release pad at the bottom (min 96px), sliders scroll above it. Left for later: 60 ms default lead off the 4 ms grid (a setting default), unsent-visit eviction.
- 2026-11-27: #14 analysis polish: fullest copy of a visit wins (any paste order), label is now "per-turn avg", a code that
  fails during replay is reported as invalid instead of crashing the analysis.
- 2026-11-27: M0 final fix wave: visits kept across reloads, private-tab notice, landscape fixes, first-screen intro,
  overlay contrast, CI build step, guard hardening, more pinned tests and a second replay golden.
