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

## Rotations

For alternating weeks, set `rotation.startWeekday` to an ISO weekday
(1 Monday through 7 Sunday). The first week starts on that weekday on or
after startDate. The starting Parent also covers the days before it.

The types `2-2-3`, `2-2-5-5`, and `5-2-2-5` accept the same startWeekday
and Exchange times as alternating weeks. Each number counts days before
the next Exchange. The second week of 2-2-3 reverses the Parents.

Use `alternating-weekends` for every other Friday through Sunday or
`alternating-weekends-with-one-weeknight` to add a visit every week.
Set `weekendParent` to the role receiving those visits and `startingParent` to
the other role. The first week begins on `startWeekday` on or after the start
date, defaulting to that date. Set `firstWeekend` to 1 (default) or 2.

```json
{
  "type": "alternating-weekends-with-one-weeknight",
  "weekendParent": "B",
  "firstWeekend": 2,
  "weekendStart": { "weekday": 5, "time": "15:10" },
  "weekendEnd": { "weekday": 2, "time": "08:00" },
  "weeknight": { "weekday": 3, "startTime": "16:00", "endTime": "20:00" }
}
```

Weekend bounds are optional. Missing times use the weekday setting or default.
For the weeknight preset, supply both times. The weekday defaults to Wednesday.
An earlier end time means the following morning.

For a custom Rotation, replace the regularSchedule settings with this example.

```json
{
  "startDate": "2027-01-01",
  "startingParent": "A",
  "rotation": {
    "type": "custom",
    "cycleDays": 4,
    "exchanges": [
      { "dayOffset": 0, "parent": "A" },
      { "dayOffset": 2, "parent": "B", "time": "15:10" }
    ]
  },
  "exchangeTimes": { "default": "18:00", "byWeekday": { "6": "10:00" } }
}
```

Offsets start at zero. Each Exchange names the receiving Parent. Explicit
times take precedence over weekday settings, then the default applies.
