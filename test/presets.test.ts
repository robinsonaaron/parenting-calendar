import { expect, it } from "vitest";
import { resolveCalendar } from "../src/index.js";
import { aFamily } from "./support.js";

it.each([
  ["2-2-3", ["01", "06", "08", "11", "13", "15", "18"]],
  ["2-2-5-5", ["01", "06", "08", "13", "18"]],
  ["5-2-2-5", ["01", "09", "11", "13", "18"]],
] as const)("%s starts with B on Monday and repeats two weeks later", (type, days) => {
  const family = aFamily();
  const schedule = family.calendars[0]!.regularSchedule;
  schedule.rotation = { type, startWeekday: 1 };
  schedule.startingParent = "B";
  schedule.exchangeTimes.byWeekday = { 1: "09:00" };
  const { intervals } = resolveCalendar(family, "current", {
    startDate: "2027-01-01", endDate: "2027-01-18",
  });
  expect(intervals.map(i => i.start.slice(8, 10))).toEqual(days);
  expect(intervals.map(i => i.parent).join("")).toBe(days.length === 7 ? "BABABAB" : "BABAB");
  expect(intervals.at(-1)!.start).toBe("2027-01-18T09:00:00-06:00");
});
