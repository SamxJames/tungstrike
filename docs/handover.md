# Handover

Kept current by `/handover` at the end of every Claude Code session. Read this first.

## Status
- **Milestone:** M0 (Foundations and Throw Lab) is built on branch `feat/m0-foundations` (worktree `.claude/worktrees/m0`),
  final fix wave done, all checks green. Not merged, not deployed. Next: PR to `main` once Sam has looked.
- What it does: `/` is a solo 501 leg with par, warm-up and lead check, and a "did darts land where you aimed?" rating per
  won leg; `/lab` tunes the throw with sliders, a 10-dart drill report and share links. Results go out by Send (form) or
  Copy; throw logs survive reloads on the phone until sent. `node scripts/analyse-runs.mjs <file>` replays pasted results.
- Spec: `docs/superpowers/specs/2026-11-16-m0-foundations-throw-lab.md`.

## Open threads
- Open the M0 PR from `feat/m0-foundations` (mobile screenshots attached), then a Vercel preview link for testers.
- Deferred on purpose: Lab pad position, drill verdict band, extra stats (timing share, T20 rate, 3-dart average).

## Waiting on Sam
- Tune the throw in `/lab` on your phone and freeze the settings for Gate 1 (share the link).
- Feedback form: create one (Formspree recommended: it takes JSON posts; Tally has no public JSON endpoint as far as we
  know), then set `VITE_FEEDBACK_URL` in Vercel (preview and production) and add the name to `.env.example` by hand.
- Vercel: connect the repo and send the preview link.
- Line up 5 non-Sam phone testers for Gate 1 (target 2026-12-06).
- Name checks (domain, UKIPO/EUIPO/USPTO, handles): see `docs/brief.md`.

## Session log
(newest first, one or two lines each)
- 2026-11-30: #24 freeze guard: CI fails a PR that edits the frozen throw files (`scripts/freeze-guard.mjs`). Remove after Gate 1, with Sam's OK. Not merged: touches CI config, so it waits for Sam.
- 2026-11-30: #12 (part) full visit store now drops already-sent visits before unsent ones. Still open on #12: 60 ms default lead (a setting default, after Gate 1), rating a won leg after a reload.
- 2026-11-29: #23 Gate 1 readout: `node scripts/analyse-runs.mjs <file> --readout` gives one row per tester, the pass/fail line and a decisions.md draft. Add `Tester: <name>` lines in the paste file.
- 2026-11-29: #22 `npm run preflight -- <tester link>` checks login wall, frozen settings, feedback form and build vs `gate1`. Run it before sending the link.
- 2026-11-29: #19 Gate 1 playtest pack written (`docs/playtests/2026-11-28-gate1-throw-feel.md`). Sam still pastes the frozen Lab settings into the link.
- 2026-11-29: #12 Lab layout: board above, release pad at the bottom (min 96px), sliders scroll above it. Left for later: 60 ms default lead off the 4 ms grid (a setting default), unsent-visit eviction.
- 2026-11-27: #14 analysis polish: fullest copy of a visit wins (any paste order), label is now "per-turn avg", a code that
  fails during replay is reported as invalid instead of crashing the analysis.
- 2026-11-27: M0 final fix wave: visits kept across reloads, private-tab notice, landscape fixes, first-screen intro,
  overlay contrast, CI build step, guard hardening, more pinned tests and a second replay golden.
