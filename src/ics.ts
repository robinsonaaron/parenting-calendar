import { getVtimezoneComponent } from "@touch4it/ical-timezones";
import ical from "ical-generator";
import type { Calendar, Family, ParentRole } from "./model.js";
import type { Stretch } from "./resolve.js";

function parentTitle(family: Family, calendar: Calendar, role: ParentRole): string {
  const parentId = role === "A" ? calendar.parentA : calendar.parentB;
  return family.parents.find((p) => p.id === parentId)?.name ?? `Parent ${role}`;
}

function childNames(family: Family, calendar: Calendar): string[] {
  return calendar.children.flatMap((id) => family.children.find((c) => c.id === id)?.name ?? []);
}

export function toIcs(family: Family, calendar: Calendar, stretches: Stretch[]): string {
  const icsCalendar = ical({
    name: calendar.name,
    timezone: { name: calendar.timezone, generator: getVtimezoneComponent },
  });
  const names = childNames(family, calendar);
  for (const s of stretches) {
    const startUtc = s.start.toUTC();
    icsCalendar.createEvent({
      // Same input must give the same file, and re-importing it must update events rather than
      // duplicate them, so the UID and DTSTAMP derive from the stretch instead of randomness or now.
      id: `${calendar.id}-${startUtc.toFormat("yyyyMMdd'T'HHmmss'Z'")}@parenting-calendar`,
      stamp: startUtc,
      start: s.start,
      end: s.end,
      timezone: calendar.timezone,
      summary: parentTitle(family, calendar, s.parent),
      description: names.length > 0 ? names.join(", ") : null,
    });
  }
  return icsCalendar.toString();
}
