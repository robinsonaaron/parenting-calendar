# 01: Tracer bullet: alternating weeks to `.ics` and elapsed-time summary

**What to build:** The thinnest complete path through the library. A parent describes a **Family** in memory with two **Parents**, one or more **Children**, and one **Calendar** whose **Regular Schedule** uses an alternating-weeks **Rotation** with a single **Exchange** time. Calling the library's one public entry point with that **Family**, the **Calendar**, and an **Export Range** returns the resolved **Parenting Time** intervals, each **Parent**'s elapsed time and elapsed-time percentage, and the `.ics` text for the range. This ticket also sets up the Node.js/TypeScript project and its test runner.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] A Node.js/TypeScript project exists with a test runner, and tests run from one command.
- [x] The public entry point accepts a **Family**, a **Calendar** in that **Family**, and an **Export Range** (inclusive local start and end dates).
- [x] An alternating-weeks **Regular Schedule** resolves to back-to-back intervals that alternate **Parent A** and **Parent B** every seven days at the **Exchange** time.
- [x] The starting **Parent** has the **Children** from the start of the **Regular Schedule** start date until the first **Exchange**.
- [x] At every **Exchange** instant the receiving **Parent** has the **Children**; intervals never overlap and leave no gaps.
- [x] The summary reports each **Parent**'s elapsed time and elapsed-time percentage, once for the whole **Calendar**.
- [x] The `.ics` output contains one event per continuous stretch with one **Parent**, bounded by **Exchanges**, for both **Parents**.
- [x] Each event is titled with the **Parent**'s **Name**, or **Parent A** / **Parent B** when there is no **Name**.
- [x] Each event description lists the **Children**'s **Names** when present.
- [x] Events carry the **Calendar**'s IANA **Timezone**; the `.ics` is generated with `ical-generator`.
- [x] All behavior is tested through the public entry point only.

## Comments

- Implemented on `cursor/parenting-time-calendar-fc8a`. Entry point: `resolveCalendar(family, calendarId, { startDate, endDate })` returns `{ intervals, summary, ics }`; tests run with `npm test`. Intervals include their start and exclude their end, so the receiving **Parent** has the **Children** at each **Exchange** instant. The first alternating-weeks **Exchange** is seven days after the **Regular Schedule** start date, so the starting **Parent** has the first week.
