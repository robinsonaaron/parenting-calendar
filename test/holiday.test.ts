import { expect, it } from "vitest";
import { resolveCalendar, type Holiday } from "../src/index.js";
import { aFamily } from "./support.js";

const holiday: Holiday = {
  name: "New Year", date: { type: "fixed", month: 1, day: 1 },
  start: { dayOffset: -1, time: "15:10" }, end: { dayOffset: 0, time: "20:00" },
  parent: { even: "B", odd: "A" },
};

it("uses the Holiday year even when only the prior December is exported", () => {
  const family = aFamily();
  const calendar = family.calendars[0]!;
  calendar.holidays = [holiday];
  calendar.seasonalSchedules = [{
    ...calendar.regularSchedule, name: "Break", startDate: "2027-12-30", endDate: "2028-01-04",
  }];
  const resolve = (endDate: string) => resolveCalendar(family, "current", { startDate: "2027-12-30", endDate });
  expect(resolve("2027-12-31").intervals[1]?.start).toBe("2027-12-31T15:10:00-06:00");
  expect(resolve("2028-01-03").intervals).toMatchObject([
    { parent: "A" }, { parent: "B", end: "2028-01-01T20:00:00-06:00" }, { parent: "A" },
  ]);
});

it("exports a full year without next year's daytime Holiday date", () => {
  const family = aFamily();
  family.calendars[0]!.holidays = [{
    name: "Daytime", date: { type: "per-year", dates: { 2027: "2027-06-01" } },
    start: { dayOffset: 0, time: "08:00" }, end: { dayOffset: 0, time: "17:00" },
    parent: "B",
  }];
  expect(() => resolveCalendar(family, "current", {
    startDate: "2027-01-01", endDate: "2027-12-31",
  })).not.toThrow();
});

it("requires next year's date when the Holiday can start at closing midnight", () => {
  const family = aFamily();
  family.calendars[0]!.regularSchedule.startDate = "2027-12-31";
  const dates: Record<number, string> = { 2027: "2027-06-01" };
  family.calendars[0]!.holidays = [{
    name: "Midnight", date: { type: "per-year", dates },
    start: { dayOffset: 0, time: "00:00" }, end: { dayOffset: 0, time: "08:00" },
    parent: "B",
  }];
  const resolve = () => resolveCalendar(family, "current", {
    startDate: "2027-12-31", endDate: "2027-12-31",
  });
  expect(resolve).toThrow(/Midnight.*2028/);
  dates[2028] = "2028-01-01";
  expect(resolve().summary.parents.B).toMatchObject({ elapsedMinutes: 0, overnights: 1 });
});

it("credits the final Overnight when a clock jump moves midnight to the Holiday start", () => {
  const family = aFamily();
  const calendar = family.calendars[0]!;
  calendar.timezone = "Asia/Kathmandu";
  calendar.regularSchedule.startDate = "1985-12-31";
  calendar.holidays = [{
    name: "New Year", date: { type: "per-year", dates: { 1985: "1985-01-01", 1986: "1986-01-01" } },
    start: { dayOffset: 0, time: "00:15" }, end: { dayOffset: 0, time: "08:00" },
    parent: "B",
  }];
  const result = resolveCalendar(family, "current", {
    startDate: "1985-12-31", endDate: "1985-12-31",
  });
  expect(result.summary.parents.B.overnights).toBe(1);
});

it("skips years between the Holiday date and the Export Range that cannot affect it", () => {
  const family = aFamily();
  family.calendars[0]!.holidays = [{
    name: "Offset", date: { type: "per-year", dates: { 2025: "2025-01-01", 2027: "2027-01-01" } },
    start: { dayOffset: 730, time: "08:00" }, end: { dayOffset: 730, time: "09:00" },
    parent: "B",
  }];
  const result = resolveCalendar(family, "current", {
    startDate: "2027-01-01", endDate: "2027-01-01",
  });
  expect(result.summary.parents.B.elapsedMinutes).toBe(60);
});

it("rejects a missing per-year Holiday date when the previous year's window still intersects the Export Range", () => {
  const family = aFamily();
  family.calendars[0]!.holidays = [{
    name: "New Year's Eve",
    date: { type: "per-year", dates: { 2027: "2027-12-31" } },
    start: { dayOffset: 0, time: "18:00" },
    end: { dayOffset: 1, time: "12:00" },
    parent: "B",
  }];
  expect(() => resolveCalendar(family, "current", {
    startDate: "2027-01-01", endDate: "2027-01-02",
  })).toThrow(/New Year's Eve.*2026/);
});

it("applies adjacent per-year and fixed windows and reports both conflicts and missing years", () => {
  const family = aFamily();
  const morning: Holiday = {
    name: "Morning", date: { type: "per-year", dates: { 2027: "2027-01-02" } }, parent: "B",
    start: { dayOffset: 0, time: "08:00" }, end: { dayOffset: 0, time: "15:10" },
  };
  const afternoon: Holiday = {
    ...morning, name: "Afternoon", date: { type: "fixed", month: 1, day: 2 },
    start: morning.end, end: { dayOffset: 0, time: "20:00" },
  };
  family.calendars[0]!.holidays = [afternoon, morning];
  const run = (endDate = "2027-01-02") => resolveCalendar(family, "current", { startDate: "2027-01-01", endDate });
  expect(run().intervals[1]).toEqual({
    parent: "B", start: "2027-01-02T08:00:00-06:00", end: "2027-01-02T20:00:00-06:00",
  });
  expect(() => run("2028-01-02")).toThrow(/Morning.*2028/);
  afternoon.start = { dayOffset: 0, time: "15:09" };
  expect(() => run()).toThrow(/Morning.*Afternoon/);
});

it("rejects conflicts in the same year outside the displayed month", () => {
  const family = aFamily();
  family.calendars[0]!.holidays = [holiday, { ...holiday, name: "Second" }];
  expect(() => resolveCalendar(family, "current", {
    startDate: "2027-06-01", endDate: "2027-06-30",
  })).toThrow(/New Year.*Second/);
});

it("allows a fixed leap day through the last midnight of a leap year", () => {
  const family = aFamily();
  family.calendars[0]!.holidays = [{
    ...holiday, date: { type: "fixed", month: 2, day: 29 }, start: { dayOffset: 0, time: "08:00" },
  }];
  expect(() => resolveCalendar(family, "current", {
    startDate: "2028-01-01", endDate: "2028-12-31",
  })).not.toThrow();
});
