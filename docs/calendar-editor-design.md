# Calendar creation and editing decisions

Use **A · Unified editor** for the workflow and **B · Split days** for the calendar surface. The letters belong to separate studies. Choosing A for setup preserved the earlier choice of B for editing.

This record connects [#28, visual Calendar editor](https://github.com/robinsonaaron/parenting-calendar/issues/28) and [#29, Calendar creation](https://github.com/robinsonaaron/parenting-calendar/issues/29). It records design intent. The combined experience still needs a walkthrough before the implementation specification.

## Where to find the prototypes

| Study | Branch and reviewed commit | What to inspect |
| --- | --- | --- |
| Original editor | [`prototype/calendar-editor` at `d583a1c`](https://github.com/robinsonaaron/parenting-calendar/blob/d583a1cbea12101e278b767c370df034e58b2cbf/examples/calendar-editor/README.md) | Select **B · Split days**. Try both dividers on January 15, 2027, switch to Week view, then inspect a selected day. |
| Creation and Regular Rotation | `prototype/calendar-creation` at `e679637` (local at time of review) | See `examples/calendar-creation/README.md` on that branch. Run `npm run prototype:creation` and open [A](http://127.0.0.1:4179/?variant=A). Start from the family dialog and try a custom two-week Rotation. |

Both studies use fictional data and reset on refresh. Keep their source on the prototype branches. The local creation snapshot is available with `git show e679637:examples/calendar-creation/README.md` in a clone containing that commit. A fresh GitHub clone may lack it.

## New Calendar workflow

1. Open a private draft with a family setup dialog over a blank Calendar. Suggest a name, today's date and the device Timezone. Start with two Parents and one Child. Names are optional. Allow more Children who share the schedule. Return to these details through **Calendar settings**.
2. Continue directly to **Schedule → Regular Rotation** in the same editor. Leave dates unassigned and totals hidden until a Rotation is chosen. A separate Family tab, completion checklist and transition into another editor added friction.
3. Keep **Schedule**, **Holidays** and **One-Time Changes** as the top-level tabs. Schedule contains **Regular Rotation** and **Seasonal Rotations**. The active section tells the owner what an edit affects. This supersedes the original editor's default of changing only the selected occurrence.
4. Allow local preview before registration. Applied edits belong to a private draft. Publishing is explicit. The original local JSON save flow was exploratory. The product direction is a hosted Calendar with a local trial.

## Calendar surface

- Open in Month view. Fill each day with flat Parent colors proportional to local clock time, midnight to midnight from left to right. Show exact Exchange times. A 9 am pickup and 5 pm return produce three visible segments. Week view uses a vertical time scale for finer adjustments.
- Offer a fixed palette in Calendar settings. Use distinct colors for each Parent. Check that dates, Exchange times and initials remain readable on every allowed fill in Month, Week and the rotation preview, including labels that cross an Exchange divider.
- Keep previous and next controls to the left of the month or week heading. Support year jumps. Leave dates unselected on navigation. Show Holiday names, keep routine labels off the grid and offer optional initials and Overnight counts, initially off.
- Clicking a date inspects it. Open a collapsible details panel showing assignments, times, reasons and any underlying schedule replaced. Closing it clears the selection. Keep the small pattern preview read-only so there is one place to manipulate dates.
- Reveal Exchange dividers on hover, focus and drag. Update both adjacent fills and the displayed time live. Snap dragging to 15 minutes, allow precise minute entry by clicking and support movement into an adjacent day. Cancel restores the prior state. Support Undo and Redo.
- In **Regular Rotation**, dragging across dates assigns repeating time, including across rows and months. Offer a form for the same operation. Let the owner refine the Parent and times, see the next occurrence and confirm the scope. A single-date exception requires entering **One-Time Changes** deliberately.

## Regular Rotation decisions (Q46–Q62)

**Choose a starting point.** Show illustrated presets directly in the sidebar. Selecting one immediately fills the Calendar. Explain typical nights separately from calculated Parenting Time. Identify the starting Parent by name and color, or the weekend Parent for weekend rules. Start with a shared Exchange time and allow individual Exchanges to differ. Allow weekday and time changes for weekly visits. Use actual dates and the next repeat. Omit numbered cycle days and the known-date matching screen.

**Distinguish the two starts.** The Calendar start controls coverage. The pattern start anchors the cycle. For alternating weeks with Alex first, a Monday, January 4, 2027 pattern start and Monday 5 pm Exchanges, the expected results are:

| Calendar begins | First week |
| --- | --- |
| January 4 | Alex has the Children from midnight until January 11 at 5 pm. |
| January 1 | Extend the pattern backward. Jordan has the Children until January 4 at 5 pm, then Alex takes over. |

**Customize safely.** Default custom cycles to two weeks. Allow other lengths in days or weeks. Initially assign the whole cycle to the selected Parent. Support multiple Exchanges per day. When expanding a cycle, repeat the existing pattern and allow independent edits to each copy. Warn before shortening would lose differences. Keep the preset name with a **Customized** label. Explain losses and require confirmation before replacing customized work or restoring a preset. Allow Undo.

**Add recurring periods.** A named Wednesday dinner can supplement any Rotation on its own weekly frequency. Allow editing and removal. Merge time already assigned to that Parent without redundant Exchanges or double counting. If recurring entries assign different Parents simultaneously, show affected dates and require the owner to edit or remove a conflicting entry.

**Preserve history.** Before first publication, regular edits apply throughout the draft. After first publication, choose an effective date for a new Regular Schedule revision or explicitly correct history. Preserve earlier assignments and keep the existing published version unchanged until republished. The creation prototype simulates one revision. The [Rotation continues through overrides](adr/0001-rotation-advances-under-overrides.md).

## Still open

**Next walkthrough.** Combine A's sidebar and scope cues with B's Month and Week views, sliders and selection panel. Check whether the sidebar leaves enough space for several Exchanges in one day, where details should appear, and whether a parent can predict what repeats before applying an edit. A alone does not validate the combined layout.

**Regular Rotation questions**

- Which presets should ship? For monthly weekends crossing months, which day determines the month? A currently counts Fridays.
- How should manual pattern edits interact with independent recurring visits when they disagree? A currently gives manual edits priority. How should later edits interact with already scheduled revisions?
- Should live totals remain visible throughout editing? Does comparing schedule layers help enough to justify a control?

**Deferred design sessions**

- Seasonal Rotations and Holidays, including missing school dates, school-relative Exchanges and how to retain decisions about overlapping Holidays across years. B's Easter example is a reference for resolving and reopening a conflict.
- One-Time Changes, including optional descriptions, editing a range from any affected day and restoring underlying assignments on deletion. Preserve these ideas from B for review.
- Publication review, sharing, subscriptions and recovery. Prototype controls do not establish production behavior or grant access.
