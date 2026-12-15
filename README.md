# Tungstrike

A free browser darts roguelite: Balatro on the oche, with a new tour every day. Working name. See `docs/brief.md`.

Built mostly by Claude Code, using an agent-first workflow:
- `CLAUDE.md`: how agents work here (Superpowers flow, gates, rules).
- `docs/brief.md` · `docs/roadmap.md` · `docs/decisions.md` · `docs/handover.md`
- `.claude/`: shared Claude Code setup (Superpowers enabled, a Stop hook that runs `npm run check`, project agents, and the
  `/next`, `/handover` and `/playtest-pack` commands).
- GitHub Issues = backlog (`agent-ready`, `waiting-on-sam`).

Start a session: open Claude Code in this repo and type `/next`.

Requires Node 22.18 or newer (the scripts import `.ts` files directly). `npm install`, then `npm run dev` or `npm run check`.

## How to play a leg

Each leg is a 501 game on a phone-sized board. Tap the board to place the target (it snaps to the centre of the bed),
watch the crosshair wobble, then tap the pad at the bottom to throw. Finish the 501; par is the dart count to beat. After a
won leg you say whether the darts landed where you aimed. A timing check and a 10-dart warm-up come first, and you can
skip both.

## The Throw Lab

Open `/lab` (for example `npm run dev`, then `/lab`). Sliders tune the throw, the release pad sits at the bottom within
thumb reach, and a 10-dart drill gives a short report you can share as a link.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local dev server |
| `npm run check` | Guard, lint, typecheck and tests. Must pass before any PR |
| `npm run guard` | Checks the repo for banned names and marks |
| `npm run perf:budget` | Fails if the built JS grows past its budget (runs in CI) |
| `npm run perf:baseline` | Frame-drop check at 4x slower CPU (run by hand) |
| `npm run preflight -- <link>` | Checks a Gate 1 tester link before you send it |

## Gate 1 playtest

The throw-feel test for real phones is in `docs/playtests/2026-11-28-gate1-throw-feel.md`. The tester throw setting is
frozen until Gate 1 is read and recorded in `docs/decisions.md`.
