import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { duplicateCalendar, readFamily, resolveCalendar, writeFamily } from "../src/index.js";
import { aFamily } from "./support.js";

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
  draft.regularSchedule.exchangeTimes.default = "09:30";
  draft.children.pop();
  expect(resolveCalendar(family, "current", range)).toEqual(original);
  const proposed = resolveCalendar(family, draft.id, range);
  expect(proposed.intervals[1]!.start).toContain("09:30");
  const folder = await mkdtemp(join(tmpdir(), "family-"));
  try {
    const file = join(folder, "family.json");
    await writeFamily(file, family);
    const loaded = await readFamily(file);
    expect(loaded).toEqual(family);
    expect(resolveCalendar(loaded, draft.id, range)).toEqual(proposed);
  } finally {
    await rm(folder, { recursive: true });
  }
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
