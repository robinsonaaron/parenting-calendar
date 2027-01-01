# Calendar editor prototype

This disposable study on `prototype/calendar-editor` explores how to display and edit multiple Exchanges in a single day. The preferred layout is **B · Split days**. It uses muted colors, direct manipulation and a details panel that opens only on selection. See [issue 13](../../.scratch/parenting-time-calendar/issues/13-calendar-editor.md).

Install dependencies with `npm ci` on a fresh checkout. From the repository root, run

```sh
npm run build && node examples/calendar-editor/editor-prototype.mjs
```

Open `output/calendar-editor-demo/editor-prototype.html` locally. No server or personal files are required. The generator uses fictional schedules and writes a standalone HTML file under ignored output. Changes exist only in memory and reload resets the demo.

- Use the bottom arrows to compare A (ribbons), B (split days) and C (timeline).
- Drag either divider on January 15, 2027. Try Week view for finer positioning.
- Drag a range, assign a Parent, add a description and try editing or deleting the change.
- Resolve the example Easter conflict, then click Easter to revisit the decision.

The demo covers 2027–2032. Future school breaks are incomplete. Recurring edits simulate multiple changes within that period. They do not implement schedule revisions or write Family JSON.
