# 07: Seasonal Schedules

**What to build:** A parent can add **Seasonal Schedules**, such as summer or winter break, that replace the **Regular Schedule** for a date range with their own **Rotation**, starting **Parent**, and **Exchange** times. After a **Seasonal Schedule** ends, the **Regular Schedule** resumes on the **Parent** it would have assigned anyway, because its **Rotation** keeps advancing underneath (ADR 0001).

**Blocked by:** 03 (Custom Rotation and per-weekday Exchange times)

**Status:** ready-for-agent

- [ ] A **Seasonal Schedule** replaces the **Regular Schedule** from local midnight on its start date to local midnight at the end of its end date.
- [ ] When start and end **Exchange** times are supplied, the **Seasonal Schedule** begins and ends at those times instead of midnight.
- [ ] Inside the range, the **Seasonal Schedule**'s starting **Parent** has the **Children** until its first **Exchange**, and its own **Rotation** anchors to its own start date.
- [ ] After the range, **Parenting Time** matches what the **Regular Schedule** would have assigned with no **Seasonal Schedule** at all.
- [ ] Several **Seasonal Schedules** may exist; abutting ranges are allowed and overlapping ranges are rejected with an error naming both.
- [ ] Tested through the public entry point.
