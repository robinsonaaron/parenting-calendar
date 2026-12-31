import { expect, it } from "vitest";
import { resolveCalendar } from "../src/index.js";
import { aFamily, icsEvents } from "./support.js";

it.each([
  ["2027-03-07", "2027-03-14", "02:30", "03:00:00-05:00", 120, 23],
  ["2027-10-31", "2027-11-07", "01:30", "01:30:00-05:00", 90, 25],
] as const)("resolves the Chicago Exchange on %s plus one week", (startDate, day, time, expected, minutes, hours) => {
  const family = aFamily();
  const schedule = family.calendars[0]!.regularSchedule;
  schedule.startDate = startDate;
  schedule.exchangeTimes.default = time;
  const { intervals, summary, ics } = resolveCalendar(family, "current", { startDate: day, endDate: day });
  expect(intervals[1]!.start).toBe(day + "T" + expected);
  expect(summary.parents.A).toMatchObject({ elapsedMinutes: minutes, overnights: 0 });
  expect(summary.parents.B).toMatchObject({ elapsedMinutes: hours * 60 - minutes, overnights: 1 });
  expect(icsEvents(ics)[1]!.dtstart).toBe("TZID=America/Chicago:" +
    day.replaceAll("-", "") + "T" + expected.slice(0, 8).replaceAll(":", ""));
});
