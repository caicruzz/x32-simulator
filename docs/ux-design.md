# UX design decisions

This file records how the game teaches and why. It covers the decisions that shape
the learner's experience, so new levels follow the same rules. Add a section when a
decision is made, and keep the date and the reason.

## Objective cards: numbered steps (2026-12-13)

**Problem.** In a playtest, a first-time player found the objectives hard to follow.
Some objectives packed several actions into one sentence ("SELECT channel 1, then
press MAIN LR BUS"). The card sits far above the controls it describes, and its gray
blended into the gray console.

**Decision.** Every objective card has three parts:

1. **Goal**: a short title that says what to achieve, e.g. "Send the Vocal to the
   main speakers." It doesn't name every control.
2. **Steps**: a numbered list, one action per step. Each step starts with the verb
   and names the control. A step ticks off as soon as the console shows it is done,
   and the next step is highlighted. Printed console labels appear as key caps
   (written `[[MAIN LR BUS]]` in the message files).
3. **Why**: one short sentence, set smaller and dimmer below the steps.

Quizzes have no steps. Fault-finding objectives get one step that sets the task
without giving the answer away.

**Console callout.** Once the hint is showing (the learner pressed Hint, or the hint
appeared on its own), a blue label is pinned beside the control for the current step,
e.g. "② Press MAIN LR BUS". It only appears with the hint, so players still try first.

**Color.** The objective card is a dark blue slate with a blue left edge. The blue
matches the X32 screen and stands out from the console grays. Green stays for
"learned" messages and yellow for hints.

**Why.** Tutorial guidance generally says to put one action on each step, start each
step with the action, and point at the control instead of describing where it is.
Sources: [NN/g on tutorials](https://www.nngroup.com/articles/onboarding-tutorials/),
[Microsoft style guide on procedures](https://learn.microsoft.com/en-us/style-guide/procedures-instructions/writing-step-by-step-instructions),
[Game Developer on tutorial attention](https://www.gamedeveloper.com/design/why-do-players-turn-a-blind-eye-tutorial-design-and-selective-attention-).

**Options considered.** A callout that is always on, which is easiest to follow but
leaves little for Hint to add. Rewriting the text and changing the color only, which
keeps the multi-action sentences and the gap between the card and the console.

**Writing steps for a new objective.**
- One action per step, starting with the verb: Press, Turn, Drag, Raise, Watch.
- Name printed labels exactly as on the console, in `[[...]]`. Labels stay in English
  in every language.
- Give each step a `done` check when the console can tell, so it ticks off live, and
  a `target` control id for the callout.
- Keep the goal title free of control names when the steps already say them.

## Hint and Show me (2026-12-13)

**Problem.** In a playtest, a first-time player pressed Show me right away instead of
trying. Once it ran, the demo moved too fast to see the answer.

**Decision.**
- Hints come first. Show me stays hidden until the hint has been showing for 30
  seconds, and the timer starts over on each objective. The hint counts whether the
  learner pressed Hint or it appeared on its own (after 20 s, or 30 s in the faults
  stage). So Show me appears about 30 s after asking for a hint, or after roughly
  50 to 60 s for a player who never asks.
- The Show me demo plays at half speed (`SHOW_ME_PACE = 0.5`), so each move is easy
  to follow and the final console state is clear.

**Why.** Puzzle games, escape rooms and tutoring software give help in tiers: a nudge
first and the full answer last, with a delay in between. Without the delay, learners
click straight through to the answer and learn less.
