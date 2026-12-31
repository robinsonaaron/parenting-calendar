import { CLOCK_TIME, addDays, isLocalDate, localInstant, localMidnight } from "./time.js";
import { holidayWindows } from "./holidays.js";
import { calendarById } from "./family.js";
import { DateTime, IANAZone } from "luxon";
import { toIcs } from "./ics.js";
import { isParentRole } from "./parent.js";
import { exchangeTime, rotationPattern } from "./rotation.js";
import { clip, overlay, singleParentWindow, type Stretch, type Window } from "./stretch.js";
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

function validate(calendar: Calendar, range: ExportRange): void {
  const problems: string[] = [];
  const scheduleStart = calendar.regularSchedule?.startDate;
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
  const exchangeTimeDefault = calendar.regularSchedule?.exchangeTimes?.default;
  if (!CLOCK_TIME.test(exchangeTimeDefault)) {
    problems.push(`Exchange time "${exchangeTimeDefault}" is not a clock time (HH:mm)`);
  }
  if (problems.length > 0) {
    throw new Error(`Calendar "${calendar.name}": ${problems.join("; ")}`);
  }
}

function scheduleStretches(
  schedule: RegularSchedule, label: string, zone: string, range: ExportRange, until: DateTime,
  start = localMidnight(schedule.startDate, zone),
): Stretch[] {
  const { anchor, cycleDays, exchanges, weekendParent } = rotationPattern(schedule, label);
  const { startingParent, exchangeTimes } = schedule;
  const stretches: Stretch[] = [];
  let parent = startingParent;
  const effectiveStart = start;
  // One preceding cycle establishes the Parent at the opening boundary.
  const elapsed = DateTime.fromISO(range.startDate, { zone: "UTC" }).diff(anchor, "days").days;
  const firstCycle = Math.max(0, Math.floor(elapsed / cycleDays) - 1);
  const lastDay = DateTime.fromISO(range.endDate, { zone: "UTC" }).diff(anchor, "days").days + 1;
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
    if (change.at < effectiveStart || change.at > until) continue;
    if (weekendParent) {
      // A weeknight inside a weekend must not cut the weekend short.
      openWeekendParentingTime = Math.max(0, openWeekendParentingTime + (change.parent === weekendParent ? 1 : -1));
      if (openWeekendParentingTime && change.parent !== weekendParent) continue;
    }
    if (change.parent === parent) continue;
    if (change.at > start) stretches.push({ parent, start, end: change.at });
    parent = change.parent;
    start = change.at;
  }
  // Include the final midnight for Overnight credit, then clip before export.
  stretches.push({ parent, start, end: until.plus({ milliseconds: 1 }) });
  return stretches;
}

function seasonalWindows(calendar: Calendar, range: ExportRange, until: DateTime): Window[] {
  const zone = calendar.timezone;
  return (calendar.seasonalSchedules ?? []).map((season, i) => {
    const label = `Calendar "${calendar.name}", Seasonal Schedule "${season.name || i + 1}"`;
    if (!isLocalDate(season.startDate) || !isLocalDate(season.endDate) ||
        !CLOCK_TIME.test(season.exchangeTimes?.default) || !CLOCK_TIME.test(season.startTime ?? "00:00") ||
        !CLOCK_TIME.test(season.endTime ?? "00:00")) throw new Error(`${label}: invalid date or time`);
    const start = localInstant(season.startDate, season.startTime ?? "00:00", zone);
    const end = season.endTime ? localInstant(season.endDate, season.endTime, zone)
      : localMidnight(addDays(season.endDate, 1), zone);
    const last = end < until ? end : until;
    const stretches = scheduleStretches(season, label, zone,
      { ...range, endDate: last.toISODate()! }, last, start);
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
  validate(calendar, range);

  const zone = calendar.timezone;
  const rangeStart = localMidnight(range.startDate, zone);
  const afterLast = addDays(range.endDate, 1);
  const rangeEnd = localMidnight(afterLast, zone);

  const regular = scheduleStretches(calendar.regularSchedule, `Calendar "${calendar.name}"`, zone, range, rangeEnd);
  const seasonal = overlay(regular, seasonalWindows(calendar, range, rangeEnd));
  const holidays = overlay(seasonal, holidayWindows(family, calendar, range));
  const schedule = overlay(holidays, changeWindows(calendar));
  const stretches = clip(schedule, rangeStart, rangeEnd);
  const overnights = countOvernights(schedule, range.startDate, afterLast, zone);
  const summary = summarize(stretches, overnights);

  return {
    intervals: summary.intervals,
    summary,
    ics: toIcs(family, calendar, stretches),
  };
}
