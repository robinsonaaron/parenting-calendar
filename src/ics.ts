import { createHash } from "node:crypto";
import { timezoneComponent } from "./timezone.js";
import ical from "ical-generator";
import type { Calendar, Family, ParentRole } from "./model.js";
import type { Stretch } from "./stretch.js";

function parentTitle(family: Family, calendar: Calendar, role: ParentRole): string {
  const parentId = role === "A" ? calendar.parentA : calendar.parentB;
  return family.parents.find((p) => p.id === parentId)?.name?.trim() || `Parent ${role}`;
}

function childNames(family: Family, calendar: Calendar): string[] {
  return calendar.children.flatMap((id) => family.children.find((c) => c.id === id)?.name?.trim() || []);
}

export function toIcs(family: Family, calendar: Calendar, stretches: Stretch[]): string {
  const zone = calendar.timezone.toUpperCase() === "UTC" ? undefined : calendar.timezone;
  const titles = { A: parentTitle(family, calendar, "A"), B: parentTitle(family, calendar, "B") };
  const namespace = family.id ?? [family.parents, family.children];
  const icsCalendar = ical({
    name: calendar.name,
    timezone: zone && stretches.length ? {
      name: zone,
      generator: () => timezoneComponent(zone, stretches[0]!.start.toMillis(), stretches.at(-1)!.end.toMillis()),
    } : undefined,
  });
  const names = childNames(family, calendar);
  for (const s of stretches) {
    const startUtc = s.start.toUTC();
    icsCalendar.createEvent({
      id: createHash("sha256")
        .update(JSON.stringify([namespace, calendar.id, startUtc.toMillis()]))
        .digest("base64url") + "@parenting-calendar",
      stamp: calendar.updatedAt ? new Date(calendar.updatedAt) : startUtc,
      start: zone ? s.start : s.start.toJSDate(),
      end: zone ? s.end : s.end.toJSDate(),
      timezone: zone,
      summary: titles[s.parent],
      description: names.length > 0 ? names.join(", ") : null,
    });
  }
  return icsCalendar.toString();
}
