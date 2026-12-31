import { describe, expect, it } from "vitest";
import { resolveCalendar } from "../src/index.js";
import { aFamily, icsEvents } from "./support.js";

const threeWeeks = { startDate: "2027-01-01", endDate: "2027-01-21" };

describe("alternating weeks", () => {
  it("alternates Parent A and Parent B every seven days at the Exchange time, starting Parent first", () => {
    const { intervals } = resolveCalendar(aFamily(), "current", threeWeeks);

    expect(intervals).toEqual([
      { parent: "A", start: "2027-01-01T00:00:00-06:00", end: "2027-01-08T18:00:00-06:00" },
      { parent: "B", start: "2027-01-08T18:00:00-06:00", end: "2027-01-15T18:00:00-06:00" },
      { parent: "A", start: "2027-01-15T18:00:00-06:00", end: "2027-01-22T00:00:00-06:00" },
    ]);
  });

  it("summarizes each Parent's elapsed time and percentage once for the whole Calendar", () => {
    const { summary } = resolveCalendar(aFamily(), "current", threeWeeks);

    // A: Jan 1 00:00 - Jan 8 18:00 plus Jan 15 18:00 - Jan 22 00:00 = 14 days; B: 7 days.
    expect(summary.parents.A.elapsedMinutes).toBe(14 * 24 * 60);
    expect(summary.parents.B.elapsedMinutes).toBe(7 * 24 * 60);
    expect(summary.parents.A.elapsedPercent).toBeCloseTo(66.667, 3);
    expect(summary.parents.B.elapsedPercent).toBeCloseTo(33.333, 3);
  });

  it("exports one .ics event per stretch, titled with the Parent's Name or role", () => {
    const { ics } = resolveCalendar(aFamily(), "current", threeWeeks);

    expect(
      icsEvents(ics).map(({ summary, dtstart, dtend }) => ({ summary, dtstart, dtend })),
    ).toEqual([
      {
        summary: "Alex",
        dtstart: "TZID=America/Chicago:20270101T000000",
        dtend: "TZID=America/Chicago:20270108T180000",
      },
      {
        summary: "Parent B",
        dtstart: "TZID=America/Chicago:20270108T180000",
        dtend: "TZID=America/Chicago:20270115T180000",
      },
      {
        summary: "Alex",
        dtstart: "TZID=America/Chicago:20270115T180000",
        dtend: "TZID=America/Chicago:20270122T000000",
      },
    ]);
  });

  it("defines the Calendar's Timezone that the events refer to", () => {
    const { ics } = resolveCalendar(aFamily(), "current", threeWeeks);

    expect(ics).toMatch(/BEGIN:VTIMEZONE\r\nTZID:America\/Chicago\r\n[\s\S]*END:VTIMEZONE/);
  });

  it("lists the Children's Names in each event description", () => {
    const { ics } = resolveCalendar(aFamily(), "current", threeWeeks);

    expect(icsEvents(ics).map((e) => e.description)).toEqual([
      "Sam, Riley",
      "Sam, Riley",
      "Sam, Riley",
    ]);
  });

  it("leaves the description out when no covered Child has a Name", () => {
    const family = aFamily();
    family.children = [{ id: "c1" }, { id: "c2" }];

    const { ics } = resolveCalendar(family, "current", {
      startDate: "2027-01-01",
      endDate: "2027-01-07",
    });

    expect(icsEvents(ics).map((e) => e.description)).toEqual([undefined]);
  });

  it("produces the same .ics text every time the same Calendar is resolved", () => {
    const first = resolveCalendar(aFamily(), "current", threeWeeks).ics;
    const second = resolveCalendar(aFamily(), "current", threeWeeks).ics;

    expect(second).toBe(first);
  });

  it("rejects a Calendar whose Timezone is not an IANA zone, naming the Calendar", () => {
    const family = aFamily();
    family.calendars[0]!.timezone = "Not/AZone";

    expect(() => resolveCalendar(family, "current", threeWeeks)).toThrow(
      /Calendar "Current order".*Timezone "Not\/AZone"/,
    );
  });

  it("rejects an Exchange time that is not a clock time, naming the Calendar", () => {
    const family = aFamily();
    family.calendars[0]!.regularSchedule.exchangeTimes.default = "25:00";

    expect(() => resolveCalendar(family, "current", threeWeeks)).toThrow(
      /Calendar "Current order".*"25:00"/,
    );
  });
});
