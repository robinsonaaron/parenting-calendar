import { expect, it } from "vitest";
import { resolveCalendar, type SeasonalSchedule } from "../src/index.js";
import { aFamily, icsEvents } from "./support.js";

const season: SeasonalSchedule = {
  name: "Winter", startDate: "2027-01-04", endDate: "2027-01-12",
  startingParent: "B", rotation: { type: "alternating-weeks" }, exchangeTimes: { default: "12:00" },
};
function resolve(...seasons: SeasonalSchedule[]) {
  const family = aFamily();
  family.calendars[0]!.seasonalSchedules = seasons;
  return resolveCalendar(family, "current", { startDate: "2027-01-01", endDate: "2027-01-16" });
}

it("anchors Seasonal Exchanges independently and resumes the advancing Regular Schedule", () => {
  const { intervals } = resolve(season);
  expect(intervals.map(i => [i.parent, i.start.slice(8, 16)])).toEqual([
    ["A", "01T00:00"], ["B", "04T00:00"], ["A", "11T12:00"],
    ["B", "13T00:00"], ["A", "15T18:00"],
  ]);
});

it("coalesces abutting Seasonal Schedules with timed boundaries", () => {
  const { intervals, ics } = resolve(
    { ...season, name: "Second", startDate: "2027-01-05", startTime: "12:00", endDate: "2027-01-06", endTime: "08:00" },
    { ...season, startTime: "15:10", endDate: "2027-01-05", endTime: "12:00" },
  );
  expect(intervals[1]).toEqual({
    parent: "B", start: "2027-01-04T15:10:00-06:00", end: "2027-01-06T08:00:00-06:00",
  });
  expect(icsEvents(ics)).toHaveLength(5);
});

it("names both overlapping Seasonal Schedules", () => {
  expect(() => resolve(season, { ...season, name: "Break" })).toThrow(/Winter.*Break/);
});
