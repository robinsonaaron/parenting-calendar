# 08: Custom Holidays

**What to build:** A parent can add custom **Holidays**, such as "Spring Break" or "Christmas 1", as annual named rules. Each **Holiday** is dated either by a fixed month and day or by a date supplied for each year. Its window is set relative to the holiday date, and it goes to the same **Parent** every year or alternates by odd and even year. **Holidays** override the **Regular Schedule** and any **Seasonal Schedule**, then hand back to them when the window ends.

**Blocked by:** 07 (Seasonal Schedules)

**Status:** ready-for-agent

- [ ] A **Holiday** dated by fixed month and day repeats every year that intersects the **Export Range**.
- [ ] A **Holiday** dated per year uses the supplied date for each year; a missing date for a year in the **Export Range** is rejected with an error naming the **Holiday** and year.
- [ ] The window is resolved from start and end offsets (days before or after the holiday date) and times; a same-day window such as 15:10 to 20:00 works.
- [ ] Assignment can be the same **Parent** every year, or alternating by odd and even year, where the year is the holiday date's calendar year.
- [ ] A **Holiday** whose window crosses New Year uses the holiday date's year for odd and even.
- [ ] **Holidays** override the **Regular Schedule** and any **Seasonal Schedule** inside their window; afterward **Parenting Time** returns to the layer below without drift.
- [ ] Abutting **Holidays** are allowed; overlapping resolved **Holiday** windows are rejected with an error naming both.
- [ ] Tested through the public entry point.
