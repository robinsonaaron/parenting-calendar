import { Temporal } from "@js-temporal/polyfill";
import { DateTime, IANAZone } from "luxon";
import { toIcs } from "./ics.js";
import type {
  Calendar,
  Exchange,
  Weekday,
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
  const requested = Temporal.PlainDateTime.from(`${date}T${time}`);
  const earlier = requested.toZonedDateTime(zone, { disambiguation: "earlier" });
  // In a gap the earlier candidate precedes the jump. Use the jump itself.
  const instant = earlier.toPlainDateTime().equals(requested)
    ? earlier
    : earlier.getTimeZoneTransition("next")!;
  return DateTime.fromMillis(instant.epochMilliseconds, { zone });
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

const presetOffsets = {
  "alternating-weeks": [0, 7],
  "2-2-3": [0, 2, 4, 7, 9, 11],
  "2-2-5-5": [0, 2, 4, 9],
  "5-2-2-5": [0, 5, 7, 9],
};

function rotationPattern(calendar: Calendar) {
  const { rotation, startingParent, startDate, exchangeTimes } = calendar.regularSchedule;
  const error = (detail: string) => new Error(`Calendar "${calendar.name}": invalid Rotation, ${detail}`);
  for (const [day, time] of Object.entries(exchangeTimes.byWeekday ?? {})) {
    if (!/^[1-7]$/.test(day) || !CLOCK_TIME.test(time)) throw error("invalid weekday or time");
  }
  if (startingParent !== "A" && startingParent !== "B") throw error("unknown starting Parent");
  const start = DateTime.fromISO(startDate, { zone: "UTC" });
  if (rotation.type !== "custom") {
    if (!Object.hasOwn(presetOffsets, rotation.type)) throw error("unknown type");
    const weekday = rotation.startWeekday ?? start.weekday;
    if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) throw error("invalid start weekday");
    return {
      anchor: start.plus({ days: (weekday - start.weekday + 7) % 7 }),
      cycleDays: 14,
      exchanges: presetOffsets[rotation.type].map((dayOffset, i): Exchange => ({
        dayOffset,
        parent: i % 2 === 0 ? startingParent : otherParent(startingParent),
      })),
    };
  }
  const { cycleDays, exchanges } = rotation;
  if (!Number.isSafeInteger(cycleDays) || cycleDays < 1) throw error("invalid cycle length");
  if (!Array.isArray(exchanges) || new Set(exchanges.map(e => e.parent)).size !== 2) {
    throw error("Exchanges must assign both Parents");
  }
  for (const { dayOffset, time, parent } of exchanges) {
    if (!Number.isInteger(dayOffset) || dayOffset < 0 || dayOffset >= cycleDays ||
        (time !== undefined && !CLOCK_TIME.test(time)) || (parent !== "A" && parent !== "B")) {
      throw error("invalid Exchange");
    }
  }
  return { anchor: start, cycleDays, exchanges };
}

function regularStretches(calendar: Calendar, range: ExportRange, until: DateTime): Stretch[] {
  const { anchor, cycleDays, exchanges } = rotationPattern(calendar);
  const { startingParent, exchangeTimes, startDate } = calendar.regularSchedule;
  const zone = calendar.timezone;
  const stretches: Stretch[] = [];
  let parent = startingParent;
  let start = localMidnight(startDate, zone);
  // One preceding cycle establishes the Parent at the opening boundary.
  const elapsed = DateTime.fromISO(range.startDate, { zone: "UTC" }).diff(anchor, "days").days;
  const firstCycle = Math.max(0, Math.floor(elapsed / cycleDays) - 1);
  const lastDay = DateTime.fromISO(range.endDate, { zone: "UTC" }).diff(anchor, "days").days + 1;
  for (let day = firstCycle * cycleDays; day <= lastDay; day += cycleDays) {
    const changes = exchanges.filter(e => day + e.dayOffset <= lastDay).map(e => {
      const date = anchor.plus({ days: day + e.dayOffset });
      const time = e.time ?? exchangeTimes.byWeekday?.[date.weekday as Weekday] ?? exchangeTimes.default;
      return { at: localInstant(date.toISODate()!, time, zone), parent: e.parent };
    }).sort((a, b) => a.at.toMillis() - b.at.toMillis());
    for (const change of changes) {
      if (change.at > until || change.parent === parent) continue;
      if (change.at > start) stretches.push({ parent, start, end: change.at });
      parent = change.parent;
      start = change.at;
    }
  }
  // Include the final midnight for Overnight credit, then clip before export.
  stretches.push({ parent, start, end: until.plus({ milliseconds: 1 }) });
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

  const schedule = regularStretches(calendar, range, rangeEnd);
  const stretches = clip(schedule, rangeStart, rangeEnd);
  const overnights = countOvernights(schedule, range.startDate, afterLast, zone);
  const summary = summarize(stretches, overnights);

  return {
    intervals: summary.intervals,
    summary,
    ics: toIcs(family, calendar, stretches),
  };
}
