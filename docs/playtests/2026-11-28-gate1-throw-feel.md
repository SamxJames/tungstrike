# Gate 1 playtest pack: does the throw feel good?

Short version for Sam: `sam-runbook.md`.

Last verified against the app text (`src/ui/Leg.tsx`): 2026-12-14. Re-check if button wording changes.

Gate rule is in `docs/roadmap.md` (Gate 1, read 2026-12-06). Five testers who are **not Sam**, each on their own phone.

## 1. The link
Base: https://tungstrike-git-gate1-sam-dev-projects.vercel.app (the `gate1` branch; to change what testers see, fast-forward `gate1` to `main`).

Full tester link: `https://tungstrike-git-gate1-sam-dev-projects.vercel.app/#v1&<<SAM: PASTE THE FROZEN LAB SETTINGS HERE>>`

- **Sam still has to do this:** tune in `/lab` on your phone, freeze the settings, copy the share link, and replace the
  placeholder above. Do not send the pack until the placeholder is gone.
- Once testers have the link, the throw is frozen until Gate 1 is read (see `docs/decisions.md`).

## 2. Message to paste into WhatsApp
> Could you test a small free darts game for me on your own phone? Open <LINK> (nothing to install) and play at least 10
> legs if you can, about 3 minutes each; every leg ends on a double, like real darts.
> When you're done, tap "Send my results" (or "Copy my results" if you don't see Send) and, if you copied, paste the text back to me here.
> You'll find both under "Results" during a leg, and on the screen after you win a leg and answer the quick question.
> Then please answer a few quick questions: did the darts land where you aimed, did you want another go, what felt off?

Notes for Sam:
- "Send my results" only shows when the feedback form address (`VITE_FEEDBACK_URL`) is set in Vercel. If it is not set,
  testers see only "Copy my results" and paste it back to you; delete the "Send" wording from the message then.
  After Copy the game tells them to paste it into chat or email and send it back to whoever invited them.
- When a leg is won the game asks "Did darts land where you aimed?" with Mostly / Sometimes / Rarely, then shows
  "Another leg". Testers don't need to be told this.
- Testers are told to play as many as they like, not exactly 10 (decision 2026-11-16, wording A).
- Mix: 3 who know darts, 2 casual, at least one mid-range Android.

## 3. Questions (ask after they finish)
Questions 1 and 2 are the two pass criteria; 3 to 5 are context for tuning. The game already asks question 1 after every won leg (Mostly / Sometimes / Rarely).
1. Overall, did darts land where you aimed? **Mostly / Sometimes / Rarely** (pass criterion 1).
2. Did you want to play another leg when you stopped? **Yes / No / Not sure** (pass criterion 2; the results only show legs
   started, not whether they were asked, so this answer is the measure).
3. What felt off? (free text: timing, the crosshair, the release button, anything)
4. Which phone and browser were you on?
5. Anything confusing before your first throw?

## 4. Results table (one row per tester)
| Tester | Phone | Legs played | Aimed: Mostly / Sometimes / Rarely | Wanted another leg | What felt off |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |

**Pass:** at least 4 of 5 say darts land where they aimed "most of the time", **and** at least 3 of 5 start another leg
without being asked.

**If fewer than 5 testers by the read date (2026-12-06):** don't call a pass or fail on fewer than 5. Read what you have
with the readout, record it in `docs/decisions.md` as "not enough testers", and set a new read date.

**Fail once:** one more week of tuning, with notes on what felt wrong. **Fail twice:** stop. Switch to the snooker
fallback, or drop the project. Don't build cards on a throw that doesn't feel good.

## 5. What Sam reads afterwards
- Each tester's pasted "Copy my results" text (one block per visit; earlier unsent visits are included in the same paste).
- Save all pastes into one file, then run `node scripts/analyse-runs.mjs <file>` (Node 22.18+). It replays every run code
  and prints one line per run: legs started and won, darts per won leg, busts, on-target %, timing share of misses,
  T20 / in 20 / near 20 rates, per-turn average. A "log gap detected" note means that run may not replay every dart.
- "Legs played" for the table: use `won` (finished legs) from that output, since `legs started` includes an unfinished
  leg. A tester counts toward "10 or more legs" at 10+ won.

## 6. Tester support
Short copy-paste replies for likely problems: `tester-support-sheet.md`.

## 7. One-table readout (after all five have pasted)
Put a line `Tester: <name>` above each tester's paste (without it, testers are told apart by their Device line), save
everything in one file, then run `node scripts/analyse-runs.mjs <file> --readout --frozen '<settings key>'`.
The settings key is the text after `settings` in a "Leg" line (for example `#v1&rad=25;lead=60`); leave `--frozen` out to
use the most common one. You get one row per tester (legs, Mostly/Sometimes/Rarely, reached 10 legs, started another leg,
darts thrown after their last win, release lead, legs played on other settings), the pass/fail line from the roadmap and
a draft entry for `docs/decisions.md`.
What a good paste looks like, and a dry run of the readout on five made-up testers: `sample-pastes.txt`
(run `node scripts/analyse-runs.mjs docs/playtests/sample-pastes.txt --readout`). It includes one tester on other settings,
one under 10 legs and one corrupt code, so you can see each warning.
The script can only judge from the paste: "aimed ok" = Mostly on at least half of rated legs, "started another" = an 11th
leg. The spoken answers (questions 1 and 2) are the real measure: check them before recording the verdict.
