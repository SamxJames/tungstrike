# Fail-once week kit

Use this only if Gate 1 (read 2026-12-06) fails once. Rule in `docs/roadmap.md`: **one more week of tuning, with notes on
what felt wrong.** Fail twice: stop (snooker fallback or drop). Nothing here changes the game; the settings below are
**candidates only, none applied**.

## 1. What felt wrong (one page, fill in per tester)
Copy this block per tester. Fill it in from their pasted results and your chat with them.

```
Tester:            Phone/browser:
Legs won:          Aimed (Mostly / Sometimes / Rarely):     Wanted another leg (Y / N / unsure):
Where it went wrong (tick any):
[ ] Crosshair too jumpy / too fast      [ ] Crosshair too small to judge     [ ] Release felt late or early
[ ] Dart landed far from the crosshair  [ ] Misses felt random, not my fault [ ] Too hard to hit 20s at all
[ ] Legs too long / boring              [ ] Thumb in the way / pad awkward   [ ] Other:
Their words (exact quote):
One thing that would have made them play again:
```

## 2. Reading the pattern
Run `node scripts/analyse-runs.mjs <file>` (per-run on-target %, timing share of misses) and again with `--readout` (one row per tester), then match what you see:

| What the numbers and notes say | Likely cause | Try first |
|---|---|---|
| "Rarely/Sometimes aimed" and low on-target % | Wobble too wide or fast | Forgiving A or B |
| Misses mostly *not* timing (timing share low) | Scatter feels unfair | Forgiving B (smaller scatter cap) |
| Aimed fine, but won't play another leg | Not a throw problem: legs too slow or flat | Do not retune the throw; note it for M1 pacing |
| "Release felt late/early" | Lead is off for their phone | Lead nudge (see C) |
| Only the Android tester struggles | Frame rate or touch delay | Run `npm run perf:baseline` first, not a retune |

## 3. Forgiving shortlist (text only, none applied)
Defaults today: wobble 25, loop 1600 ms, shape 100 (figure-8), scatter cap 10, lead 60 ms. Allowed ranges are in
`src/core/settings.ts`. Change **one setting group at a time** so you know what helped.

- **A. Calmer crosshair:** wobble 18, loop 2000 ms, everything else default. Smaller and slower: easiest to time, least
  change to the feel of the board.
- **B. Fairer landing:** scatter cap 5, everything else default. The scatter cap is the whole point: same pace, fewer bad-luck misses.
- **C. Lead nudge:** default settings but lead 100 ms (or 20 ms if testers say it fires early). Lead is a per-phone
  setting, so test it on the phone that complained.
- **D. Full forgiving (last resort):** wobble 15, loop 2200 ms, scatter cap 3. Likely to pass the "aimed" question but
  risks feeling too easy; check the 3-dart average stays plausible (a guess of 40-65 per turn until the M1 simulator can confirm it).

Ask `game-designer` to review the pick before anything is applied. Use `balance-analyst` once the M1 simulator exists.

## 4. Running the week
1. Pick **one** candidate from section 3 (Sam's call; it changes the frozen setting and a setting default).
2. Tune it in `/lab`, freeze it, share link, replace the link in the pack. The share link does **not** carry lead: set lead on each tester's own phone.
3. Re-test with the **same five** if they will, or five new people. Record in the table below.
4. Read on the same rule: 4 of 5 "Mostly", and 3 of 5 start another leg.

## 5. Second-round results (one row per tester)
| Tester | Setting tried | Legs won | Aimed M / S / R | Wanted another leg | What felt off |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |

**Pass:** same as Gate 1. **Fail:** stop and decide with Sam: snooker fallback, or drop. Log it in `docs/decisions.md`.
