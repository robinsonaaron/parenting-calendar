import { CLOCK_TIME, addDays, isLocalDate, localInstant, localMidnight } from "./time.js";
import { holidayWindows } from "./holidays.js";
import { regularRevisions } from "./revisions.js";
import { calendarById } from "./family.js";
import { DateTime, IANAZone } from "luxon";
import { toIcs } from "./ics.js";
import { isParentRole } from "./parent.js";
import { exchangeTime, rotationPattern } from "./rotation.js";
import { clip, intersection, overlay, singleParentWindow, type Bounds, type Stretch, type Window } from "./stretch.js";
import { countOvernights, summarize } from "./summary.js";
import type {
  Calendar,
  ExportRange,
  Family,
  ParentRole,
  RegularSchedule,
  Resolution,
  Weekday,
} from "./model.js";

function validate(calendar: Calendar, range: ExportRange, scheduleStart: string): void {
  const problems: string[] = [];
  if (!isLocalDate(range.startDate) || !isLocalDate(range.endDate)) {
    problems.push(`Invalid Export Range dates "${range.startDate}" through "${range.endDate}"`);
  } else if (range.endDate < range.startDate) {
    problems.push("Export Range ends before it starts");
  } else if (range.startDate < scheduleStart) {
    problems.push(`Export Range starts before the Regular Schedule on ${scheduleStart}`);
  }
  if (/^[+-]/.test(calendar.timezone) || !IANAZone.isValidZone(calendar.timezone)) {
    problems.push(`Timezone "${calendar.timezone}" is not an IANA timezone`);
  }
  if (problems.length > 0) {
    throw new Error(`Calendar "${calendar.name}": ${problems.join("; ")}`);
  }
}

function scheduleStretches(
  schedule: Pick<RegularSchedule, "startingParent" | "exchangeTimes">,
  pattern: ReturnType<typeof rotationPattern>, zone: string,
  { start, end }: Bounds, seasonStart?: DateTime,
): Stretch[] {
  if (start >= end) return [];
  const { anchor, cycleDays, exchanges, weekendParent } = pattern;
  const { startingParent, exchangeTimes } = schedule;
  const stretches: Stretch[] = [];
  let parent = startingParent;
  // One preceding cycle establishes the Parent at the opening boundary.
  const elapsed = DateTime.fromISO(start.toISODate()!, { zone: "UTC" }).diff(anchor, "days").days;
  const firstCycle = Math.max(0, Math.floor(elapsed / cycleDays) - 1);
  const lastDay = DateTime.fromISO(end.toISODate()!, { zone: "UTC" }).diff(anchor, "days").days;
  const changes: { at: DateTime; parent: ParentRole }[] = [];
  for (let day = firstCycle * cycleDays; day <= lastDay; day += cycleDays) {
    for (const exchange of exchanges) {
      if (day + exchange.dayOffset > lastDay) continue;
      const date = anchor.plus({ days: day + exchange.dayOffset });
      const time = exchangeTime(exchangeTimes, date.weekday as Weekday, exchange.time);
      changes.push({ at: localInstant(date.toISODate()!, time, zone), parent: exchange.parent });
    }
  }
  let openWeekendParentingTime = 0;
  for (const change of changes.sort((a, b) => a.at.toMillis() - b.at.toMillis())) {
    if ((seasonStart && change.at < seasonStart) || change.at >= end) continue;
    if (weekendParent) {
      // A weeknight inside a weekend must not cut the weekend short.
      openWeekendParentingTime = Math.max(0, openWeekendParentingTime + (change.parent === weekendParent ? 1 : -1));
      if (openWeekendParentingTime && change.parent !== weekendParent) continue;
    }
    if (change.parent === parent) continue;
    if (change.at > start) {
      stretches.push({ parent, start, end: change.at });
      start = change.at;
    }
    parent = change.parent;
  }
  stretches.push({ parent, start, end });
  return stretches;
}

function regularStretches(
  revisions: ReturnType<typeof regularRevisions>, zone: string, bounds: Bounds,
): Stretch[] {
  const result: Stretch[] = [];
  for (const [i, { revision, pattern }] of revisions.entries()) {
    const next = revisions[i + 1]?.revision.effectiveDate;
    const end = next ? localMidnight(next, zone) : bounds.end;
    if (end <= bounds.start) continue;
    const start = localMidnight(revision.effectiveDate, zone);
    if (start >= bounds.end) break;
    result.push(...scheduleStretches(revision, pattern, zone, intersection({ start, end }, bounds)));
  }
  return result;
}

function seasonalWindows(calendar: Calendar, bounds: Bounds): Window[] {
  const zone = calendar.timezone;
  return (calendar.seasonalSchedules ?? []).map((season, i) => {
    const label = `Calendar "${calendar.name}", Seasonal Schedule "${season.name || i + 1}"`;
    if (!isLocalDate(season.startDate) || !isLocalDate(season.endDate) ||
        !CLOCK_TIME.test(season.exchangeTimes?.default) || !CLOCK_TIME.test(season.startTime ?? "00:00") ||
        !CLOCK_TIME.test(season.endTime ?? "00:00")) throw new Error(`${label}: invalid date or time`);
    const start = localInstant(season.startDate, season.startTime ?? "00:00", zone);
    const end = season.endTime ? localInstant(season.endDate, season.endTime, zone)
      : localMidnight(addDays(season.endDate, 1), zone);
    const pattern = rotationPattern(season, season.startDate, label);
    const stretches = scheduleStretches(season, pattern, zone, intersection({ start, end }, bounds), start);
    return { label, start, end, stretches };
  });
}

function changeWindows(calendar: Calendar): Window[] {
  return (calendar.oneTimeChanges ?? []).map((change, i) => {
    const label = `Calendar "${calendar.name}", One-Time Change "${change.name || i + 1}"`;
    function instant(value: string) {
      if (typeof value !== "string") throw new Error(`${label}: missing date and time`);
      const [date, time, ...rest] = value.split("T");
      if (!date || !time || rest.length || !isLocalDate(date) || !CLOCK_TIME.test(time)) {
        throw new Error(`${label}: invalid local date and time "${value}"`);
      }
      return localInstant(date, time, calendar.timezone);
    }
    const { parent } = change;
    if (!isParentRole(parent)) throw new Error(`${label}: unknown Parent`);
    return singleParentWindow(label, { parent, start: instant(change.start), end: instant(change.end) });
  });
}

export function resolveCalendar(family: Family, calendarId: string, range: ExportRange): Resolution {
  const calendar = calendarById(family, calendarId);
  const revisions = regularRevisions(calendar);
  validate(calendar, range, revisions[0]!.revision.effectiveDate);

  const zone = calendar.timezone;
  const rangeStart = localMidnight(range.startDate, zone);
  const afterLast = addDays(range.endDate, 1);
  const rangeEnd = localMidnight(afterLast, zone);

  // Include closing midnight for Overnight credit, then clip it out of the export.
  const bounds = { start: rangeStart, end: rangeEnd.plus({ milliseconds: 1 }) };
  const regular = regularStretches(revisions, zone, bounds);
  const seasonal = overlay(regular, seasonalWindows(calendar, bounds));
  const holidays = overlay(seasonal, holidayWindows(family, calendar, range));
  const schedule = overlay(holidays, changeWindows(calendar));
  const stretches = clip(schedule, { start: rangeStart, end: rangeEnd });
  const overnights = countOvernights(schedule, range.startDate, afterLast, zone);
  const summary = summarize(stretches, overnights);

  return {
    intervals: summary.intervals,
    summary,
    ics: toIcs(family, calendar, stretches),
  };
}
