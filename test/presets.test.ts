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

import type { Rotation } from "../src/index.js";

function parentBBounds(rotation: Rotation) {
  const family = aFamily();
  family.calendars[0]!.regularSchedule.rotation = rotation;
  return resolveCalendar(family, "current", {
    startDate: "2027-01-01", endDate: "2027-01-21",
  }).intervals.filter(i => i.parent === "B").map(i => [i.start.slice(8, 16), i.end.slice(8, 16)]);
}

it("defaults to Friday through Sunday every other week", () => {
  expect(parentBBounds({ type: "alternating-weekends", weekendParent: "B" })).toEqual([
    ["01T18:00", "03T18:00"], ["15T18:00", "17T18:00"],
  ]);
});

it("starts on the second Friday and includes Wednesday every week", () => {
  expect(parentBBounds({
    type: "alternating-weekends-with-one-weeknight", weekendParent: "B", firstWeekend: 2,
    weekendStart: { time: "15:10" }, weekendEnd: { weekday: 2, time: "08:00" },
    weeknight: { startTime: "16:00", endTime: "20:00" },
  })).toEqual([
    ["06T16:00", "06T20:00"], ["08T15:10", "12T08:00"],
    ["13T16:00", "13T20:00"], ["20T16:00", "20T20:00"],
  ]);
});

it("keeps an overlapping weeknight inside the weekend as one stretch", () => {
  expect(parentBBounds({
    type: "alternating-weekends-with-one-weeknight", weekendParent: "B",
    weeknight: { weekday: 6, startTime: "16:00", endTime: "20:00" },
  })).toEqual([["01T18:00", "03T18:00"], ["09T16:00", "09T20:00"], ["15T18:00", "17T18:00"]]);
});

it("includes first Monday Parenting Time before a second-week Friday through Tuesday", () => {
  const family = aFamily();
  const schedule = family.calendars[0]!.regularSchedule;
  schedule.startDate = "2027-01-04";
  schedule.rotation = {
    type: "alternating-weekends-with-one-weeknight", weekendParent: "B", firstWeekend: 2,
    weekendEnd: { weekday: 2, time: "08:00" },
    weeknight: { weekday: 1, startTime: "16:00", endTime: "20:00" },
  };
  const run = () => resolveCalendar(family, "current", { startDate: "2027-01-04", endDate: "2027-01-20" });
  expect(run().intervals.filter(i => i.parent === "B").map(i => i.start.slice(8, 16))).toEqual([
    "04T16:00", "11T16:00", "15T18:00",
  ]);
  schedule.startingParent = "B";
  expect(() => run()).toThrow(/Current order.*starting Parent/);
});
