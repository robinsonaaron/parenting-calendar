import { expect, it } from "vitest";
import {
  duplicateCalendar, readFamily, resolveCalendar, reviseRegularSchedule, writeFamily,
  type Calendar,
} from "../src/index.js";
import { aFamily, icsEvents, roundTripFamily, withFamilyFile } from "./support.js";

function weekends(effectiveDate = "2027-02-10") {
  const calendar = aFamily().calendars[0]!;
  calendar.regularSchedule.rotation = {
    type: "alternating-weekends-with-one-weeknight", weekendParent: "B",
    weeknight: { startTime: "17:00", endTime: "20:00" },
    weekendEnd: { time: "15:00" },
  };
  return reviseRegularSchedule(calendar, effectiveDate, ({ rotation }) => {
    if (rotation.type === "alternating-weekends-with-one-weeknight") rotation.weeknight.startTime = "18:00";
  });
}

function resolve(calendar: Calendar, startDate: string, endDate = startDate) {
  return resolveCalendar({ ...aFamily(), calendars: [calendar] }, calendar.id, { startDate, endDate });
}

it("moves Wednesday pickup without changing weekends before, across or after the edit", () => {
  const calendar = weekends();
  const { intervals, summary, ics } = resolve(calendar, "2027-01-29", "2027-02-17");
  expect(intervals.filter(i => i.parent === "B").map(i => [i.start.slice(5, 16), i.end.slice(5, 16)])).toEqual([
    ["01-29T18:00", "01-31T15:00"], ["02-03T17:00", "02-03T20:00"],
    ["02-10T18:00", "02-10T20:00"], ["02-12T18:00", "02-14T15:00"],
    ["02-17T18:00", "02-17T20:00"],
  ]);
  expect(summary.parents.B).toMatchObject({ overnights: 4, elapsedMinutes: 97 * 60 });
  expect(summary.parents.A).toMatchObject({ overnights: 16, elapsedMinutes: (480 - 97) * 60 });
  expect(intervals).toHaveLength(11);
  for (const [i, interval] of intervals.entries()) {
    if (i) expect(interval.start).toBe(intervals[i - 1]!.end);
  }
  const stamp = (iso: string) => "TZID=America/Chicago:" + iso.slice(0, 19).replace(/[-:]/g, "");
  expect(icsEvents(ics).map(e => [e.dtstart, e.dtend])).toEqual(intervals.map(i => [stamp(i.start), stamp(i.end)]));
  for (const [day, minutes] of [["03", 180], ["05", 0], ["10", 120], ["17", 120]] as const) {
    expect(resolve(calendar, "2027-02-" + day).summary.parents.B.elapsedMinutes).toBe(minutes);
  }
});

it("keeps an ongoing weekend continuous at the revision and when opening mid-weekend", () => {
  const calendar = weekends("2027-02-13");
  const { intervals, ics } = resolve(calendar, "2027-02-12", "2027-02-14");
  expect(intervals[1]).toEqual({
    parent: "B", start: "2027-02-12T18:00:00-06:00", end: "2027-02-14T15:00:00-06:00",
  });
  expect(icsEvents(ics)).toHaveLength(3);
  expect(resolve(calendar, "2027-02-13").summary.parents.B).toMatchObject({ overnights: 1, elapsedMinutes: 1440 });
});

it("preserves legacy weekday alignment and allows an explicit restart at closing midnight", () => {
  const calendar = aFamily().calendars[0]!;
  calendar.regularSchedule.rotation = { type: "alternating-weeks", startWeekday: 1 };
  const converted = reviseRegularSchedule(calendar, "2027-01-12", () => {});
  expect(resolve(converted, "2027-01-01", "2027-01-31")).toEqual(resolve(calendar, "2027-01-01", "2027-01-31"));
  const restarted = reviseRegularSchedule(converted, "2027-01-12", draft => {
    draft.rotationAnchor = "2027-01-12";
  });
  expect(restarted.regularSchedules).toHaveLength(2);
  expect(resolve(converted, "2027-01-11").summary.parents.B.overnights).toBe(1);
  const { intervals, summary, ics } = resolve(restarted, "2027-01-11");
  expect(summary.parents.B).toMatchObject({ overnights: 0, elapsedMinutes: 360 });
  expect(intervals).toHaveLength(2);
  expect(icsEvents(ics)).toHaveLength(2);
  expect(resolve(restarted, "2027-01-12").intervals).toMatchObject([{ parent: "A" }]);
});

it("resumes the revised Rotation after layered overrides that cross its effective date", () => {
  const calendar = weekends("2027-02-13");
  calendar.seasonalSchedules = [{
    name: "Break", startDate: "2027-02-12", endDate: "2027-02-13", endTime: "12:00",
    rotation: { type: "alternating-weeks" }, startingParent: "A", exchangeTimes: { default: "12:00" },
  }];
  calendar.holidays = [{
    name: "Holiday", date: { type: "fixed", month: 2, day: 12 }, parent: "B",
    start: { dayOffset: 0, time: "15:00" }, end: { dayOffset: 1, time: "09:00" },
  }];
  calendar.oneTimeChanges = [{ name: "Visit", start: "2027-02-12T22:00", end: "2027-02-13T06:00", parent: "A" }];
  const { intervals } = resolve(calendar, "2027-02-12", "2027-02-17");
  expect(intervals.map(i => [i.parent, i.start.slice(8, 16)])).toEqual([
    ["A", "12T00:00"], ["B", "12T15:00"], ["A", "12T22:00"], ["B", "13T06:00"],
    ["A", "13T09:00"], ["B", "13T12:00"], ["A", "14T15:00"], ["B", "17T18:00"], ["A", "17T20:00"],
  ]);
});

