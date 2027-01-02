# Parenting Calendar

**Start with the [testing guide](TESTING.md)** to generate two complete Calendars and check specific Exchanges.

For editor work, see the [Calendar design decisions, prototype references and open questions](docs/calendar-editor-design.md).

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

## Revising a Regular Schedule

Use `reviseRegularSchedule` for an agreed recurring change. For example, to
move the default Exchange time to 5 p.m. from February 10 onward in the
Calendar above, save the returned Calendar back into the Family.

```js
import { reviseRegularSchedule } from "parenting-calendar";

family.calendars[0] = reviseRegularSchedule(family.calendars[0], "2027-02-10", draft => {
  draft.exchangeTimes.default = "17:00";
});
```

The function copies the Calendar. An edit on an existing effective date
updates that revision in the copy. Otherwise it inserts a revision that
lasts until the next scheduled revision, or indefinitely if there is none.
Earlier and later revisions keep their own settings.

A Calendar stores either one `regularSchedule` or a nonempty
`regularSchedules` array. Each revision contains a unique `effectiveDate`,
a `rotationAnchor`, a `startingParent`, a `rotation` and `exchangeTimes`.
The first edit converts the original `startDate` to both dates. Existing
files need no migration. When reading a Calendar in TypeScript, check
which schedule field is present before accessing it.

The revision takes effect at local midnight. Its Rotation counts from
`rotationAnchor`, including any weekday alignment and prior Exchanges.
This keeps a weekend in progress intact when changing a weeknight pickup.
To restart the Rotation, set `draft.rotationAnchor` to the effective date.
The Export Range must begin on or after the earliest effective date.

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

## Family files

Store a Family in one JSON file. Parent and Child Names are optional. A Child
can have a birthDate in YYYY-MM-DD format. Each Calendar references two distinct
Parent IDs and one or more Child IDs. Multiple Calendars may cover the same Children.

```js
import { readFamily, writeFamily, duplicateCalendar } from "parenting-calendar";

await writeFamily("family.json", family);
const loaded = await readFamily("family.json");
const draft = duplicateCalendar(loaded, "current", "Proposed order");
// Change the default for every Regular Schedule in the draft.
for (const schedule of draft.regularSchedules ?? [draft.regularSchedule]) {
  schedule.exchangeTimes.default = "15:10";
}
await writeFamily("family.json", loaded);
```

Duplication adds a deep copy with a new ID to the supplied Family and returns
the editable copy. Writing replaces the file. Reading and writing check IDs,
references and all entries in `regularSchedules`. A legacy `regularSchedule`
is validated when you resolve its Calendar, so an unfinished legacy draft
can share a file with a usable Calendar. Resolve a Calendar to check its
overrides and Export Range.

Try [the complete Family file](examples/family.json) with either Calendar ID.
The current Calendar alternates weeks on Fridays. The proposed Calendar
uses alternating weekends with one weeknight. Use a fresh Family ID for your own data.

```js
import { readFamily, resolveCalendar } from "parenting-calendar";

const family = await readFamily("examples/family.json");
const { summary } = resolveCalendar(family, "proposed", {
  startDate: "2027-01-01", endDate: "2027-12-31"
});
console.log(summary.parents);
```

Exchange times use 24-hour HH:mm in the Calendar's IANA Timezone. A skipped
time moves to the first valid time after the gap. A repeated time uses its
first occurrence. Elapsed minutes reflect real time. The Parent at the
closing midnight of each date receives that Overnight.

## Overrides

Add arrays to a Calendar alongside regularSchedule. The highest applicable
layer wins. When an override ends, the underlying Rotation has continued
advancing. Two items in the same layer may meet at a boundary. Overlap is an
error. See [examples/family.json](examples/family.json) for complete inputs.

1. **seasonalSchedules** replace the Regular Schedule. Each has a name,
   startDate, endDate, startingParent, rotation and exchangeTimes. By default
   both dates are included in full. Optional startTime and endTime set exact
   boundaries on their respective dates.
2. **holidays** replace either schedule. Each has a name, date rule, start,
   end and parent. Both boundaries use a signed dayOffset relative to the
   Holiday date and an HH:mm time. Zero means the Holiday date. Use a role
   such as `"A"` or `{"odd":"A","even":"B"}` based on the year of the
   Holiday date, even when the window starts in December of the preceding year.
3. **oneTimeChanges** take priority over every other layer. Each has a name,
   start, end and parent. Use local times like `2027-01-08T20:00` without a
   UTC offset. To delay an Exchange, assign the current Parent the time
   between the original and new Exchange.

### Holiday date rules

| Type | Fields and convention |
| --- | --- |
| `fixed` | Numeric month and day. February 29 occurs only in leap years. |
| `per-year`, `spring-break` | Supply `"dates": {"2027":"2027-03-15","2028":"2028-03-13"}` for every exported year. Include adjacent years if those windows reach the range. |
| `birthday` | Supply childId for a covered Child with a birthDate. February 29 becomes February 28 in other years. |
| `thanksgiving-day`, `thanksgiving-weekend` | Fourth Thursday of November and the Friday following it, respectively. |
| `mothers-day`, `fathers-day`, `memorial-day`, `labor-day`, `independence-day` | US dates. |
| `easter` | Gregorian Easter Sunday. |
| `christmas-eve`, `christmas-day`, `new-years-eve`, `new-years-day`, `halloween` | Named calendar dates. |

Only scheduled Holidays take effect. The preset determines the date. The
start and end settings determine the duration, including for Thanksgiving Weekend.
