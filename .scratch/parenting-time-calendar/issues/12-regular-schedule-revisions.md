# 12: Full Regular Schedule revisions with separate effective dates and Rotation anchors

**What to build:** A parent can change an agreed recurring Exchange from a chosen date forward without rewriting earlier Parenting Time or switching whose weekend it is. Store a complete Regular Schedule for each revision so a Calendar can be resolved without replaying a series of amendments.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Acceptance criteria

- [ ] Each entry in `regularSchedules` contains its own `effectiveDate`, `rotationAnchor`, `startingParent`, `rotation`, and `exchangeTimes`. Family JSON round-trips all revisions. Duplicating a Calendar makes independent copies.
- [ ] Existing Calendars with one `regularSchedule` resolve unchanged. Its `startDate` supplies both dates for the initial revision, preserving existing weekday alignment.
- [ ] Each revision applies from local midnight on its effective date until the next revision takes effect. The last continues indefinitely. Reject duplicate effective dates, invalid dates, incomplete revisions, and Export Ranges starting before the first revision with errors identifying the Calendar and problem.
- [ ] A “this and future” edit copies the applicable revision, changes the requested Exchange and effective date, and preserves the Rotation anchor by default. Earlier revisions remain unchanged. An intentional Rotation restart can specify a new anchor.
- [ ] Calculate the Rotation from its anchor, including Exchanges before the revision takes effect. A time-only edit during an ongoing weekend does not cause a midnight handoff or reset the cycle to the starting Parent.
- [ ] Seasonal Schedules, Holidays, and One-Time Changes retain their precedence across revisions. When an override ends, resume the applicable revision where its Rotation would be without the override, consistent with [ADR 0001](../../../docs/adr/0001-rotation-advances-under-overrides.md).
- [ ] Test through the public API with Export Ranges before, across, and after a revision. Verify intervals, Overnights, elapsed time, and calendar exports agree without gaps, duplicate time, or artificial Exchanges.

## Example

Parent B has alternating weekends from Friday evening through Sunday afternoon, anchored on Friday, January 1, 2027, plus a Wednesday evening each week. A revision effective February 10, 2027 moves Wednesday pickup from 5 p.m. to 6 p.m.

- February 3 pickup remains at 5 p.m. February 10 and February 17 pickups are at 6 p.m.
- Parent B keeps the weekends starting January 29 and February 12. Parent A keeps February 5.

## Scope

Cover the schedule model, Family JSON, and resolution behavior. Calendar editor controls and actual parenting time logs are separate work.
