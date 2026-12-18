# Brief Tab → Week View (Time-Blocking) — Change Log

Built Dec 17-18, 2026 from the rebuilt spec. This file exists so Josh can review what was built, what judgment calls were made, and what to test — without reading the code.

## What was built

- A **Week View** toggle at the top of the Brief tab (next to the existing daily view — nothing about the daily Brief changed).
- **A vertical, day-by-day board** (current layout, after two rounds of phone feedback — see the two "Follow-up" sections below for the full story): one full-width section per day, Monday through Sunday, each with a Calls row, an Unscheduled row, and one row per hour (7am–4pm), using the same full-size `.card` look as the rest of this app so descriptions are fully readable.
- **Drag and drop**, fully manual — no auto-scheduling or auto-reshuffling anywhere on this page. Reuses the same touch-and-mouse Pointer Events approach already used elsewhere in this app (Suggested Plan's drag-to-reorder) — same rAF throttling, same near-edge auto-scroll — extended from "nearest spot in a list" to "whichever row is under your finger/pointer." No new library.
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

## Follow-up round 1: phone feedback (dragging felt laggy; needed to reach other days)

After the first round, Josh tried it on his phone and reported two things: dragging and placing felt a touch laggy, and he needed to be able to drag an item to a different day of the week, which the original single-day phone layout made impossible (the other six days simply weren't rendered to drop onto).

**The lag fix.** The drag code was updating the floating card's position and re-checking which cell it was over on *every single* `pointermove` event. A touchscreen can fire those far more often than the screen's own refresh rate, so this was doing real layout work more often than the screen could even display it. Fixed by switching to the exact same `requestAnimationFrame`-throttled pattern the app's *existing* drag-to-reorder (Suggested Plan) already uses — `pointermove` now just records the latest finger position cheaply, and a frame-by-frame loop does the actual positioning/hit-testing once per displayed frame, no more and no less.

**The cross-day fix.** Replaced the single-day phone layout with the *same* full 7-day grid used on desktop — on a narrow screen it's simply wider than the viewport and scrolls sideways like any other wide table, rather than switching to a different layout altogether. The page auto-scrolls to bring today's column into view on load, and the grid also **auto-scrolls sideways while you're mid-drag** if you hold near the left/right edge of the screen, the same way the existing vertical drag-to-reorder already auto-scrolls near the top/bottom of the screen — so a day several columns away (not just the one next to today) is reachable in one drag, not just after a separate scroll-then-drag.

This removed the single-day view, its own Prev/Next-day buttons, and the custom swipe gesture entirely (all replaced by plain native horizontal scrolling) — a net simplification, not a parallel mode to maintain.

## Follow-up round 2: vertical layout (couldn't read task descriptions)

Josh liked the functionality but said he couldn't see task descriptions nicely in the side-scrolling grid, and asked for a vertical layout "like my home and work log" instead.

**What changed.** Replaced the 7-column side-scrolling grid with a vertical, day-by-day board: one full-width section per day (Monday first), each holding a Calls row, an Unscheduled row, then one row per hour, stacked top to bottom — all in normal page scrolling, no horizontal scroll at all anymore, on phone or desktop alike. Items render as full-size cards using the exact same `.card`/`.item-name`/`.item-meta` look the rest of this app already uses (Suggested Plan, Deficiencies, etc.), so descriptions are completely readable instead of squeezed into a ~110px-wide column. The drag handle card shell is the same `.plan-schedule-item`/`.drag-handle` markup the existing Suggested Plan reorder uses, so this added almost no new CSS for the cards themselves.

Dragging across days now means dragging *down* the page (not sideways) — holding near the top/bottom edge of the screen while dragging auto-scrolls the page, reusing the app's existing vertical drag-to-reorder auto-scroll exactly as-is, rather than the horizontal version built for the grid layout. The page opens scrolled to today's section; a "This Week" button jumps back to it from anywhere in the week.

**A real bug this caught before it reached Josh's phone:** while testing a drag across several days on a narrow viewport, the auto-scroll-while-dragging could land the drop point directly on top of the app's own fixed bottom tab bar (Brief/Units/Checklist/etc.) — which, since it's always rendered on top, silently swallowed the drop instead of landing on the row underneath it. Fixed by reading the tab bar's actual height (it varies by device, since it includes the phone's safe-area inset) and keeping the drag's hit-testing just above it, even while the floating card itself still visually follows the real finger position all the way down. Caught in headless testing on a phone-sized viewport, not something Josh ran into live.

**Judgment call:** kept all 7 days in one continuous vertical scroll rather than a paged one-day-at-a-time view — closer to how a typical day-grouped task board reads, and it meant the existing vertical auto-scroll pattern could be reused directly instead of building a new paging mechanism. If a full week of placed items makes the scroll too long to be useful, says so and it can be made collapsible per day.

## What still needs Josh's eyes

- Confirm the vertical layout reads the way "like my home and work log" meant — if not, say what's different about it.
- Confirm dragging feels smooth and that cross-day drags (scrolling down while held near the bottom edge) reach every day cleanly, including the very bottom of a long week.
- The "first drag doesn't count as a push" rule (#8 above) — if that's not how you want Patterns to read, it's a one-line change.
- Patterns is genuinely basic right now (a plain list/table, per the spec's own "can be basic"). More useful once there's a few weeks of real data in it.
- Nothing here has been marked done — same as every other feature this session, you test it, then say so.

## Not built (out of scope, not asked for)

- Moving a call, or the whole Calls bucket, to a different day.
- Collapsing/hiding a day's section to shorten the overall scroll.
- Weekend sections aren't visually distinguished from weekdays — purely cosmetic, easy to adjust later if it's wanted.
