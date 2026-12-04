# Taste Drills Page Requirements

Last updated: 2026-12-04

## Page identity

- Public route: `drills.html`
- Product role: quick "which is better?" practice that trains the visitor's eye for UI quality, one design principle at a time
- Canonical runtime: `src/features/drills/drills.js`
- Drill content: `src/features/drills/drills-data.js`
- Main styles: `src/features/drills/drills.css`

## Page goal

Let visitors build UI taste through short, repeatable comparisons: two versions of the same screen differ in exactly one principle; they pick on instinct, then learn the reason and a rule they can reuse.

## Core user task

A visitor should be able to:

1. See two versions of a small screen and pick the better one (click, or A / B / ← / →).
2. Read why it is better, a one-line rule to remember, and open the matching UI Dictionary term.
3. Go to the next drill (button or Enter) and see progress, the current streak and lifetime accuracy.
4. Finish a round of 12 and see the score per principle, the weakest principle, and a way to practise again or review their own screen in the Taste coach.

## Core functions

- 12 built-in drills, two per Taste coach dimension (hierarchy, spacing, typography, color, alignment, consistency). Each has an id, principle, UI Dictionary term, bilingual title / question / why / rule, and `render(good, language)` that returns the screen's HTML with inline styles.
- A round shuffles the drills and puts the better version on a random side; mockups render in `iframe sandbox=""` (no scripts) with the shared `FRAME_CSS`.
- After a pick: the better version gets a green border and badge, a wrong pick a red border, and the answer panel shows the verdict, title, explanation, rule and term link.
- The round in progress is kept in `sessionStorage` (`ondesign-drills-round`); lifetime right / total per drill and the best streak in `localStorage` (`ondesign-drills-progress`), used for the accuracy stat.
- Summary: score, per-principle bars for the round, the weakest principle, "Practice again" (a new shuffled round) and a link to the Taste coach.
- Bilingual UI and mockup text through the global language switch.

## Information structure

1. Header: kicker, title, lead, stats (progress, streak, accuracy)
2. Drill card: progress bar, principle tag and count, question, hint, two versions, answer panel
3. Summary card (replaces the drill card at the end of a round)

## Interaction rules

- Picking is final for that drill; versions are disabled after a pick.
- Keyboard: A / ← picks the left version, B / → the right one, Enter goes on after a pick.
- Respect `prefers-reduced-motion`: no hover lift or progress animation, instant scrolling.

## Keep

- One principle per drill, with an explanation and a reusable rule.
- Links into the UI Dictionary and the Taste coach.
- No server calls: drills work offline and cost nothing.

## Remove / avoid

- Trick questions where both versions are reasonable choices.
- Sending answers anywhere; results stay in the browser.

## Modification boundary

Drills practise judgement with fixed examples. Reviewing the visitor's own screens belongs to the Taste coach, generating designs to the Design arena, and term explanations to the UI Dictionary. Add drills in `drills-data.js` only when the better version is clearly better for a single, nameable reason.
