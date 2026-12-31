Status: ready-for-agent

# Parenting-time calendar generator

## Problem Statement

Co-parents live by a written parenting arrangement, often a court order: a repeating regular schedule, a different schedule for summer, a list of holidays that alternate by year, and the occasional agreed one-off change. Turning that into "who has the kids on this date, at this time" is error-prone. People hand-enter events into calendar apps, holidays drift out of sync with the regular rotation, DST shifts exchange times, and nobody can say with confidence what percentage of time each parent actually has.

Existing apps (Custody X Change, OurFamilyWizard, AppClose) solve this, but they are closed products. There is no library that takes a precise description of a parenting arrangement and produces a correct calendar file and parenting-time totals, and that a future web app could build on.

## Solution

A Node.js/TypeScript library, with no UI yet, that reads a **Family** (its **Parents**, **Children**, and **Calendars**) and resolves one **Calendar** over an **Export Range** into exact **Parenting Time** intervals.

From those intervals it produces:

- an RFC 5545 `.ics` file that can be imported into any calendar app, and
- a JSON summary of each **Parent**'s elapsed time, **Overnights**, and percentages, plus the resolved intervals.

The **Calendar** describes the arrangement the way a parenting plan does: a **Regular Schedule** built from a **Rotation**, optional **Seasonal Schedules**, annual **Holidays**, and **One-Time Changes**, layered in that priority order. The **Calendar**, not the `.ics` file, is the source of truth, so a later web UI can edit the same model and reuse the same resolution.

## User Stories

### Family and Calendars

1. As a parent, I want to describe my **Family** once (its **Parents** and **Children**), so that every **Calendar** refers to the same people.
2. As a parent, I want to give each **Parent** an optional **Name**, so that exports show real names instead of roles.
3. As a parent, I want exports to fall back to **Parent A** and **Parent B** when a **Parent** has no **Name**, so that a **Calendar** works before names are filled in.
4. As a parent, I want to give each **Child** an optional **Name** and birth date, so that birthdays can be scheduled and exports can mention the **Children**.
5. As a parent, I want a **Family** to hold more than two **Parents**, so that I can model **Children** I have with different co-parents.
6. As a parent, I want more than one **Calendar** in a **Family**, so that I can keep the current arrangement and a proposed one side by side.
7. As a parent, I want every **Calendar** to have a required **Name**, such as "Current order" or "Proposed 2027", so that I can tell **Calendars** apart.
8. As a parent, I want to duplicate a **Calendar**, so that I can start a draft from the current arrangement.
9. As a parent, I want a duplicated **Calendar** to be fully independent of the original, so that editing the draft never changes the current arrangement.
10. As a parent, I want each **Calendar** to name which **Family** **Parent** is **Parent A** and which is **Parent B**, so that roles are explicit and carry no assumption about gender or custody.
11. As a parent, I want each **Calendar** to cover one or more **Children** who always move together, so that siblings on the same arrangement share one **Calendar**.
12. As a parent, I want a **Child** on a different arrangement to be covered by a separate **Calendar**, so that an older child's schedule doesn't distort the siblings' schedule.
13. As a parent, I want several **Calendars** to be allowed to cover the same **Children**, so that drafts don't need to be deleted to exist.
14. As a parent, I want the **Family** to be stored as a single JSON file, so that I can keep it in version control or edit it by hand.

### Regular Schedule and Rotations

