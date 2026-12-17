# Brief Tab → Week View (Time-Blocking) — Change Log

Built Dec 17-18, 2026 from the rebuilt spec. This file exists so Josh can review what was built, what judgment calls were made, and what to test — without reading the code.

## What was built

- A **Week View** toggle at the top of the Brief tab (next to the existing daily view — nothing about the daily Brief changed).
- **Desktop**: a 7-day (Mon–Sun) grid, hourly rows 7am–4pm, an Unscheduled tray and a Calls bucket per day.
- **Mobile** (viewport under 700px wide): the same grid, but with one day column instead of seven, Prev/Today/Next buttons, and a basic swipe gesture.
- **Drag and drop**, fully manual — no auto-scheduling or auto-reshuffling anywhere on this page. Reuses the same touch-and-mouse Pointer Events approach already used elsewhere in this app (Suggested Plan's drag-to-reorder), extended from "nearest spot in a list" to "whichever grid cell is under your finger/pointer." No new library.
- **Calls bucket**: every call listed individually (never collapsed to a count), each with its own checkbox, and the bucket itself draggable into an hour slot for that same day.
- **Item type labels** (Josh / Trade / Call / Playbook / Bucket) and a 📌 pin icon on anything with a fixed due date.
- **Patterns** screen (via the "Patterns" button): total bumps/pushes, the 10 most-pushed and most-bumped items, and completions by hour of day.
- **Data logging**: every placement, move, and completion is recorded in a new `timeBlockLog` app_data key — see "Where the data lives" below.

## Judgment calls — flagged for review

1. **New `app_data` keys, not a schema change to `defs`'s meaning.** Two small additions to every deficiency: `blockHour` (which hour slot it's in, or `null`) and `isCall` (whether it's a Calls-bucket item). Both are additive and don't change how anything else in the app reads `defs`. Plus two brand-new keys: `timeBlockLog` (the append-only move history) and `callBucketHours` (where each day's Calls bucket currently sits). Logging lives in its own key, not folded into `defs`, so a growing history never bloats the one blob every tab already reads on every load.

2. **An item's "day" here is deliberately NOT the same as the Suggested Plan/capacity engine's forecasted day.** This page is "I place everything by hand" — so a regular item's day is just its real `dueDate`, or `plannedDate` if Josh has dragged it somewhere. It never reads or writes through `computeJoshDayPlan()` (the cap-fitting engine used elsewhere). Practical effect: a flexible item can show on a different day here than where Suggested Plan currently has it landing, until Josh actually drags it in Week View — at which point `plannedDate` is set and both views agree (the capacity cascade tool already honored that same pin before this feature existed).

3. **Dragging to a different day always sets `plannedDate`**, even for a fixed item — matching the spec's own wording exactly ("updates its plannedDate, same as moving it anywhere else in the app"). This is a deliberate choice to keep Week View dragging frictionless (no confirm dialog), even though editing a fixed item's due date from the regular Edit screen still asks for confirmation. The item's real `dueDate` (its actual deadline) is untouched by a Week View drag — only where Josh has decided to actually work on it.

4. **Editing a def's `dueDate` anywhere else in the app now also clears `blockHour`** (it already cleared `plannedDate`) — a stale hour slot pointing at a day that no longer applies would otherwise linger. Two call sites changed: the Edit Deficiency modal and the quick-date-set button on the Deficiencies tab. Nothing else about either of those screens changed.

5. **Calls never change day by dragging.** A call's day is fixed by whichever day's bucket it was added to; only the whole bucket's *hour*, within its own day, is draggable. Spec only asked for the bucket to be droppable into a slot "carrying its calls with it" — moving a call (or the whole bucket) to a *different day* wasn't asked for, so it isn't built. Want that added later, say so.

6. **Calls skip the "How long did this actually take?" modal** that every other Mark Done goes through. That modal exists to build real actual-vs-estimate history, which doesn't mean anything for a quick phone call — popping it for every single call checkbox would be exactly the friction this page is trying to avoid.

7. **The spec's six listed item types collapse to five labels.** "Fixed appointment/commitment" isn't a separate data type in this app — a fixed due date already exists on any item (Josh's, Trade's, a Playbook row) and is already shown via the 📌 pin, so it isn't also a second, overlapping type label. Order of priority when an item could match more than one: Call → Playbook → Bucket (site) → Trade → Josh.

8. **A first-ever drag of any item is logged as "placed," never as a bump or push** — even if its day visibly changes from wherever it used to sit. The point of bump/push counts is "this keeps getting rescheduled," and the very first time something is dragged into this new feature at all isn't a real schedule slip, just adopting the tool. Every move after that first one is classified normally.

9. **Same-day moves to an *earlier* hour aren't logged as a bump** (only later-same-day counts, per the spec's own definition) — they're still recorded in `timeBlockLog`, just not counted toward the bump total.

10. Dropping a regular item onto the Calls row, or dropping the Calls bucket onto its own Unscheduled tray cell, both just mean "unscheduled" (no specific hour) — there's no meaningful difference between those two drop targets for that purpose, so no special-casing was added.

## Where the data lives

- `defs[].blockHour` — number (7–15) or `null`. `defs[].isCall` — boolean.
- `timeBlockLog` — array of `{id, itemId, action, from, to, moveKind, timestamp}`. `itemId` is a real def id, or `"calls:<day>"` for a Calls-bucket move. `action` is `placed` | `moved` | `completed`. `moveKind` is `bump` | `push` | `null`.
- `callBucketHours` — `{ "2026-12-18": 13, ... }`, one entry per day that's had its Calls bucket placed into a slot.

All three ride the app's existing chat-safe-writes machinery automatically (same `sget`/`sset` every other key uses) — nothing new was needed there.

## What still needs Josh's eyes

- Try it on your phone first, since that's the daily-use case — the single-day view, swipe, and drag all need real-finger testing, not just a mouse.
- The "first drag doesn't count as a push" rule (#8 above) — if that's not how you want Patterns to read, it's a one-line change.
- Patterns is genuinely basic right now (a plain list/table, per the spec's own "can be basic"). More useful once there's a few weeks of real data in it.
- Nothing here has been marked done — same as every other feature this session, you test it, then say so.

## Not built (out of scope, not asked for)

- Moving a call, or the whole Calls bucket, to a different day.
- Any visual drag "reflow" animation inside a cell (the existing Suggested Plan reorder has a nicer sliding animation for its single list; cells here are small and usually hold 0-3 chips, so a plain appear/disappear was used instead to keep this shippable).
- Weekend columns aren't collapsed/narrowed on desktop (they're just rendered the same width as every other day) — purely cosmetic, easy to adjust later if it's visually noisy.