it("inserts an independent revision, preserves future edits and round trips duplicated Calendars", async () => {
  const original = weekends();
  const edited = reviseRegularSchedule(original, "2027-02-03", draft => { draft.exchangeTimes.default = "14:00"; });
  expect(edited.regularSchedules.map(r => [r.effectiveDate, r.rotationAnchor, r.exchangeTimes.default])).toEqual([
    ["2027-01-01", "2027-01-01", "18:00"], ["2027-02-03", "2027-01-01", "14:00"],
    ["2027-02-10", "2027-01-01", "18:00"],
  ]);
  expect(original.regularSchedules).toHaveLength(2);
  const family = { ...aFamily(), calendars: [edited] };
  const copy = duplicateCalendar(family, "current", "Draft");
  copy.regularSchedules![1]!.exchangeTimes.default = "11:00";
  expect(edited.regularSchedules[1]!.exchangeTimes.default).toBe("14:00");
  expect(await roundTripFamily(family)).toEqual(family);
});

it.each([
  [{ effectiveDate: "2027-01-01" }, /duplicate effective date/],
  [{ effectiveDate: "2027-02-29" }, /effective date/],
  [{ rotationAnchor: "2027-13-01" }, /anchor/],
  [{ startingParent: undefined }, /starting Parent/],
  [{ rotation: undefined }, /Rotation/],
  [{ exchangeTimes: undefined }, /Exchange time/],
] as const)("validates future revisions outside the Export Range %j", (changes, problem) => {
  const calendar = weekends();
  Object.assign(calendar.regularSchedules[1]!, changes);
  expect(() => resolve(calendar, "2027-01-01")).toThrow(new RegExp("Current order.*" + problem.source));
});

it("orders revisions by date without mutating the input and rejects missing coverage", () => {
  const calendar = weekends();
  calendar.regularSchedules.reverse();
  expect(resolve(calendar, "2027-02-03").summary.parents.B.elapsedMinutes).toBe(180);
  expect(calendar.regularSchedules[0]!.effectiveDate).toBe("2027-02-10");
  expect(() => resolve(calendar, "2026-12-31")).toThrow(/Current order.*before.*2027-01-01/);
  expect(() => resolve({ ...calendar, regularSchedules: [] }, "2027-01-01")).toThrow(/Current order.*revision/);
});

it("carries a custom Rotation across a revision on the spring DST transition", () => {
  const calendar = aFamily().calendars[0]!;
  calendar.regularSchedule.startDate = "2027-03-13";
  calendar.regularSchedule.rotation = {
    type: "custom", cycleDays: 3,
    exchanges: [{ dayOffset: 0, parent: "B" }, { dayOffset: 1, parent: "A" }],
  };
  const edited = reviseRegularSchedule(calendar, "2027-03-14", draft => {
    draft.exchangeTimes.byWeekday = { 7: "02:30" };
  });
  const { intervals, summary, ics } = resolve(edited, "2027-03-14");
  expect(intervals[0]).toEqual({
    parent: "B", start: "2027-03-14T00:00:00-06:00", end: "2027-03-14T03:00:00-05:00",
  });
  expect(summary.parents.B).toMatchObject({ elapsedMinutes: 120, overnights: 0 });
  expect(summary.parents.A).toMatchObject({ elapsedMinutes: 1260, overnights: 1 });
  expect(icsEvents(ics)[1]!.dtstart).toBe("TZID=America/Chicago:20270314T030000");
});

it("rejects invalid edits without changing the original Calendar", () => {
  const calendar = weekends();
  const original = structuredClone(calendar);
  expect(() => reviseRegularSchedule(calendar, "2026-12-31", () => {})).toThrow(/Current order.*precedes/);
  expect(() => reviseRegularSchedule(calendar, "2027-02-29", () => {})).toThrow(/Current order.*effective date/);
  expect(() => reviseRegularSchedule(calendar, "2027-02-11", draft => {
    draft.exchangeTimes.default = "25:00";
  })).toThrow(/Current order.*25:00/);
  expect(calendar).toEqual(original);
});

it("anchors a Seasonal Schedule copied from a revision to the season's own start date", () => {
  const calendar = reviseRegularSchedule(aFamily().calendars[0]!, "2027-01-08", () => {});
  calendar.seasonalSchedules = [{
    ...calendar.regularSchedules[1]!, name: "Break", startDate: "2027-01-08", endDate: "2027-01-13",
  }];
  const { intervals } = resolve(calendar, "2027-01-08", "2027-01-14");
  expect(intervals).toEqual([
    { parent: "A", start: "2027-01-08T00:00:00-06:00", end: "2027-01-14T00:00:00-06:00" },
    { parent: "B", start: "2027-01-14T00:00:00-06:00", end: "2027-01-15T00:00:00-06:00" },
  ]);
});

it("identifies a missing revision when resolving a sparse history", () => {
  const calendar = weekends();
  delete calendar.regularSchedules[1];
  expect(() => resolve(calendar, "2027-02-12")).toThrow(/Current order.*revision 2.*missing/i);
});

it("rejects sparse revisions before overwriting the last valid Family file", async () => {
  const calendar = weekends();
  const family = { ...aFamily(), calendars: [calendar] };
  await withFamilyFile(async path => {
    await writeFamily(path, family);
    delete calendar.regularSchedules[0];
    await expect(writeFamily(path, family)).rejects.toThrow(/Current order.*revision 1.*missing/i);
    expect((await readFamily(path)).calendars).toEqual([weekends()]);
  });
});
