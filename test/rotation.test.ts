import { expect, it } from "vitest";
import { resolveCalendar, type Rotation } from "../src/index.js";
import { aFamily } from "./support.js";

const range = { startDate: "2027-01-01", endDate: "2027-01-10" };
const custom: Rotation = {
  type: "custom", cycleDays: 3,
  exchanges: [{ dayOffset: 2, parent: "A", time: "09:00" }, { dayOffset: 1, parent: "B" }],
};

it("repeats Exchanges from a past anchor and uses weekday defaults", () => {
  const family = aFamily();
  Object.assign(family.calendars[0]!.regularSchedule, {
    startDate: "2026-12-02", rotation: custom,
    exchangeTimes: { default: "18:00", byWeekday: { 6: "12:00" } },
  });
  const { intervals } = resolveCalendar(family, "current", range);
  expect(intervals.map(i => [i.parent, i.start.slice(5, 16)])).toEqual([
    ["A", "01-01T00:00"], ["B", "01-02T12:00"], ["A", "01-03T09:00"],
    ["B", "01-05T18:00"], ["A", "01-06T09:00"], ["B", "01-08T18:00"], ["A", "01-09T09:00"],
  ]);
});

it("aligns alternating weeks to the first chosen weekday with Parent B starting", () => {
  const family = aFamily();
  const schedule = family.calendars[0]!.regularSchedule;
  schedule.startingParent = "B";
  schedule.rotation = { type: "alternating-weeks", startWeekday: 6 };
  schedule.exchangeTimes.byWeekday = { 6: "11:00" };
  expect(resolveCalendar(family, "current", range).intervals).toMatchObject([
    { parent: "B", end: "2027-01-09T11:00:00-06:00" }, { parent: "A" },
  ]);
});

it.each([[], [{ dayOffset: 1, parent: "A" }], [{ dayOffset: 3, parent: "B" }, { dayOffset: 0, parent: "A" }]].map(exchanges => ({ exchanges })))(
  "rejects an invalid custom Rotation %j", ({ exchanges }) => {
    const family = aFamily();
    family.calendars[0]!.regularSchedule.rotation = { ...custom, exchanges } as Rotation;
    expect(() => resolveCalendar(family, "current", range)).toThrow(/Current order.*Rotation/);
  },
);
