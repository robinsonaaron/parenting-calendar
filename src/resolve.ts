import { DateTime, IANAZone } from "luxon";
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

const otherParent = (role: ParentRole): ParentRole => (role === "A" ? "B" : "A");

const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function localInstant(date: LocalDate, time: LocalTime, zone: string): DateTime {
  return DateTime.fromISO(`${date}T${time}`, { zone });
}

function localMidnight(date: LocalDate, zone: string): DateTime {
  return localInstant(date, "00:00", zone);
}

function addDays(date: LocalDate, days: number): LocalDate {
  return DateTime.fromISO(date, { zone: "UTC" }).plus({ days }).toISODate()!;
}

function isLocalDate(date: LocalDate): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && DateTime.fromISO(date, { zone: "UTC" }).isValid;
}

function validate(calendar: Calendar, range: ExportRange): void {
  const problems: string[] = [];
  const scheduleStart = calendar.regularSchedule.startDate;
  if (!isLocalDate(scheduleStart)) {
    problems.push(`Invalid Regular Schedule start date "${scheduleStart}"`);
  } else if (!isLocalDate(range.startDate) || !isLocalDate(range.endDate)) {
    problems.push(`Invalid Export Range dates "${range.startDate}" through "${range.endDate}"`);
  } else if (range.endDate < range.startDate) {
    problems.push("Export Range ends before it starts");
  } else if (range.startDate < scheduleStart) {
    problems.push(`Export Range starts before the Regular Schedule on ${scheduleStart}`);
  }
  if (/^[+-]/.test(calendar.timezone) || !IANAZone.isValidZone(calendar.timezone)) {
    problems.push(`Timezone "${calendar.timezone}" is not an IANA timezone`);
  }
  const exchangeTime = calendar.regularSchedule.exchangeTimes.default;
  if (!CLOCK_TIME.test(exchangeTime)) {
    problems.push(`Exchange time "${exchangeTime}" is not a clock time (HH:mm)`);
  }
  if (problems.length > 0) {
    throw new Error(`Calendar "${calendar.name}": ${problems.join("; ")}`);
  }
}

/** Include the stretch owning the closing midnight for the final Overnight. */
function regularStretches(calendar: Calendar, until: DateTime): Stretch[] {
  const { startDate, startingParent, exchangeTimes } = calendar.regularSchedule;
  const zone = calendar.timezone;
  const stretches: Stretch[] = [];
  let parent = startingParent;
  let start = localMidnight(startDate, zone);
  for (let week = 1; start <= until; week++) {
    const exchange = localInstant(addDays(startDate, 7 * week), exchangeTimes.default, zone);
    stretches.push({ parent, start, end: exchange });
    parent = otherParent(parent);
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

const toIsoInstant = (instant: DateTime) => instant.toISO({ suppressMilliseconds: true })!;

function countOvernights(
  stretches: Stretch[],
  startDate: LocalDate,
  afterLast: LocalDate,
  zone: string,
) {
  const counts = { A: 0, B: 0 };
  let index = 0;
  let date = startDate;
  while (date !== afterLast) {
    date = addDays(date, 1);
    const midnight = localMidnight(date, zone);
    while (stretches[index]!.end <= midnight) index++;
    counts[stretches[index]!.parent]++;
  }
  return counts;
}

function summarize(stretches: Stretch[], overnights: Record<ParentRole, number>): Summary {
  const minutes: Record<ParentRole, number> = { A: 0, B: 0 };
  for (const s of stretches) minutes[s.parent] += s.end.diff(s.start, "minutes").minutes;
  const total = minutes.A + minutes.B;
  const nights = overnights.A + overnights.B;
  const parentSummary = (role: ParentRole): ParentSummary => ({
    elapsedMinutes: minutes[role],
    elapsedPercent: total === 0 ? 0 : (minutes[role] / total) * 100,
    overnights: overnights[role],
    overnightPercent: (overnights[role] / nights) * 100,
  });
  const intervals: ParentingTimeInterval[] = stretches.map((s) => ({
    parent: s.parent,
    start: toIsoInstant(s.start),
    end: toIsoInstant(s.end),
  }));
  return { intervals, parents: { A: parentSummary("A"), B: parentSummary("B") } };
}

export function resolveCalendar(family: Family, calendarId: string, range: ExportRange): Resolution {
  const calendar = family.calendars.find((c) => c.id === calendarId);
  if (!calendar) throw new Error(`No Calendar with id "${calendarId}" in the Family`);
  validate(calendar, range);

  const zone = calendar.timezone;
  const rangeStart = localMidnight(range.startDate, zone);
  const afterLast = addDays(range.endDate, 1);
  const rangeEnd = localMidnight(afterLast, zone);

  const schedule = regularStretches(calendar, rangeEnd);
  const stretches = clip(schedule, rangeStart, rangeEnd);
  const overnights = countOvernights(schedule, range.startDate, afterLast, zone);
  const summary = summarize(stretches, overnights);

  return {
    intervals: summary.intervals,
    summary,
    ics: toIcs(family, calendar, stretches),
  };
}
