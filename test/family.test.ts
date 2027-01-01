import { expect, it } from "vitest";
import { duplicateCalendar, resolveCalendar } from "../src/index.js";
import { aFamily, roundTripFamily } from "./support.js";

const range = { startDate: "2027-01-01", endDate: "2027-01-15" };

it("round trips a Family with independent Calendars sharing Children", async () => {
  const family = aFamily();
  family.parents.push({ id: "p3" });
  family.children[0]!.birthDate = "2020-02-29";
  const original = resolveCalendar(family, "current", range);
  const draft = duplicateCalendar(family, "current", "Proposed");
  expect(draft.name).toBe("Proposed");
  expect(draft.id).not.toEqual("current");
  draft.parentB = "p3";
  draft.regularSchedule!.exchangeTimes.default = "09:30";
  draft.children.pop();
  expect(resolveCalendar(family, "current", range)).toEqual(original);
  const proposed = resolveCalendar(family, draft.id, range);
  expect(proposed.intervals[1]!.start).toContain("09:30");
  const loaded = await roundTripFamily(family);
  expect(loaded).toEqual(family);
  expect(resolveCalendar(loaded, draft.id, range)).toEqual(proposed);
});

it.each([
  [{ parentA: "absent" }, /Current order.*Parent.*absent/],
  [{ parentB: "p1" }, /Current order.*distinct/],
  [{ children: [] }, /Current order.*Child/],
  [{ children: ["unknown"] }, /Current order.*Child.*unknown/],
  [{ name: " " }, /current.*Name/],
] as const)("rejects invalid Calendar %j", (changes, error) => {
  const family = aFamily();
  Object.assign(family.calendars[0]!, changes);
  expect(() => resolveCalendar(family, "current", range)).toThrow(error);
});

it("keeps a valid Calendar usable when a legacy draft has an invalid Exchange time", async () => {
  const family = aFamily();
  const original = resolveCalendar(family, "current", range);
  const draft = duplicateCalendar(family, "current", "Unfinished");
  draft.regularSchedule!.exchangeTimes.default = "25:00";

  const loaded = await roundTripFamily(family);
  expect(resolveCalendar(loaded, "current", range)).toEqual(original);
  expect(() => resolveCalendar(loaded, draft.id, range)).toThrow(/Unfinished.*25:00/);
});
