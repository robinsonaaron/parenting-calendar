# 02: Overnights and Export Range edges

**What to build:** The summary also reports **Overnights**, and the **Export Range** behaves correctly at its edges. A parent exporting part of a year sees totals only for that range, with intervals clipped at the start and end, and gets a clear error if the range begins before the schedule exists.

**Blocked by:** 01 (Tracer bullet: alternating weeks to `.ics` and elapsed-time summary)

**Status:** ready-for-agent

- [ ] For each date from the range start date through the range end date, the **Parent** who has the **Children** at local midnight at the end of that date is credited with that **Overnight**.
- [ ] The summary reports each **Parent**'s **Overnight** count and **Overnight** percentage.
- [ ] Intervals that start before the range or end after it are clipped to the range in the intervals, totals, and `.ics` events.
- [ ] An **Export Range** that begins before the **Regular Schedule** start date is rejected with an error naming the **Calendar**.
- [ ] The summary includes the resolved **Parenting Time** intervals.
- [ ] Tested through the public entry point.
