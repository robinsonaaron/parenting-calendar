import ICAL from "ical.js";
import { expect, it } from "vitest";
import { readFamily, resolveCalendar } from "../src/index.js";

it.each(["current", "proposed"])("imports every %s event at the resolved instants", async id => {
  const family = await readFamily("examples/family.json");
  const { intervals, summary, ics } = resolveCalendar(family, id, {
    startDate: "2027-01-01", endDate: "2027-12-31",
  });
  const calendar = new ICAL.Component(ICAL.parse(ics));
  const events = calendar.getAllSubcomponents("vevent").map(component => new ICAL.Event(component));
  expect(events).toHaveLength(intervals.length);
  expect(new Set(events.map(event => event.uid)).size).toBe(events.length);
  for (const [i, event] of events.entries()) {
    const interval = intervals[i]!;
    expect(event.startDate.toJSDate().getTime()).toBe(Date.parse(interval.start));
    expect(event.endDate.toJSDate().getTime()).toBe(Date.parse(interval.end));
    expect(event.summary).toBe(interval.parent === "A" ? "Alex" : "Jordan");
    if (i > 0) {
      expect(interval.start).toBe(intervals[i - 1]!.end);
      expect(interval.parent).not.toBe(intervals[i - 1]!.parent);
    }
  }
  const { A, B } = summary.parents;
  expect(A.overnights + B.overnights).toBe(365);
  expect(A.elapsedMinutes + B.elapsedMinutes).toBe(525600);
});
