import { describe, expect, it } from "vitest";
import { resolveCalendar } from "../src/index.js";
import { aFamily, icsEvents } from "./support.js";

describe("Export Range", () => {
  it("clips intervals, elapsed time and events to the same inclusive local dates", () => {
    const { intervals, summary, ics } = resolveCalendar(aFamily(), "current", {
      startDate: "2027-01-08",
      endDate: "2027-01-09",
    });

    expect(intervals).toEqual([
      { parent: "A", start: "2027-01-08T00:00:00-06:00", end: "2027-01-08T18:00:00-06:00" },
      { parent: "B", start: "2027-01-08T18:00:00-06:00", end: "2027-01-10T00:00:00-06:00" },
    ]);
    expect(summary.intervals).toEqual(intervals);
    expect(summary.parents.A).toMatchObject({ elapsedMinutes: 1080, elapsedPercent: 37.5 });
    expect(summary.parents.B).toMatchObject({ elapsedMinutes: 1800, elapsedPercent: 62.5 });
    expect(icsEvents(ics)).toMatchObject([
      {
        dtstart: "TZID=America/Chicago:20270108T000000",
        dtend: "TZID=America/Chicago:20270108T180000",
      },
      {
        dtstart: "TZID=America/Chicago:20270108T180000",
        dtend: "TZID=America/Chicago:20270110T000000",
      },
    ]);
  });

  it("rejects a range beginning before the Regular Schedule and names the Calendar", () => {
    expect(() =>
      resolveCalendar(aFamily(), "current", {
        startDate: "2026-12-31",
        endDate: "2027-01-01",
      }),
    ).toThrow(/Calendar "Current order".*Export Range.*before.*Regular Schedule.*2027-01-01/);
  });

  it("counts each date's closing midnight once, independently of elapsed time", () => {
    const { summary } = resolveCalendar(aFamily(), "current", {
      startDate: "2027-01-07",
      endDate: "2027-01-10",
    });

    // The Friday 18:00 Exchange leaves Thursday's Overnight with A and the next three with B.
    expect(summary.parents.A).toMatchObject({ overnights: 1, overnightPercent: 25 });
    expect(summary.parents.B).toMatchObject({ overnights: 3, overnightPercent: 75 });
  });

  it("credits a final midnight Exchange to the receiving Parent without adding an event", () => {
    const family = aFamily();
    family.calendars[0]!.regularSchedule.exchangeTimes.default = "00:00";
    const { summary, ics } = resolveCalendar(family, "current", {
      startDate: "2027-01-07",
      endDate: "2027-01-07",
    });

    expect(summary.parents.A).toMatchObject({
      elapsedMinutes: 1440,
      overnights: 0,
      overnightPercent: 0,
    });
    expect(summary.parents.B).toMatchObject({
      elapsedMinutes: 0,
      overnights: 1,
      overnightPercent: 100,
    });
    expect(summary.intervals).toEqual([
      { parent: "A", start: "2027-01-07T00:00:00-06:00", end: "2027-01-08T00:00:00-06:00" },
    ]);
    expect(icsEvents(ics)).toMatchObject([
      { summary: "Alex", dtend: "TZID=America/Chicago:20270108T000000" },
    ]);
  });
});
