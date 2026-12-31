import { expect, it } from "vitest";
import { resolveCalendar, type HolidayDate } from "../src/index.js";
import { aFamily } from "./support.js";

function parentBMinutesOn(day: string, date: HolidayDate, birthDate?: string) {
  const family = aFamily();
  family.children[0]!.birthDate = birthDate;
  const calendar = family.calendars[0]!;
  calendar.regularSchedule.startDate = day;
  calendar.holidays = [{
    name: "Occasion", date, parent: "B",
    start: { dayOffset: 0, time: "00:00" }, end: { dayOffset: 1, time: "00:00" },
  }];
  return resolveCalendar(family, "current", { startDate: day, endDate: day }).summary.parents.B.elapsedMinutes;
}

it.each([
  ["thanksgiving-day", "11-25", "11-23"],
  ["thanksgiving-weekend", "11-26", "11-24"],
  ["christmas-eve", "12-24", "12-24"],
  ["christmas-day", "12-25", "12-25"],
  ["new-years-eve", "12-31", "12-31"],
  ["new-years-day", "01-01", "01-01"],
  ["mothers-day", "05-09", "05-14"],
  ["fathers-day", "06-20", "06-18"],
  ["memorial-day", "05-31", "05-29"],
  ["independence-day", "07-04", "07-04"],
  ["labor-day", "09-06", "09-04"],
  ["halloween", "10-31", "10-31"],
  ["easter", "03-28", "04-16"],
] as const)("computes %s in 2027 and 2028", (type, first, second) => {
  expect(parentBMinutesOn("2027-" + first, { type })).toBe(1440);
  expect(parentBMinutesOn("2028-" + second, { type })).toBe(1440);
});

it("requires a Spring Break date for the exported year", () => {
  const date = { type: "spring-break", dates: { 2027: "2027-03-19" } } as const;
  expect(parentBMinutesOn("2027-03-19", date)).toBe(1440);
  expect(() => parentBMinutesOn("2028-03-19", date)).toThrow(/Occasion.*2028/);
});

it("allows a missing previous Spring Break date when it can only end by opening midnight", () => {
  const date = { type: "spring-break", dates: { 2027: "2027-03-19" } } as const;
  expect(parentBMinutesOn("2027-01-01", date)).toBe(0);
});

it("rejects a missing Spring Break date when the previous year's window still intersects the Export Range", () => {
  const family = aFamily();
  family.calendars[0]!.holidays = [{
    name: "Spring Break",
    date: { type: "spring-break", dates: { 2027: "2027-03-19" } },
    start: { dayOffset: 0, time: "18:00" },
    end: { dayOffset: 1, time: "12:00" },
    parent: "B",
  }];
  expect(() => resolveCalendar(family, "current", {
    startDate: "2027-01-01", endDate: "2027-01-02",
  })).toThrow(/Spring Break.*2026/);
});

it("uses a covered Child's birthday and handles leap years", () => {
  const birthday = { type: "birthday", childId: "c1" } as const;
  expect(parentBMinutesOn("2027-02-28", birthday, "2020-02-29")).toBe(1440);
  expect(parentBMinutesOn("2028-02-29", birthday, "2020-02-29")).toBe(1440);
  expect(parentBMinutesOn("2028-02-28", birthday, "2020-02-29")).toBe(0);
  expect(() => parentBMinutesOn("2027-02-28", birthday)).toThrow(/Occasion.*c1/);
  expect(() => parentBMinutesOn("2027-02-28", { ...birthday, childId: "c3" })).toThrow(/Occasion.*c3/);
});
