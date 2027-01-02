# Test the complete calendar library

Use the combined source download. The first two pull requests each contain
only part of this example. No merge, server or account is needed.

## Run the checks

Install Node.js 24. In a terminal inside the folder containing package.json, run

```sh
npm ci
npm run typecheck
npm test
npm run example
```

The last command builds the library and reads [examples/family.json](examples/family.json).
It replaces the example files in output/. The import tests use an independent
iCalendar parser to compare each event with the resolved interval.

## Check the 2027 results

The two Calendars cover the same Child in America/Chicago. A is Alex and B is Jordan.
The first arrangement alternates weeks with exceptions. The second uses
alternating weekends with a weekly Wednesday visit.

| File | Events | Alex Overnights | Jordan Overnights | Alex elapsed | Jordan elapsed |
| --- | ---: | ---: | ---: | ---: | ---: |
| current.ics | 67 | 184 | 181 | 50.40% | 49.60% |
| proposed.ics | 158 | 260 | 105 | 71.16% | 28.84% |

Each matching JSON file should total 365 Overnights and 525,600 minutes.
The percentages can differ because the Overnight goes to the Parent at the
closing midnight, even when the Exchange occurs exactly then.

## Try an import

Create two empty test calendars in your calendar app. Set the viewing
Timezone to America/Chicago. Import output/current.ics into one and
output/proposed.ics into the other. Show one at a time. Use a fresh test
calendar for each reimport to avoid duplicate events.

| Calendar | Date in 2027 | Expected result |
| --- | --- | --- |
| Current | Jan 8 | Jordan starts at 8 PM because pickup moved two hours later. Jan 15 returns to 6 PM. |
| Current | Feb 28 | Sam's leap-day birthday gives Jordan 3:10 PM to 8 PM. |
| Current | Mar 12–19 | Alex has 6 PM to 6 PM. Spring-forward makes this 167 hours. |
| Current | Jun 1–3 | The Seasonal Schedule starts with Alex at midnight and changes to Jordan at 9 AM on Jun 3. |
| Current | Nov 5–12 | Alex has 6 PM to 6 PM. Fall-back makes this 169 hours. |
| Current | Nov 25–26 | Jordan has Thanksgiving from 10 AM to 8 AM the next day. |
| Proposed | Jan 1–5 | Jordan has Friday 3:10 PM through Tuesday 8 AM. |
| Proposed | Jan 6 | Jordan has Wednesday 4 PM to 8 PM. |

## Make one change

Save a copy of examples/family.json. In the current Calendar change Late
pickup's end to `2027-01-08T21:00`. Run `npm run example` again. Alex gains
60 minutes, Jordan loses 60 minutes, and neither Overnight count changes.
The proposed Calendar should be identical. Restore the example before
rerunning tests. Keep real Family data and exports out of version control.

## Try the private browser editor

After `npm ci`, run `npm run editor` and open [the local editor](http://127.0.0.1:4173).
The command builds the editor and serves it on this computer. Stop it with Ctrl+C
before running browser tests. Use fictional details. The trial ends on reload
and opens an unassigned Month after setup.

Run the same Chromium tests as CI with port 4173 free.

```sh
npx playwright install chromium --only-shell
npm run test:browser
```
