import { regularRevisions } from "./revisions.js";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import type { Calendar, Family } from "./model.js";

function checkReferences(family: Family, calendar: Calendar): void {
  const { id, name, parentA, parentB, children } = calendar;
  const error = (reason: string) => new Error(`Calendar "${name?.trim() || id}": ${reason}`);
  if (!name?.trim()) throw error("Name is required");
  if (parentA === parentB) throw error("Parent A and Parent B must be distinct");
  for (const parent of [parentA, parentB]) {
    if (!family.parents.some(p => p.id === parent)) throw error(`unknown Parent "${parent}"`);
  }
  if (!Array.isArray(children) || !children.length) throw error("at least one Child is required");
  for (const child of children) {
    if (!family.children.some(c => c.id === child)) throw error(`unknown Child "${child}"`);
  }
}

export function calendarById(family: Family, id: string): Calendar {
  const calendar = family.calendars.find(c => c.id === id);
  if (!calendar) throw new Error(`No Calendar with id "${id}" in the Family`);
  checkReferences(family, calendar);
  return calendar;
}

export function duplicateCalendar(family: Family, id: string, name: string): Calendar {
  const copy = structuredClone(calendarById(family, id));
  if (!name.trim()) throw new Error(`Calendar "${id}": a new Name is required`);
  copy.id = randomUUID();
  copy.name = name;
  delete copy.updatedAt;
  family.calendars.push(copy);
  return copy;
}

function checkFamily(family: Family): void {
  for (const key of ["parents", "children", "calendars"] as const) {
    const items = family?.[key];
    if (!Array.isArray(items)) throw new Error(`Family requires an array of ${key}`);
    const ids = new Set<string>();
    for (const item of items) {
      if (typeof item?.id !== "string" || !item.id.trim() || ids.has(item.id)) {
        throw new Error(`Family ${key} require unique IDs, received "${item?.id}"`);
      }
      ids.add(item.id);
    }
  }
  for (const calendar of family.calendars) {
    checkReferences(family, calendar);
    // Legacy drafts can remain incomplete until the selected Calendar is resolved.
    if (calendar.regularSchedules !== undefined) regularRevisions(calendar);
  }
}

export async function readFamily(path: string): Promise<Family> {
  const family: Family = JSON.parse(await readFile(path, "utf8"));
  checkFamily(family);
  return family;
}

export async function writeFamily(path: string, family: Family): Promise<void> {
  checkFamily(family);
  await writeFile(path, JSON.stringify(family, null, 2) + "\n", "utf8");
}