15. As a parent, I want to set the **Regular Schedule**'s **Rotation**, start date, starting **Parent**, and **Exchange** times, so that the baseline matches my parenting plan.
16. As a parent, I want the start date to be allowed in the past, so that I can anchor the **Rotation** to when the order took effect.
17. As a parent, I want the starting **Parent** to have the **Children** from the start of the start date until the first **Exchange**, so that the anchor is unambiguous.
18. As a parent, I want a 2-2-3 preset, so that I don't have to describe a common pattern by hand.
19. As a parent, I want 2-2-5-5 and 5-2-2-5 presets, so that both common starting points of that pattern are available.
20. As a parent, I want an alternating-weeks preset, so that a week-on/week-off arrangement is one setting.
21. As a parent, I want an alternating-weekends preset that defaults to Friday through Sunday, so that the most common arrangement needs no customization.
22. As a parent, I want to customize the weekend's start weekday and time and end weekday and time, so that an arrangement like Friday after school through Tuesday at the start of school is expressible.
23. As a parent, I want the alternating-weekends **Rotation** to name the weekend **Parent**, with the other **Parent** having the **Children** at all other times, so that the whole calendar is covered.
24. As a parent, I want an alternating-weekends-with-one-weeknight preset whose weeknight weekday, start time, and end time can be scheduled (defaulting to Wednesday), so that midweek time matches my plan.
25. As a parent, I want each named **Rotation** to let me choose which weekday the cycle starts on and which **Parent** starts, so that presets fit my actual dates.
26. As a parent, I want to define a custom **Rotation** as a cycle length in days plus the **Exchanges** in that cycle (day offset, time, receiving **Parent**), so that unusual arrangements are still possible.
27. As a parent, I want **Exchange** times to have a default plus optional per-weekday overrides, so that school-day and weekend exchanges can happen at different times.
28. As a parent, I want "after school" and "start of school" to be entered as clock times, so that the schedule doesn't depend on a school calendar.

### Seasonal Schedules

29. As a parent, I want to add a **Seasonal Schedule** with a start date, end date, starting **Parent**, its own **Rotation**, and **Exchange** times, so that summer can follow a different pattern.
30. As a parent, I want a **Seasonal Schedule** to run from local midnight on its start date to local midnight at the end of its end date, unless I supply start and end **Exchange** times, so that boundaries are explicit.
31. As a parent, I want more than one **Seasonal Schedule**, such as summer 2027 and winter break, so that each break can have its own pattern.
32. As a parent, I want abutting **Seasonal Schedules** to be allowed and overlapping ones to be rejected, so that there is never doubt about which applies.
33. As a parent, I want the **Regular Schedule** to resume after a **Seasonal Schedule** on the **Parent** it would have assigned anyway, so that summer never shifts the school-year weekends.

### Holidays

