# Family setup and Regular Rotation

[#29 — Create and edit a Calendar](https://github.com/robinsonaaron/parenting-calendar/issues/29) tracks the first browser release. The [editor design record](../../docs/calendar-editor-design.md) explains the workflow and links to later work.

## Problem Statement

I know our parenting arrangement in ordinary terms, such as alternating weekends with a Wednesday overnight. I need to enter it from scratch, see who has the Children on a particular date and check the first weekend before relying on the Calendar. A two-week pattern can contain a weekly visit. If I move its return to Thursday morning and only alternate Wednesdays change, the Calendar looks plausible but describes the wrong agreement.

## Solution

Open a blank private Calendar in a desktop web editor. A short family dialog leads directly to **Schedule → Regular Rotation**. Choose an illustrated pattern or build one on actual dates. Inspect split days in Month view and adjust precise times in Week view. Before applying an edit, see what repeats, the next occurrence and which dates are affected. The first release supports a local, unregistered trial through a verified Regular Schedule with live Parenting Time totals.

## User Stories

1. As a parent, I want to try the editor without registering, so that I can evaluate it privately.
2. As a parent, I want to start with unassigned dates, so that a sample arrangement cannot be mistaken for ours.
3. As a parent, I want suggested Calendar details I can change, so that the dates and times reflect our location.
4. As a parent, I want optional names and clear Parent A and Parent B labels, so that I can practice without entering identifying details.
5. As a parent, I want to include multiple Children sharing the schedule, so that one Exchange applies to all of them.
6. As a parent, I want to revisit Calendar settings without rebuilding the Rotation, so that I can correct family details.
7. As a parent, I want distinct, readable colors and optional initials, so that I can recognize each Parent on a split day.
8. As a parent, I want to go directly from setup to the editor, so that I learn one workspace.
9. As a parent, I want illustrated presets with plain descriptions, so that I can recognize my arrangement without knowing its conventional name.
10. As a parent, I want to choose the starting or weekend Parent, so that the first week matches our agreement.
11. As a parent, I want to choose Calendar coverage separately from the pattern start, so that I can include an earlier partial week.
12. As a parent, I want to set the usual Exchange time once and adjust specific Exchanges, so that I can handle different pickups and returns.
13. As a parent, I want to choose the weekday and hours of a weekly visit, so that I can include a dinner or overnight.
14. As a parent, I want a small preview aligned with the main Calendar, so that I can compare the same weekdays at a glance.
15. As a parent, I want to build a custom cycle in days or weeks, so that I can model a schedule outside the presets.
16. As a parent, I want to start a custom pattern with one Parent covering all dates, so that I can assign the other Parent’s time incrementally.
17. As a parent, I want longer cycles to retain my existing pattern, so that I can vary one copy independently.
18. As a parent, I want a warning before losing customizations, so that I can cancel a replacement or a shorter cycle.
19. As a parent, I want to see every Exchange on a day, so that I can check a pickup and return without opening a panel.
20. As a parent, I want to switch from a selected date to its Week view, so that I can adjust close-together Exchanges.
21. As a parent, I want to navigate by period, year or date, so that I can verify future repeats.
22. As a parent, I want to inspect a date and its reasons, so that I can understand which rule assigned each interval.
23. As a parent, I want to hide the sidebar, so that I can give the Calendar more room.
24. As a parent, I want to move an Exchange across midnight, so that I can turn an evening visit into an overnight.
25. As a parent, I want exact time entry without dragging, so that I can enter an agreement down to the minute.
26. As a parent, I want to assign a stretch across rows or months, so that I can enter a continuous weekend in one action.
27. As a parent, I want the confirmation to show the actual recurrence and next date, so that I know which future and earlier dates will change.
28. As a parent, I want a weekly return to move every week while alternating weekends stay aligned, so that one edit preserves both rules.
29. As a parent, I want to add, edit and remove named recurring visits, so that a separate repeat can coexist with my base pattern.
30. As a parent, I want overlapping time for the same Parent counted once, so that the Calendar shows only real Exchanges.
31. As a parent, I want conflicts to identify the dates and competing visits, so that I can resolve them before applying changes.
32. As a parent, I want to cancel, undo and redo edits, so that I can explore arrangements safely.
33. As a parent, I want actual Parenting Time shares and optional Overnight counts for the displayed period, so that I can check the result independently of preset illustrations.
34. As a parent, I want clear feedback about what is saved, so that I know when leaving the trial will discard my work.

## Implementation Decisions

### Delivery and draft boundaries

- Deliver a browser editor backed by the existing scheduling library. The trial runs on-device without an account. Keep one private draft in memory, clearly identify it as unsaved and warn before discarding populated work. No Family details leave the device. Confirm Start over. Refreshing or leaving after confirmation ends the trial.
- Keep the draft separate from a complete Calendar. A blank draft has no Rotation, assignments or totals. A one-Parent baseline is an intentional assignment. Support it in the draft projection without inventing Exchanges or weakening existing validation of custom Rotations. The editor must be able to preview and modify both states.
- Keep stable Family, Parent, Child and Calendar identities independent of display names. The Calendar references two distinct Parent roles and at least one Child. All included Children follow the same schedule. Do not multiply totals by the number of Children.
- Keep incomplete inputs and drag previews separate from applied edits. Validate before applying. A failed edit shows a specific, recoverable error and retains the last valid schedule. Cancel or Escape discards pending changes. Undo and Redo restore whole applied edits, including changes to the rule, preview and totals. A new applied edit clears redo history.

### Family setup and navigation

- Open a family dialog over an empty Month view. Suggest “Family calendar”, today’s date and the device IANA Timezone. Accept an editable nonempty Calendar name, a valid local date and Timezone, optional Parent names and one or more optionally named Children. Provide add and remove controls. Use Parent A and Parent B for missing names. Request no invitations, addresses or birth dates.
- Continue to Regular Rotation in the same workspace. Calendar settings reopens family details. Cancel preserves the draft. A name or color change preserves assignments. Keep Schedule selected. Seasonal Rotations, Holidays and One-Time Changes remain unavailable in this slice. Omit a Family tab, setup checklist and separate review gate.
- Offer Mint, Sky, Iris, Coral, Gold and Lime as the initial palette. Default to Mint and Iris. Choosing the other Parent’s color swaps the pair. Check text on both fills and across dividers. Initials and Overnight counts start off. Names and times must remain available without relying on color alone.

### Build a Rotation

- Show illustrated choices directly in the sidebar. For this first slice include alternating weeks, alternating weekends, alternating weekends with one weeknight, 2–2–3, 2–2–5–5, 5–2–2–5 and a custom Rotation. Use the library’s existing named patterns. For both alternating weekend presets, start with the first eligible weekend on or after the anchor and repeat it every other week. The additional prototype presets remain candidates for a later release. Do not imply an illustration is a calculated split.
- Choosing a preset fills the Calendar immediately. Identify the starting Parent or weekend Parent by name and color. Let the owner change it, the pattern start and the shared Exchange time. Use 5 pm initially. Weekend defaults are Friday 5 pm to Sunday 6 pm. The optional weekly visit defaults to Wednesday 4–8 pm with the weekend Parent. Allow independent weekday and time changes, including a next-day return.
- Calendar start is the first covered date. Default the Rotation anchor to that date until the owner sets it independently. A coincident start assigns the starting Parent from local midnight until the first actual Exchange. For earlier coverage, project the cycle backward and honor the ordinary Exchange time on the anchor date. If the resolver only generates forward cycles, derive an equivalent earlier cycle origin for calculation while retaining the selected anchor in the editor. For later coverage, retain the phase already in progress. Render no assignments before coverage. Never require cycle day numbers or a known-date matching screen.
- Put the read-only, Sunday–Saturday preview directly under the pattern name. Leave leading and trailing cells outside the cycle empty. Show actual dates and cycle length. Allow longer patterns to be inspected in full. Keep all direct manipulation on the large Calendar.
- Default custom Rotations to two weeks. Accept a positive whole number of days or weeks and a starting Parent. Repeat by local dates, including cycles that shift weekdays. Expanding copies the existing days, truncating only the final partial copy. Edits to copies are independent. Preserve separately recurring visits and their frequencies. Explain and confirm any loss on shortening or replacing customized work. Retain the preset name with a Customized indicator. Omit Restore pattern and Assign repeating time.

### Inspect and edit

- Month columns run Sunday through Saturday. Flat fills run left to right from midnight to midnight, proportional to local clock time. Show precise Exchange times, including multiple boundaries in a day. Week view uses seven vertical time tracks. Keep date labels and controls usable when the sidebar is visible or hidden.
- Place period and year arrows to the left of the date heading. Support direct date entry, Go to start and navigation beyond the prototype years. Clamp leap day on a year jump. Opening or navigating leaves no date selected. Switching views uses the selected date, otherwise the current focus date.
- Clicking a date temporarily replaces the sidebar controls with ordered assignments, times and reasons. Close restores the controls and clears selection. Selecting a day alone creates no entry. Provide keyboard access to dates, dividers and forms.
- Show handles on hover, focus and drag. Moving one updates both adjacent fills and the displayed time live, snaps to 15 minutes and can cross into an adjacent day. Prevent crossing neighboring Exchanges or editing before coverage. Clicking a handle permits exact minute entry. Preserve the original boundary when grabbing off-center.
- Drag across dates, including row and month boundaries, or drag vertically within a week to propose an interval in the repeating pattern. Selecting a date then **Edit repeating pattern** opens equivalent controls. Accept a Parent and precise local start and end dates and times. Require positive duration no longer than the cycle. Allow wraparound and multiple Exchanges per day. Confirm the selected interval and next repeat before applying.
- Identify which rule generated a divider before editing it. A built-in weekly visit repeats weekly even inside an alternating-weekend Rotation. An independent visit retains its own interval and anchor. A base-pattern edit repeats at the cycle length. Update the originating rule and its sidebar fields. Do not turn a move into a dated exception.
- Preview, confirmation and application use the same proposed edit. Show the affected Parent or transfer, current Exchange, new weekday and time, frequency in plain language, next actual repeat and effective scope. For visits show both endpoints. Recalculate as fields change. Invalid or unchanged proposals cannot be applied. A complete edit updates all matching occurrences throughout this unpublished draft, including earlier covered dates.

### Schedule resolution and totals

- Retain the base Rotation, explicit pattern edits and independent recurring visits as editable rules with stable identities. Store each visit’s label, Parent, start and return weekday and local time, positive whole-week frequency and reference week. The reference week establishes phase in both directions within coverage. Frequency changes are explicit. Flattening the visible dates alone would lose the source of each Exchange.
- Merge overlapping or adjacent time for the same Parent. If two independent visits assign opposing Parents at the same time, block the proposed change and show the affected date or range and conflicting visit. Offer edit or remove. Check across their repeating schedules, including future intersections outside the displayed month. Touching endpoints do not conflict.
- For this slice, follow the combined prototype’s precedence for intentional pattern edits over independent visits and visits over the base Rotation. Explain the winning assignment in day details and show affected occurrences before applying an overlap. Removing an edit reveals the rule underneath. Preserve the Rotation’s alignment throughout.
- Reuse the library’s resolution and summary behavior. Separate browser-safe schedule calculation from Node-only file access and export generation. Share one calculation path for the editor and existing public API. Add a browser-facing draft projection only where existing contracts cannot express partial drafts, independent visit sources or pre-anchor coverage. Return ordered intervals, source information for editing and totals. Keep existing Family inputs, historical revisions and exports compatible. No second calendar engine or prototype code in production.
- Resolve in the Calendar Timezone. At an Exchange instant the receiving Parent has the Children. Use the next valid local time in a DST gap and the first occurrence during a fold. Use real elapsed minutes for percentages and the Parent at the following midnight for each Overnight. Count each instant once. Clip totals to covered dates in the displayed month or week, excluding adjacent-month padding in Month view. Hide totals when there is no coverage.

## Testing Decisions

Test observable behavior at two boundaries. Use fictional Families, explicit dates and fixed Timezones. Avoid assertions about component internals, storage shape, CSS classes or generated identifiers.

1. **Real browser.** Exercise the editor through visible controls, pointer drags and keyboard input. Check the visible preview, confirmation, applied result and cancellation. Use an automated browser runner with a reproducible local command and include it in continuous integration. Confirm that the trial makes no requests containing Family data.
2. **Public calendar API.** Extend the existing Vitest examples built around fictional Family fixtures, resolved intervals, summaries, custom Rotations, preset Exchanges, DST and revisions. Use `resolveCalendar` as the reference for representable schedules. Where a draft requires an extended public calculation boundary, assert the same externally visible interval and summary contract there. Keep existing caller and export regression tests passing. Cross-check representative browser results against the resolver.

### Acceptance examples

| Scenario | Observable result |
| --- | --- |
| Start from scratch, omit personal names and add a second Child | The same editor opens with role labels, no assignments and no totals. Changing names preserves both Children and the schedule. Canceling settings changes nothing. |
| Begin a two-week pattern on Friday, January 1, 2027 | The preview has five leading blanks, 14 assigned dates through Thursday the 14th and two trailing blanks. A Sunday start takes two rows. |
| Alternating weeks, Alex first, anchor January 4, 2027, Monday 5 pm | Coverage from January 4 gives Alex midnight through January 11 at 5 pm. Coverage from January 1 gives Jordan time until January 4 at 5 pm, then Alex. No midnight handoff is inserted. |
| Split a day with 9 am pickup and 5 pm return | Both views show A → B → A with two independently operable dividers. Selecting the date shows all three intervals. Switching views preserves the week and clears selection. |
| Move the January 6 Wednesday 8 pm return to Thursday 7 am in Weekends + weeknight | Confirm every Wednesday 4 pm through Thursday 7 am, next January 13–14. January 7, 14, 21 and 28 all show 7 am returns. Cancel leaves 8 pm intact. Undo and Redo restore both positions. |
| Move Friday, January 15 pickup from 5 pm to 7 pm on alternating weekends | Show every other week with January 29 next. January 22 gains no pickup. Weekly visits stay unchanged. Repeat using exact minute entry and verify the result in both views. |
| Assign January 29 at 5 pm through February 1 at 8 am in a two-week custom cycle | The preview crosses a month and shows February 12–15 next. Form and drag produce the same result. Expand to four weeks, change only one copy, cancel a destructive shortening and verify the edit survives. |
| Combine a nine-day pattern with a visit every three weeks | Moving each divider preserves its own nine-day or 21-day repeat. A same-Parent overlap produces no extra Exchange. Opposing visits that first overlap later are flagged before application. |
| Navigate, customize and recover | Year navigation clamps February 29. Swapping colors keeps distinct fills. A replacement warning names losses. Cancel preserves the pattern and Undo restores a confirmed replacement. |
| Compare totals in America/Chicago on March 14 and November 7, 2027 | Full local days contain 23 and 25 elapsed hours respectively. Percentages total 100 before rounding. One Overnight is credited per covered date. Test an Exchange exactly at midnight and both ambiguous and nonexistent local times. |

## Out of Scope

- Accounts, hosted persistence, reopening saved drafts, Family file import or write-back, duplication, switching Calendars and native apps.
- Publishing, sharing, subscriptions, export UI, history correction and editing already published schedules. Omit simulation controls from production. Preserve the existing revision API.
- Seasonal Rotations, Holidays, school-relative Exchanges, One-Time Changes, actual-time logs, layer comparisons and separate schedules per Child within one Calendar.
- Additional preset shortcuts and monthly weekend counting rules. Do not ship prototype layout switching or a general-purpose color picker.

## Further Notes

- The [original design record](https://github.com/robinsonaaron/parenting-calendar/blob/3288a8d2a58a6274461e612459e22c622e81822c/docs/calendar-editor-design.md) and combined walkthrough at local commit `06283d7` establish the baseline. The specification is self-contained for contributors without that branch. The prototype is evidence of behavior and uses simulated scheduling.
- First-slice choices for previously open questions are the existing library presets plus custom, visible period totals and the prototype’s manual-edit precedence. Revisit monthly weekend counting, additional presets and layer comparisons separately.
- [First publication](../../docs/adr/0003-separate-saving-from-publishing.md) will be the boundary for effective-dated revisions in [#48](https://github.com/robinsonaaron/parenting-calendar/issues/48). Future work must preserve earlier assignments, scheduled revisions and the published version until explicit republication. The [Rotation continues through overrides](https://github.com/robinsonaaron/parenting-calendar/blob/main/docs/adr/0001-rotation-advances-under-overrides.md).
