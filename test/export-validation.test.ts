import { describe, expect, it } from "vitest";
import { resolveCalendar } from "../src/index.js";
import { aFamily, icsEvents } from "./support.js";

const range = { startDate: "2027-01-01", endDate: "2027-12-31" };

describe("Calendar export", () => {
  it.each(["Europe/Kyiv", "US/Central", "Asia/Almaty"])("defines %s from current rules", zone => {
    const family = aFamily();
    family.calendars[0]!.timezone = zone;
    const { ics } = resolveCalendar(family, "current", range);
    expect(ics).toContain("TZID:" + zone + "\r\n");
    if (zone === "Asia/Almaty") expect(ics).toContain("TZOFFSETTO:+0500");
    else expect(ics).toContain("BEGIN:DAYLIGHT");
  });

  it("exports UTC as absolute instants and skips blank Names", () => {
    const family = aFamily();
    family.calendars[0]!.timezone = "UTC";
    family.parents[0]!.name = " ";
    family.children[0]!.name = "";
    expect(icsEvents(resolveCalendar(family, "current", range).ics)[0]).toMatchObject({
      dtstart: "20270101T000000Z", summary: "Parent A", description: "Riley",
    });
  });

  it("rejects numeric offsets", () => {
    const family = aFamily();
    family.calendars[0]!.timezone = "+05:00";
    expect(() => resolveCalendar(family, "current", range)).toThrow(/Current order.*Timezone/);
  });

  it("scopes safe event IDs to a Family and records revisions", () => {
    const family = aFamily();
    const calendar = family.calendars[0]!;
    calendar.id = "one, two";
    calendar.updatedAt = "2026-01-01T01:00:00Z";
    const uid = (id: string) => {
      const { ics } = resolveCalendar({ ...family, id }, calendar.id, range);
      expect(ics).toContain("DTSTAMP:20260101T010000Z");
      return /^UID:(.+)$/m.exec(ics)![1];
    };
    expect(uid("first")).not.toContain(",");
    expect(uid("first")).not.toEqual(uid("second"));
  });
  it.each([
    ["2027-01-33", "2027-02-10"],
    ["2027-01-01", "2027-02-29"],
    ["2027-01-03", "2027-01-02"],
  ])("rejects invalid Export Range %s through %s", (startDate, endDate) => {
    expect(() => resolveCalendar(aFamily(), "current", { startDate, endDate })).toThrow(
      /Calendar "Current order".*Export Range/,
    );
  });

  it("rejects an invalid Regular Schedule start date before computing the range", () => {
    const family = aFamily();
    family.calendars[0]!.regularSchedule.startDate = "2026-02-29";
    expect(() =>
      resolveCalendar(family, "current", { startDate: "2027-01-01", endDate: "2027-01-01" }),
    ).toThrow(/Calendar "Current order".*Regular Schedule.*2026-02-29/);
  });

});

it.each([
  [{ seasonalSchedules: [{ name: "Break", startDate: "2027-01-01", endDate: "2027-01-05" }] }, /Seasonal Schedule.*Break/],
  [{ holidays: [{ name: 42 }] }, /Holiday.*42/],
  [{ oneTimeChanges: [{ name: "Delay", parent: "B", start: "2027-01-01T08:00" }] }, /One-Time Change.*Delay/],
])("identifies incomplete JSON overrides %j", (input, error) => {
  const family = aFamily();
  Object.assign(family.calendars[0]!, input);
  expect(() => resolveCalendar(family, "current", range)).toThrow(error);
});
