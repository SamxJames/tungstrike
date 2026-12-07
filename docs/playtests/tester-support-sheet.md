# Tester support sheet: copy-paste replies

For Sam, on his phone. Part of the Gate 1 pack (`2026-11-28-gate1-throw-feel.md`). Replies are short and friendly;
paste as they are. Wording A applies: testers play as many legs as they like, never push them to reach 10.

**Darts land late or early**
> Thanks, that's useful. At the start the game checks your timing and may say "Your taps land a bit late. Shift your timing by 40 ms?" (or early). You can accept it or skip. Either way, please keep playing and tell me how it feels.

(The game's timing check is separate from the frozen test setting. Don't promise a change to the throw during Gate 1.)

**Private tab: "your progress isn't saved"**
> That's fine. In a private tab your throws can't be kept on the phone, so tap "Copy my results" on the screen after each won leg (or under "Results") and paste it to me. Or open the link in a normal tab.

**Switched tabs or apps and the game stopped**
> That's on purpose: the game pauses when you leave it, so you don't lose darts. Come back to the tab and carry on.

**Rotated the phone**
> It's built for upright (portrait). Turn it back upright and it carries on. On the results screens in landscape you can scroll down to the buttons.

**"Could not send"**
> No problem. Tap "Copy my results" (on the won-leg screen, or under "Results"), paste it into this chat and send it to me. (If the Copy also fails, a box with the text appears: select it and copy by hand.)

**Reloaded or closed the page before sending**
> Your throws are kept on the phone. Open the link again, finish a leg, and "Copy my results". It also includes any earlier results not sent yet ("Also includes 1 earlier visit...").

**"I stopped after 2 legs"** (never push them to play more)
> Thanks for trying it! Two legs is useful. When you stopped, did you want another go, yes, no or not sure? And did the darts land where you aimed: mostly, sometimes or rarely? Paste your results if you can. Totally fine if that's enough.

Source: messages match `src/ui/Leg.tsx`, `calibrate-math.ts`, `ThrowStage.tsx` (pauses on tab hide), `visits.ts`, `styles.css`.
