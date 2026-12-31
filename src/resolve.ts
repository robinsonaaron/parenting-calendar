import { DateTime } from "luxon";
import { toIcs } from "./ics.js";
import type {
  Calendar,
  ExportRange,
  Family,
  LocalDate,
  LocalTime,
  ParentRole,
  ParentSummary,
  ParentingTimeInterval,
  Resolution,
  Summary,
} from "./model.js";

/** A continuous stretch with one Parent: includes `start`, excludes `end`. */
export interface Stretch {
  parent: ParentRole;
  start: DateTime;
  end: DateTime;
}

const other = (role: ParentRole): ParentRole => (role === "A" ? "B" : "A");

function localInstant(date: LocalDate, time: LocalTime, zone: string): DateTime {
  return DateTime.fromISO(`${date}T${time}`, { zone });
}

function addDays(date: LocalDate, days: number): LocalDate {
  return DateTime.fromISO(date, { zone: "UTC" }).plus({ days }).toISODate()!;
}

/** Back-to-back stretches of the Regular Schedule from its start until `until`. */
function regularStretches(calendar: Calendar, until: DateTime): Stretch[] {
  const { startDate, startingParent, exchangeTimes } = calendar.regularSchedule;
  const zone = calendar.timezone;
  const stretches: Stretch[] = [];
  let parent = startingParent;
  let start = localInstant(startDate, "00:00", zone);
  for (let week = 1; start < until; week++) {
    const exchange = localInstant(addDays(startDate, 7 * week), exchangeTimes.default, zone);
    stretches.push({ parent, start, end: exchange });
    parent = other(parent);
    start = exchange;
  }
  return stretches;
}

function clip(stretches: Stretch[], from: DateTime, to: DateTime): Stretch[] {
  return stretches
    .map((s) => ({
      parent: s.parent,
      start: s.start < from ? from : s.start,
      end: s.end > to ? to : s.end,
    }))
    .filter((s) => s.start < s.end);
}

const format = (instant: DateTime) => instant.toISO({ suppressMilliseconds: true })!;

function summarize(stretches: Stretch[]): Summary {
  const minutes: Record<ParentRole, number> = { A: 0, B: 0 };
  for (const s of stretches) minutes[s.parent] += s.end.diff(s.start, "minutes").minutes;
  const total = minutes.A + minutes.B;
  const parentSummary = (role: ParentRole): ParentSummary => ({
    elapsedMinutes: minutes[role],
    elapsedPercent: total === 0 ? 0 : (minutes[role] / total) * 100,
  });
  return { parents: { A: parentSummary("A"), B: parentSummary("B") } };
}

export function resolveCalendar(family: Family, calendarId: string, range: ExportRange): Resolution {
  const calendar = family.calendars.find((c) => c.id === calendarId);
  if (!calendar) throw new Error(`No Calendar with id "${calendarId}" in the Family`);

  const zone = calendar.timezone;
  const rangeStart = localInstant(range.startDate, "00:00", zone);
  const rangeEnd = localInstant(addDays(range.endDate, 1), "00:00", zone);

  const stretches = clip(regularStretches(calendar, rangeEnd), rangeStart, rangeEnd);
  const intervals: ParentingTimeInterval[] = stretches.map((s) => ({
    parent: s.parent,
    start: format(s.start),
    end: format(s.end),
  }));

  return {
    intervals,
    summary: summarize(stretches),
    ics: toIcs(family, calendar, stretches),
  };
}