34. As a parent, I want preset **Holidays** (Thanksgiving Day, Thanksgiving Weekend, Christmas Eve, Christmas Day, New Year's Eve, New Year's Day, Mother's Day, Father's Day, Memorial Day, Independence Day, Labor Day, Halloween, Easter, Spring Break, and each **Child**'s birthday), so that common holidays need little setup.
35. As a parent, I want preset floating **Holidays** such as Thanksgiving and Easter to compute their own dates every year, so that I don't enter them by hand.
36. As a parent, I want to create custom **Holidays** with my own **Name**, so that occasions specific to my plan, such as "Christmas 1" and "Christmas 2", are supported.
37. As a parent, I want a custom **Holiday** to be either a fixed month and day or a date supplied for each year, so that both fixed days and moving school breaks work.
38. As a parent, I want each **Holiday** window defined relative to the holiday date by start and end offsets and times (for example, 3 days before at 15:10 through 1 day after at 07:45), so that windows match my order's wording.
39. As a parent, I want a **Holiday** to be allowed to start and end on the same date, so that a birthday from 15:10 to 20:00 works.
40. As a parent, I want to assign a **Holiday** to the same **Parent** every year, so that Mother's Day and Father's Day go to the right **Parent**.
41. As a parent, I want to assign a **Holiday** by odd and even year, so that alternating holidays are automatic.
42. As a parent, I want odd and even to mean the calendar year of the holiday date, not of the window start, so that New Year's Day is unambiguous.
43. As a parent, I want each **Holiday** to repeat every year in the **Export Range** without re-entering it, so that a multi-year export is complete.
44. As a parent, I want preset **Holidays** I haven't scheduled to have no effect, so that the regular arrangement applies on those days.
45. As a parent, I want a **Child**'s birthday **Holiday** to use that **Child**'s birth date, with February 29 falling on February 28 in non-leap years, so that birthdays land correctly.
46. As a parent, I want abutting **Holidays** to be allowed and overlapping ones to be rejected, so that splitting Christmas into two halves works but conflicting entries are caught.
47. As a parent, I want **Holidays** to override the **Regular Schedule** and any **Seasonal Schedule**, so that holiday provisions win as they do in a parenting plan.
48. As a parent, I want **Parenting Time** to return to the **Seasonal Schedule** or **Regular Schedule** when a **Holiday** ends, so that the regular pattern resumes without drifting.

### One-Time Changes

49. As a parent, I want to record a **One-Time Change** with a start, an end, and the **Parent** who has the **Children**, so that agreed deviations appear on the calendar.
50. As a parent, I want a **One-Time Change** to override everything else, so that what we actually agreed always wins.
51. As a parent, I want to delay an **Exchange** with a **One-Time Change** (for example, Friday's 18:00 handoff moves to 20:00), so that small time changes don't require reassigning the weekend.
52. As a parent, I want a **One-Time Change** to not require equal makeup time, so that one-way changes are possible; a trade is two **One-Time Changes**.
53. As a parent, I want **One-Time Changes** never to alter the underlying **Rotation**, so that the regular schedule after the change is unaffected.
54. As a parent, I want abutting **One-Time Changes** to be allowed and overlapping ones to be rejected, so that the record stays unambiguous.

### Time, Timezone, and DST

55. As a parent, I want each **Calendar** to have one IANA **Timezone**, so that every time in the arrangement is interpreted consistently.
56. As a parent, I want an **Exchange** time that doesn't exist on a spring-forward day to happen at the next valid local time, so that no handoff disappears.
57. As a parent, I want an **Exchange** time that happens twice on a fall-back day to use the first occurrence, so that the handoff isn't ambiguous.
58. As a parent, I want elapsed time to be real elapsed time, so that a 23-hour or 25-hour DST day counts correctly in totals.
59. As a parent, I want the receiving **Parent** to have the **Children** at the **Exchange** instant, so that intervals never overlap or leave gaps.

### Export and Summary

60. As a parent, I want to resolve a **Calendar** over an **Export Range** with an inclusive start date and end date, so that I can export a school year or a calendar year.
61. As a parent, I want the **Export Range** to be rejected if it begins before the **Regular Schedule** start date, so that I never see time the schedule doesn't define.
62. As a parent, I want intervals that extend past either edge of the **Export Range** to be clipped, so that totals cover only the requested range.
63. As a parent, I want one `.ics` file containing events for both **Parents**, so that one import shows the whole arrangement.
64. As a parent, I want each continuous stretch with one **Parent** to be one calendar event, bounded by **Exchanges**, so that the calendar is readable.
65. As a parent, I want each event titled with the **Parent**'s **Name**, or **Parent A** / **Parent B**, so that I can see who has the **Children** at a glance.
66. As a parent, I want the **Children**'s **Names** in the event description when present, so that titles stay short.
67. As a parent, I want calendar events to carry the **Calendar**'s **Timezone**, so that calendar apps show correct local times.
68. As a parent, I want a JSON summary with each **Parent**'s elapsed time and elapsed-time percentage, so that I know the real time split.
69. As a parent, I want the summary to include each **Parent**'s **Overnight** count and **Overnight** percentage, so that I can compare against the overnight figures in my order.
70. As a parent, I want **Overnights** credited to whichever **Parent** has the **Children** at local midnight at the end of each date in the range, so that overnight counts are consistent with the intervals.
71. As a parent, I want totals reported once for the whole **Calendar**, not per **Child**, so that the summary isn't repetitive.
72. As a parent, I want the summary to include the resolved **Parenting Time** intervals, so that a future UI or another tool can display them.

### Validation

73. As a parent, I want clear errors when a **Calendar** refers to a **Parent** or **Child** that isn't in the **Family**, so that broken references are caught early.
74. As a parent, I want an error when **Parent A** and **Parent B** are the same **Parent**, so that a **Calendar** always involves two people.
75. As a parent, I want an error when a **Calendar** covers no **Children**, so that empty **Calendars** are caught.
76. As a parent, I want an error when a **Calendar** has no **Name**, so that every **Calendar** is identifiable.
77. As a parent, I want an error when a birthday **Holiday** refers to a **Child** without a birth date, so that missing data doesn't silently drop a holiday.
78. As a parent, I want an error when a per-year **Holiday** has no date for a year in the **Export Range**, so that Spring Break isn't silently skipped.
79. As a parent, I want errors that name the offending **Calendar**, **Holiday**, **Seasonal Schedule**, or **One-Time Change**, so that I can fix the input quickly.

### Future web app

80. As a future web-app developer, I want the library to work from the **Family** model rather than from `.ics` files, so that a UI can edit the model and reuse resolution unchanged.

## Implementation Decisions

- **Runtime and language:** Node.js with TypeScript. The deliverable is a library; there is no UI and no server in this version.
- **One public entry point (the test seam):** given a **Family**, a **Calendar** in that **Family**, and an **Export Range**, return the resolved **Parenting Time** intervals, the summary, and the `.ics` text. Everything else (presets, override layering, DST handling, clipping, totals) sits behind it.
- **Family operations:** the library also exposes duplicating a **Calendar** within a **Family**, and reading and writing a **Family** from and to JSON. File I/O is a thin layer around the in-memory model.
- **Persistence:** one **Family** per JSON file. No database. A later web app may persist the same model elsewhere.
- **Model shape:**
  - A **Family** holds **Parents**, **Children**, and **Calendars**. **Parents** and **Children** have stable identifiers that **Calendars** refer to.
  - A **Calendar** holds its **Name**, the **Parent** identifiers for **Parent A** and **Parent B**, the covered **Child** identifiers, a **Timezone**, one **Regular Schedule**, zero or more **Seasonal Schedules**, zero or more **Holidays**, and zero or more **One-Time Changes**.
  - Inside a **Calendar**, assignments refer to the **Parent A** / **Parent B** roles, not to **Family** **Parent** identifiers.
- **Rotation representation:** every **Rotation**, named or custom, expands to one shape: a cycle length in days plus a list of **Exchanges** (day offset within the cycle, local time, receiving role). Named presets are parameterized generators of that shape (cycle start weekday, starting **Parent**, weekend bounds, weeknight).
- **Resolution model:** **Exchanges** are the source of truth; intervals run from one **Exchange** to the next. **Overnights** are derived afterward and never assigned.
- **Override layering:** lowest to highest priority: **Regular Schedule**, **Seasonal Schedule**, **Holiday**, **One-Time Change**. A higher layer replaces **Parenting Time** only inside its own interval. When it ends, the lower layers show through.
- **Rotation anchoring:** the **Regular Schedule**'s **Rotation** is anchored to its start date and keeps advancing under every override (see ADR 0001). **Seasonal Schedules** anchor their own **Rotation** to their own start date.
- **Holiday resolution:** each **Holiday** is an annual rule. For every year that can intersect the **Export Range**, resolve the holiday date (preset computation, fixed month and day, per-year supplied date, or **Child** birth date), apply the window offsets and times, then choose the **Parent** (same every year, or by odd and even holiday-date year).
- **Overlap validation:** overlapping items of the same kind (**Seasonal Schedules**, resolved **Holiday** intervals, **One-Time Changes**) are invalid input. Items of different kinds may overlap; priority decides. Abutting items are allowed.
- **Timezone and DST:** all local dates and times are interpreted in the **Calendar**'s IANA **Timezone**, using a timezone-aware date library. Nonexistent local times move to the next valid local time; ambiguous local times use the first occurrence. Elapsed time is real elapsed time.
- **Export Range:** inclusive local dates, from local midnight at the start to local midnight after the end date. Intervals are clipped to it. It must not begin before the **Regular Schedule** start date.
- **ICS output:** generated with `ical-generator`. One file per export, containing events for both **Parents**; one event per continuous stretch with one **Parent**; title is the **Parent**'s **Name** or role; description lists **Children**'s **Names** when present; events carry the **Calendar**'s **Timezone**.
- **Summary output:** JSON with, once for the whole **Calendar**, each **Parent**'s elapsed time, elapsed-time percentage, **Overnight** count, **Overnight** percentage, and the resolved intervals. Overnights are counted for every date from the range start date through the range end date.
- **Errors:** validation fails with errors that identify the offending item by kind and **Name** or identifier. The entry point does not return partial results when input is invalid.

## Testing Decisions

- **What makes a good test:** tests exercise external behavior only. Each test builds a small **Family** fixture, calls the public entry point with a **Calendar** and an **Export Range**, and asserts on the returned intervals, summary, `.ics` events, or validation error. Tests do not reach into internal modules, so internals can be reorganized freely while behavior stays fixed.
- **The seam:** the single public entry point. **Calendar** duplication is tested through the same surface: duplicate, change the copy, resolve both, and confirm the original is unchanged.
- **Coverage through that seam:**
  - each named **Rotation** preset and its customizations, including the Friday-to-Tuesday weekend and a scheduled weeknight
  - a custom **Rotation**
  - start dates in the past and the starting **Parent** before the first **Exchange**
  - per-weekday **Exchange** times
  - **Seasonal Schedule** boundaries, abutting schedules, and resumption of the **Regular Schedule** without drift
  - **Holiday** windows (relative offsets, same-day windows, cross-year windows), odd and even assignment by holiday-date year, every-year assignment, preset date computation (Thanksgiving, Easter, Mother's Day, Father's Day, Memorial Day, Labor Day), fixed and per-year custom dates, birthdays including February 29
  - priority layering across all four layers, and return to lower layers after an override ends
  - **One-Time Changes**, including a delayed **Exchange**
  - DST spring-forward and fall-back **Exchanges**, and 23-hour and 25-hour days in elapsed totals
  - **Overnight** crediting at local midnight, and percentages
  - **Export Range** clipping and rejection of ranges before the start date
  - every validation error listed in the user stories
  - `.ics` content: one event per stretch, titles, descriptions, and **Timezone**
- **Prior art:** none yet. This is the first code in the repo.

## Out of Scope

- A web UI, server, accounts, users, or a database.
- More than one **Regular Schedule** per **Calendar**, such as a successor schedule when a **Child** gets older.
- Marking one **Calendar** as active.
- Sharing **Holidays** or other items between **Calendars** by reference. Reuse is by copying.
- **Holiday** assignment rules beyond "same **Parent** every year" and "odd and even years", such as "whoever already has the **Children**" or automatic splits.
- A full country or religious **Holiday** catalog beyond the presets listed above.
- Looking up school calendars; school-related times are entered as clock times.
- **Seasonal Schedules** that repeat every year on their own.
- Third-party time (school, daycare) excluded from parenting-time totals.
- Tracking actual versus planned **Parenting Time**, requests, approvals, or messaging between **Parents**.
- **Children** on one **Calendar** following different schedules.
- More than one **Timezone** per **Calendar**.

## Further Notes

- Vocabulary follows `GLOSSARY.md`. Avoid *visitation*, *custody time*, *swap*, *summer schedule*, and *custodial* / *non-custodial parent* in code and docs.
- ADR 0001 records why the **Rotation** keeps advancing under overrides instead of pausing. A future change that "resumes where it left off" would contradict it.
- Terminology and layering were checked against Custody X Change, OurFamilyWizard, and AppClose, and against sample court parenting-plan forms, all of which put holidays above regular and summer schedules.
