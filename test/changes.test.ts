import { expect, it } from "vitest";
import { resolveCalendar, type OneTimeChange } from "../src/index.js";
import { aFamily, icsEvents } from "./support.js";

const delay: OneTimeChange = {
  name: "Late pickup", start: "2027-01-08T18:00", end: "2027-01-08T20:00", parent: "A",
};
const range = { startDate: "2027-01-01", endDate: "2027-01-16" };

it("delays one Exchange without changing the following Friday", () => {
  const family = aFamily();
  family.calendars[0]!.oneTimeChanges = [delay];
  const { intervals, ics } = resolveCalendar(family, "current", range);
  expect(intervals[1]).toEqual({
    parent: "B", start: "2027-01-08T20:00:00-06:00", end: "2027-01-15T18:00:00-06:00",
  });
  expect(icsEvents(ics)).toHaveLength(3);
});

it("reveals each underlying layer again after abutting One-Time Changes", () => {
  const family = aFamily();
  const calendar = family.calendars[0]!;
  calendar.seasonalSchedules = [{
    ...calendar.regularSchedule, name: "Break", startingParent: "B",
    startDate: "2027-01-02", endDate: "2027-01-05",
  }];
  calendar.holidays = [{
    name: "Special day", date: { type: "fixed", month: 1, day: 3 }, parent: "A",
    start: { dayOffset: 0, time: "09:00" }, end: { dayOffset: 0, time: "19:00" },
  }];
  const first = { ...delay, name: "Lunch", start: "2027-01-03T12:00", end: "2027-01-03T13:00", parent: "B" } as const;
  const second = { ...first, name: "Walk", start: first.end, end: "2027-01-03T14:00" };
  calendar.oneTimeChanges = [second, first];
  const run = () => resolveCalendar(family, "current", { ...range, endDate: "2027-01-06" });
  expect(run().intervals.map(i => [i.parent, i.start.slice(8, 16)])).toEqual([
    ["A", "01T00:00"], ["B", "02T00:00"], ["A", "03T09:00"], ["B", "03T12:00"],
    ["A", "03T14:00"], ["B", "03T19:00"], ["A", "06T00:00"],
  ]);
  calendar.oneTimeChanges[0] = { ...second, start: "2027-01-03T12:59" };
  expect(run).toThrow(/Lunch.*Walk/);
});
