# Sam's Gate 1 runbook (6 steps)

Gate rule: `docs/roadmap.md`. Full pack: `2026-11-28-gate1-throw-feel.md`. Stuck testers: `tester-support-sheet.md`.

1. **Freeze the throw.** On your phone open `/lab` on the preview (https://tungstrike-git-gate1-sam-dev-projects.vercel.app/lab),
   tune, then use the share link. Needs: you, your phone.
2. **Set up the feedback form.** Create a Formspree form, put its URL in Vercel as `VITE_FEEDBACK_URL` (preview and
   production), then redeploy `gate1`. Needs: you (Vercel and form accounts). Skip it and testers paste results back instead.
3. **Build the tester link.** Base preview URL + `/#v1&` + the settings from step 1 (for example `...app/#v1&rad=25;lead=60`).
4. **Check it:** `npm run preflight -- <tester link>`. Fix any FAIL before sending. Needs: the link from step 3.
5. **Send it.** Paste the message from section 2 of the playtest pack to 5 people who are not you (3 who know darts,
   2 casual; at least one of the five on a mid-range Android). Needs: 5 testers. Ask them the questions in section 3 afterwards.
6. **Read the result.** Save every tester's pasted text into one file with a `Tester: <name>` line above each paste, then run
   `node scripts/analyse-runs.mjs <file> --readout --frozen '<settings key>'`. Check the spoken answers too, then add the
   verdict to `docs/decisions.md` (`--readout --decision-md` prints a ready entry). On a fail, see `fail-once-kit.md`. Pass: 4 of 5 "mostly", 3 of 5 start another leg.

Don't change the throw setting after testers have the link.
