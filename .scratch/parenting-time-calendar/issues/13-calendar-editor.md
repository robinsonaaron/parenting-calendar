# 13: Visual Calendar editor for agreed Parenting Time

**What to build:** A parent can open a local Family JSON file, see who has the Children at any time, and edit the agreed schedule directly on a large desktop Calendar. Keep one agreed schedule per Calendar. Prioritize schedule creation and agreed changes. Actual parenting time logs can follow separately.

**Blocked by:** None. [Issue 12 — Regular Schedule revisions](12-regular-schedule-revisions.md) is resolved and supports “this and future” edits.

**Status:** needs-info

## Prototype reference

Use layout B, **Split days**, from the [calendar editor prototype](https://github.com/robinsonaaron/parenting-calendar/blob/prototype/calendar-editor/examples/calendar-editor/README.md) on branch `prototype/calendar-editor`. The demo uses fictional data. The preferred design uses flat, muted fills across the entire day so multiple Exchanges remain visible without opening a panel.

## Acceptance criteria

### Browse the Calendar

- [ ] Open in Month view, using the available window. Fill each day with flat, muted Parent colors proportional to local clock time, from midnight on the left to the following midnight on the right. Show precise Exchange times. Avoid gradients, shadows and boxes behind labels.
- [ ] Show multiple Exchanges in a day. For example, a Friday with a 9 a.m. pickup and 5 p.m. return has three segments in order, Parent A, Parent B, Parent A. Week view uses a vertical time scale.
- [ ] Place navigation to the left of the month and year. Single arrows move one month or week. Double arrows move one year, preserving the month and clamping February 29 to February 28 when necessary. Support browsing years ahead beyond the prototype’s fixed date range.
- [ ] Opening or navigating the Calendar leaves days unselected and the details panel closed. Selecting a day opens a collapsible panel showing assignment times, reasons and what an override replaced. Closing it clears selection.
- [ ] Show Holiday names on affected days. Keep Regular Schedule labels off the grid. A gear opens settings for Parent colors, initials and Overnight counts. Initials and counts default to off.

### Edit the agreed schedule

- [ ] Allow direct editing without switching modes. Show the Exchange handle on hover or keyboard focus and while dragging. Move the boundary, both adjacent colors and the displayed time live during a drag. Snap to 15 minutes and allow exact minute entry. Cancel restores the prior time.
- [ ] Default to changing only this Exchange. For recurring Exchanges, offer this and future matches or all matches. Summarize the scope concisely without listing every date. Preserve Rotation alignment and history for future changes per issue 12.
- [ ] Drag across part of a day or multiple days to create a One-Time Change. Allow precise start and end times and assignment to either Parent without a right-click.
- [ ] Display an optional description such as “Agreed swap” on each affected day and in hover text. Leave undescribed changes unlabeled on the grid. Never substitute “One-Time Change” as a calendar label.
- [ ] From any affected day, edit the entire change or delete it after showing the Parent and full date and time range. Deletion restores the underlying schedule, including Holidays. Support cancel, undo and redo.

### Resolve conflicts and save

- [ ] Require manual resolution of overlapping Holidays by default. For Easter during Spring Break, show the disputed period as undecided until the parent chooses. Keep unaffected dates usable.
- [ ] Remove the conflict alert once resolved. Clicking the Holiday itself reopens the decision even when the other Holiday won. Allow changing the decision or returning it to undecided.
- [ ] Save valid, applied changes immediately to the opened Family JSON file. Preserve unrelated Calendars, provide recoverable backups, and verify edits survive reopening. Drag previews and canceled edits must leave the file untouched.
- [ ] Verify live dragging, editing and navigation in a real browser. Previous prototype checks used simulated pointer events.

## Open questions for the next session

- How should parents create a Calendar from scratch and configure the initial Rotation and Holidays?
- How should unresolved decisions and missing school break dates be stored and presented across years? Proposed behavior is to allow browsing and block only exports affected by unresolved conflicts.
- How should a single Holiday decision be stored so it survives reopening without changing other years? How should future edits interact with revisions already scheduled?

## Deferred

Actual parenting time logs and comparisons, school calendar integration, shared accounts and synchronization. The prototype’s layout switcher and in-memory edits are for evaluation only.
