# 10: One-Time Changes

**What to build:** A parent can record agreed **One-Time Changes**: an interval with a start, an end, and the **Parent** who has the **Children**. A **One-Time Change** overrides every other layer for its interval, can delay a single **Exchange**, and never changes the underlying **Rotation**. A trade is recorded as two **One-Time Changes**; equal makeup time is not required.

**Blocked by:** 08 (Custom Holidays)

**Status:** ready-for-agent

- [ ] A **One-Time Change** overrides the **Regular Schedule**, any **Seasonal Schedule**, and any **Holiday** inside its interval.
- [ ] Delaying an **Exchange** (for example, a Friday 18:00 handoff moved to 20:00) keeps the current **Parent** until the new time, then the usual **Parent** resumes.
- [ ] After a **One-Time Change** ends, **Parenting Time** returns to whichever lower layer applies, and the **Regular Schedule** shows no drift.
- [ ] Abutting **One-Time Changes** are allowed; overlapping ones are rejected with an error naming both.
- [ ] Full priority order is verified in one scenario: **Regular Schedule**, then **Seasonal Schedule**, then **Holiday**, then **One-Time Change**.
- [ ] Tested through the public entry point.
