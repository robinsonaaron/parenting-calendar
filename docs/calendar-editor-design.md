# Calendar creation and editing decisions

[#29 — Create and edit a Calendar](https://github.com/robinsonaaron/parenting-calendar/issues/29) tracks Family setup and Regular Rotation. The [first-release spec](../.scratch/family-setup-and-regular-rotation/spec.md) defines what to build. [#28](https://github.com/robinsonaaron/parenting-calendar/issues/28) preserves the original editor proposal and is superseded.

The combined prototype at `06283d7` brings together **A · Unified editor** for the workflow and **B · Split days** for the calendar surface. The walkthrough covered Family setup and Regular Rotation. Other tabs remain visible but disabled in the combined study.

## Where to find the prototypes

| Study | Branch and reviewed commit | What to inspect |
| --- | --- | --- |
| **Combined baseline** | `prototype/combined-calendar` at `06283d7` (local at time of review) | Run `npm run prototype:creation` on this branch and open [the combined demo](http://127.0.0.1:4182/). See `examples/calendar-creation/README.md` for the walkthrough. |
| Original editor | [`prototype/calendar-editor` at `d583a1c`](https://github.com/robinsonaaron/parenting-calendar/blob/d583a1cbea12101e278b767c370df034e58b2cbf/examples/calendar-editor/README.md) | Select **B · Split days**. Try both dividers on January 15, 2027, switch to Week view, then inspect a selected day. |
| Creation and Regular Rotation | `prototype/calendar-creation` at `e679637` (local at time of review) | See `examples/calendar-creation/README.md` on that branch. Run `npm run prototype:creation` and open [A](http://127.0.0.1:4179/?variant=A). Start from the family dialog and try a custom two-week Rotation. |

All three studies use fictional data and reset on refresh. Keep the code on the prototype branches. A fresh GitHub clone may lack the local snapshots. In a clone containing them, use `git show 06283d7:examples/calendar-creation/README.md` to read the combined walkthrough without switching branches.

## New Calendar workflow

1. Open a private Calendar Draft with a family setup dialog over a blank Calendar. Suggest a name, today's date and the device Timezone. Start with two Parents and one Child. Names are optional. Allow more Children who share the schedule. Omit addresses and invitations. Ask for a birth date only when scheduling an automatic birthday Holiday in a later release. Return to these details through **Calendar settings**.
2. Continue directly to **Schedule → Regular Rotation** in the same editor. Leave dates unassigned and totals hidden until a Rotation is chosen. A separate Family tab, completion checklist and transition into another editor added friction.
3. Keep **Schedule**, **Holidays** and **One-Time Changes** as the top-level tabs. Schedule contains **Regular Rotation** and **Seasonal Rotations**. **Regular Rotation** is the editor label for configuring the Regular Schedule. The active section tells the owner what an edit affects. This supersedes the original editor's default of changing only the selected occurrence.
4. Allow local preview before registration. Applied edits belong to a private draft. Publishing is explicit. The original local JSON save flow was exploratory. The trial stays in memory on the device. [Hosted storage](adr/0002-hosted-calendar-storage.md) is planned for signed-in Calendar Owners.

## Calendar surface

- Open in Month view. Fill each day with flat Parent colors proportional to local clock time, midnight to midnight from left to right. Show exact Exchange times. A 9 am pickup and 5 pm return produce three visible segments. Week view uses a vertical time scale for finer adjustments.
- Offer a fixed palette in Calendar settings. Use distinct colors for each Parent. Selecting the other Parent’s color swaps the pair. The prototype offers Mint, Sky, Iris, Coral, Gold and Lime. Check that dates, Exchange times and initials remain readable on every allowed fill in Month, Week and the rotation preview, including labels that cross an Exchange divider.
- Keep previous and next controls to the left of the month or week heading. Support year jumps. Leave dates unselected on navigation. Show Holiday names, keep routine labels off the grid and offer optional initials and Overnight counts, initially off.
- Clicking a date temporarily replaces the rotation controls with its assignments, times and reasons in the same sidebar. Closing details restores the controls and clears the selection. **Hide rotation** gives the Calendar the full width.
- Reveal Exchange dividers on hover, focus and drag. Update both adjacent fills and the displayed time live. Snap dragging to 15 minutes, allow precise minute entry by clicking and support movement into an adjacent day. Cancel restores the prior state. Support Undo and Redo.
- In **Regular Rotation**, dragging across dates assigns repeating time, including across rows and months. For precise entry, select a date and choose **Edit repeating pattern**. In Week view, drag vertically to select part of a day. Let the owner refine the Parent and times, see the next occurrence and confirm the scope. A single-date exception requires entering **One-Time Changes** deliberately.

## Combined walkthrough decisions

**Keep the sidebar focused.** Put the read-only preview directly below the pattern name, above the editable fields. Match the main Calendar’s Sunday–Saturday columns. Leave cells outside the cycle blank. A 14-day cycle starting Friday, January 1, 2027 ends Thursday, January 14. It occupies three rows with five leading blanks and two trailing blanks.

Keep actions where they are used. Omit the separate **Assign repeating time** and **Restore pattern** buttons. Keep **Add recurring parenting time** for a visit with its own frequency. Simulation controls belong only in the prototype.

**Follow the Exchange’s own recurrence.** Clicking or dragging a divider edits the rule that produced that Exchange. Use the same rule for the live preview, confirmation and applied edit. Show the current time, proposed weekday and time, how often it repeats, the next actual occurrence and the effective scope. Update the summary as the owner adjusts the fields. Cancel leaves the schedule unchanged.

| Walkthrough | Expected outcome |
| --- | --- |
| In **Weekends + weeknight**, move the Wednesday, January 6 return from 8 pm to Thursday at 7 am. | Confirm **Every week · Wednesday 4 pm → Thursday 7 am**. Show January 13–14 as the next visit. Returns change on January 7, 14, 21 and 28. The alternating weekends stay in place. |
| Move the Friday, January 15 pickup to 7 pm on an alternating weekend. | Confirm **Every other week** and show January 29 as the next pickup. The weekly visit stays in place. |
| Move an Exchange in a nine-day custom pattern or a separate visit every three weeks. | The pattern Exchange repeats every nine days. The separate visit keeps its three-week frequency. |

## Regular Rotation decisions (Q46–Q62)

**Choose a starting point.** Show illustrated presets directly in the sidebar. Selecting one immediately fills the Calendar. Explain typical nights separately from calculated Parenting Time. Identify the starting Parent by name and color, or the weekend Parent for weekend rules. Start with a shared Exchange time and allow individual Exchanges to differ. Allow weekday and time changes for weekly visits. Use actual dates and the next repeat. Omit numbered cycle days and the known-date matching screen.

**Distinguish the two starts.** The Calendar start controls coverage. The pattern start anchors the cycle. For alternating weeks with Alex first, a Monday, January 4, 2027 pattern start and Monday 5 pm Exchanges, the expected results are:

| Calendar begins | First week |
| --- | --- |
| January 4 | Alex has the Children from midnight until January 11 at 5 pm. |
| January 1 | Extend the pattern backward. Jordan has the Children until January 4 at 5 pm, then Alex takes over. |

**Customize safely.** Default custom cycles to two weeks. Allow other lengths in days or weeks. Initially assign the whole cycle to the selected Parent. Support multiple Exchanges per day. When expanding a cycle, repeat the existing pattern and allow independent edits to each copy. Warn before shortening would lose differences. Keep the preset name with a **Customized** label. Explain losses and require confirmation before switching away from a customized pattern. Allow Undo.

**Add recurring periods.** A named Wednesday dinner can supplement any Rotation on its own weekly frequency. Allow editing and removal. Merge time already assigned to that Parent without redundant Exchanges or double counting. If recurring entries assign different Parents simultaneously, show affected dates and require the owner to edit or remove a conflicting entry.

**Preserve history.** Before first publication, regular edits apply throughout the draft. After first publication, choose an effective date for a new Regular Schedule revision or explicitly correct history. Preserve earlier assignments and keep the existing published version unchanged until republished. The creation prototype simulates one revision. The [Rotation continues through overrides](adr/0001-rotation-advances-under-overrides.md).

## First-release decisions and later work

The first release offers the six named Rotations and a custom Rotation. A manual pattern edit takes precedence over an independent recurring visit, which takes precedence over the base Rotation. Show live totals for the covered dates in the displayed month or week. Hide totals when no time is assigned.

Later design questions include the following.

- **Rotation choices.** If more presets are added, should the sidebar group weekly, alternating, equal Parenting Time, monthly and custom patterns? For a weekend spanning two months, which day determines the month? The combined prototype counts Fridays.
- **Comparisons.** Would comparing schedule layers help parents verify the result?
- **Seasonal Rotations.** How should the editor handle different school schedules? Keep clock times for now because school-relative Exchanges can vary by school.
- **[Holidays (#46)](https://github.com/robinsonaaron/parenting-calendar/issues/46).** How should the editor handle missing school dates and retain decisions about overlapping Holidays across years? Use the Easter example from B to test reopening a conflict.
- **[One-Time Changes (#47)](https://github.com/robinsonaaron/parenting-calendar/issues/47).** How should a parent add an optional description, edit a range from any affected day and see the underlying assignments restored on deletion?

## Hosted Calendars

These decisions guide future design. The local trial has no hosted persistence, publication or sharing.

- [Switching Calendars (#30)](https://github.com/robinsonaaron/parenting-calendar/issues/30) must account for independent Calendar Drafts. [Saving and publishing](adr/0003-separate-saving-from-publishing.md) explains why a duplicate starts unpublished with no inherited access.
- [Revisions after publication (#48)](https://github.com/robinsonaaron/parenting-calendar/issues/48) must preserve Published Versions. How should a new effective date interact with revisions already scheduled? How should the Calendar Owner review a correction before republishing?
- [Web sharing (#31)](https://github.com/robinsonaaron/parenting-calendar/issues/31) and [iCalendar delivery (#32)](https://github.com/robinsonaaron/parenting-calendar/issues/32) follow the [access and visibility rules](adr/0004-separate-viewer-and-subscription-access.md). The Calendar Owner can revoke a Calendar Subscription independently of a Calendar Viewer’s web access.
