import { expect, it } from "vitest";
import { projectDraft, type CalendarDraft } from "../src/draft.js";
import { resolveCalendar } from "../src/index.js";
import { aFamily } from "./support.js";

const coincident: CalendarDraft = {
  name: "Family calendar",
  timezone: "America/Chicago",
  coverageStart: "2027-01-04",
  rotation: {
    id: "regular-rotation",
    type: "alternating-weeks",
    startingParent: "A",
    anchor: "2027-01-04",
    exchangeTime: "17:00",
  },
};

it("assigns the starting Parent from midnight through the first Exchange when coverage and the pattern start together", () => {
  const projection = projectDraft(coincident, { startDate: "2027-01-04", endDate: "2027-01-11" });

  expect(projection.intervals).toEqual([
    { parent: "A", start: "2027-01-04T00:00:00-06:00", end: "2027-01-11T17:00:00-06:00" },
    { parent: "B", start: "2027-01-11T17:00:00-06:00", end: "2027-01-12T00:00:00-06:00" },
  ]);
  expect(projection.rules).toEqual([{ id: "regular-rotation", type: "alternating-weeks" }]);
  expect(projection.summary?.parents.A.overnights).toBe(7);
  expect(projection.summary?.parents.B.overnights).toBe(1);

  const family = aFamily();
  family.calendars[0]!.regularSchedule = {
    startDate: "2027-01-04",
    startingParent: "A",
    rotation: { type: "alternating-weeks" },
    exchangeTimes: { default: "17:00" },
  };
  expect(resolveCalendar(family, "current", { startDate: "2027-01-04", endDate: "2027-01-11" }).intervals)
    .toEqual(projection.intervals);
});

it("projects the cycle backward when coverage starts before the pattern and assigns no earlier dates", () => {
  const draft: CalendarDraft = {
    ...coincident,
    coverageStart: "2027-01-01",
  };
  const projection = projectDraft(draft, { startDate: "2027-01-01", endDate: "2027-01-11" });

  expect(projection.intervals).toEqual([
    { parent: "B", start: "2027-01-01T00:00:00-06:00", end: "2027-01-04T17:00:00-06:00" },
    { parent: "A", start: "2027-01-04T17:00:00-06:00", end: "2027-01-11T17:00:00-06:00" },
    { parent: "B", start: "2027-01-11T17:00:00-06:00", end: "2027-01-12T00:00:00-06:00" },
  ]);
  expect(projection.intervals[0]!.start.startsWith("2027-01-01")).toBe(true);

  const family = aFamily();
  family.calendars[0]!.regularSchedule = {
    startDate: "2026-12-21",
    startingParent: "A",
    rotation: { type: "alternating-weeks" },
    exchangeTimes: { default: "17:00" },
  };
  expect(resolveCalendar(family, "current", { startDate: "2027-01-01", endDate: "2027-01-11" }).intervals)
    .toEqual(projection.intervals);
});

it("keeps the Rotation phase when coverage starts after the pattern", () => {
  const draft: CalendarDraft = {
    ...coincident,
    coverageStart: "2027-01-08",
  };
  const projection = projectDraft(draft, { startDate: "2027-01-08", endDate: "2027-01-11" });

  expect(projection.intervals).toEqual([
    { parent: "A", start: "2027-01-08T00:00:00-06:00", end: "2027-01-11T17:00:00-06:00" },
    { parent: "B", start: "2027-01-11T17:00:00-06:00", end: "2027-01-12T00:00:00-06:00" },
  ]);

  const family = aFamily();
  const { regularSchedule, ...details } = family.calendars[0]!;
  expect(resolveCalendar({
    ...family,
    calendars: [{
      ...details,
      regularSchedules: [{
        effectiveDate: "2027-01-08",
        rotationAnchor: "2027-01-04",
        startingParent: regularSchedule.startingParent,
        rotation: { type: "alternating-weeks" },
        exchangeTimes: { default: "17:00" },
      }],
    }],
  }, "current", { startDate: "2027-01-08", endDate: "2027-01-11" }).intervals)
    .toEqual(projection.intervals);
});

it("keeps the Exchange time on a backward-projected origin date", () => {
  const draft: CalendarDraft = {
    ...coincident,
    coverageStart: "2026-12-21",
  };
  const projection = projectDraft(draft, { startDate: "2026-12-21", endDate: "2026-12-22" });

  expect(projection.intervals).toEqual([
    { parent: "B", start: "2026-12-21T00:00:00-06:00", end: "2026-12-21T17:00:00-06:00" },
    { parent: "A", start: "2026-12-21T17:00:00-06:00", end: "2026-12-23T00:00:00-06:00" },
  ]);
});

it("returns no intervals or summary for an unassigned draft", () => {
  expect(projectDraft({
    name: "Family calendar",
    timezone: "America/Chicago",
    coverageStart: "2027-01-01",
  }, { startDate: "2027-01-01", endDate: "2027-01-31" })).toEqual({
    intervals: [],
    summary: null,
    rules: [],
  });
});

