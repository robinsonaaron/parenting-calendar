# Parenting Calendar

A Node.js library for resolving Parenting Time. The public API is exported from
[src/index.ts](src/index.ts). Run `npm ci` and `npm run build`, then try this in
a file named `example.mjs` in the repository root with `node example.mjs`.

```js
import { resolveCalendar } from "parenting-calendar";
import { writeFile } from "node:fs/promises";

const family = {
  id: "ac366683-f638-4c05-93b6-ef42c983a7c6",
  parents: [{ id: "p1", name: "Alex" }, { id: "p2" }],
  children: [{ id: "c1", name: "Sam" }],
  calendars: [{
    id: "current", name: "Current order", timezone: "America/Chicago",
    parentA: "p1", parentB: "p2", children: ["c1"],
    regularSchedule: {
      startDate: "2027-01-01", startingParent: "A",
      rotation: { type: "alternating-weeks" },
      exchangeTimes: { default: "18:00" }
    }
  }]
};

const { intervals, summary, ics } = resolveCalendar(family, "current", {
  startDate: "2027-01-01", endDate: "2027-01-31"
});
console.log(intervals, summary.parents);
await writeFile("january.ics", ics);
```

Both dates are inclusive in the Calendar's Timezone. Each interval includes its
start and excludes its end. See [the model](src/model.ts) for the input and
return types. Run `npm test` and `npm run typecheck` for development.

For repeat exports, generate a unique Family id once and retain it. Without
one, event IDs depend on Parent and Child records and may change when edited.
Set Calendar.updatedAt to the last revision's ISO timestamp for DTSTAMP.
Without it the export uses the interval start for deterministic snapshots.
Import behavior depends on the calendar application.
