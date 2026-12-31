import { CLOCK_TIME, addDays, isLocalDate, localInstant, localMidnight } from "./time.js";
import { holidayWindows } from "./holidays.js";
import { DateTime, IANAZone } from "luxon";
import { toIcs } from "./ics.js";
import type {
  Calendar,
  Exchange,
  Weekday,
  WeekendRotation,
  ExchangeTimes,
  ExportRange,
  Family,
  LocalDate,
  ParentRole,
  ParentSummary,
  ParentingTimeInterval,
  Resolution,
  RegularSchedule,
  Summary,
} from "./model.js";

/** A continuous stretch with one Parent: includes `start`, excludes `end`. */
export interface Stretch {
  parent: ParentRole;
  start: DateTime;
  end: DateTime;
}

const otherParent = (role: ParentRole): ParentRole => (role === "A" ? "B" : "A");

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
  const exchangeTime = calendar.regularSchedule?.exchangeTimes?.default;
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

function exchangeTime(times: ExchangeTimes, weekday: Weekday, explicit?: string) {
  return explicit ?? times.byWeekday?.[weekday] ?? times.default;
}

function weekendExchanges(
  rotation: WeekendRotation, weekday: number, times: ExchangeTimes, error: (detail: string) => Error,
): Exchange[] {
  const { weekendParent, firstWeekend = 1 } = rotation;
  if (!["A", "B"].includes(weekendParent) || ![1, 2].includes(firstWeekend)) {
    throw error("invalid weekend Parent or week");
  }
  const dayOffset = (day: Weekday) => {
    if (!Number.isInteger(day) || day < 1 || day > 7) throw error("invalid weekday");
    return (day - weekday + 7) % 7;
  };
  const first = rotation.weekendStart?.weekday ?? 5;
  const last = rotation.weekendEnd?.weekday ?? 7;
  const day = dayOffset(first) + (firstWeekend - 1) * 7;
  const duration = (dayOffset(last) - dayOffset(first) + 7) % 7;
  const start = exchangeTime(times, first, rotation.weekendStart?.time);
  const end = exchangeTime(times, last, rotation.weekendEnd?.time);
  const windows = [{ day, start, end, duration }];
  if (rotation.type === "alternating-weekends-with-one-weeknight") {
    if (!rotation.weeknight) throw error("missing weeknight");
    const { weekday = 3, startTime, endTime } = rotation.weeknight;
    for (const week of [0, 7]) {
      windows.push({ day: week + dayOffset(weekday), start: startTime, end: endTime,
        duration: endTime < startTime ? 1 : 0 });
    }
  }

  // Keep an end beyond day 13 attached to the visit that actually started it.
  return windows.flatMap(({ day, start, end, duration }) => {
    if (!CLOCK_TIME.test(start) || !CLOCK_TIME.test(end) || (!duration && end <= start)) {
      throw error("invalid weekend or weeknight times");
    }
    return [
      { dayOffset: day, time: start, parent: weekendParent },
      { dayOffset: day + duration, time: end, parent: otherParent(weekendParent) },
    ];
  });
}

function rotationPattern(schedule: RegularSchedule, label: string) {
  const { rotation, startingParent, startDate, exchangeTimes } = schedule;
  const error = (detail: string) => new Error(`${label}: invalid Rotation, ${detail}`);
  for (const [day, time] of Object.entries(exchangeTimes.byWeekday ?? {})) {
    if (!/^[1-7]$/.test(day) || !CLOCK_TIME.test(time)) throw error("invalid weekday or time");
  }
  if (startingParent !== "A" && startingParent !== "B") throw error("unknown starting Parent");
  const start = DateTime.fromISO(startDate, { zone: "UTC" });
  if (!rotation) throw error("missing type");
  if (rotation.type !== "custom") {
    const weekday = rotation.startWeekday ?? start.weekday;
    if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) throw error("invalid start weekday");
    const anchor = start.plus({ days: (weekday - start.weekday + 7) % 7 });
    if (rotation.type === "alternating-weekends" || rotation.type === "alternating-weekends-with-one-weeknight") {
      if (rotation.weekendParent === startingParent) {
        throw error("starting Parent must be the Parent outside the weekend visits");
      }
      return { anchor, cycleDays: 14, weekendParent: rotation.weekendParent,
        exchanges: weekendExchanges(rotation, weekday, exchangeTimes, error) };
    }
    if (!Object.hasOwn(presetOffsets, rotation.type)) throw error("unknown type");
    return {
      anchor,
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
  let visits = 0;
  for (const change of changes.sort((a, b) => a.at.toMillis() - b.at.toMillis())) {
    if (change.at < effectiveStart || change.at > until) continue;
    if (weekendParent) {
      // A weeknight inside a weekend must not cut the weekend short.
      visits = Math.max(0, visits + (change.parent === weekendParent ? 1 : -1));
      if (visits && change.parent !== weekendParent) continue;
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

function clip(stretches: Stretch[], from: DateTime, to: DateTime): Stretch[] {
  return stretches
    .map((s) => ({
      parent: s.parent,
      start: s.start < from ? from : s.start,
      end: s.end > to ? to : s.end,
    }))
    .filter((s) => s.start < s.end);
}

interface Window {
  label: string;
  start: DateTime;
  end: DateTime;
  stretches: Stretch[];
}

function overlay(base: Stretch[], windows: Window[]): Stretch[] {
  const result: Stretch[] = [];
  let cursor = base[0]!.start;
  const limit = base.at(-1)!.end;
  let previous: Window | undefined;
  for (const window of windows.sort((a, b) => a.start.toMillis() - b.start.toMillis())) {
    if (window.end <= window.start) throw new Error(`${window.label}: end must follow start`);
    if (previous && window.start < previous.end) {
      throw new Error(`${previous.label} overlaps ${window.label}`);
    }
    previous = window;
    if (window.end <= cursor || window.start >= limit) continue;
    result.push(...clip(base, cursor, window.start));
    result.push(...clip(window.stretches, window.start < cursor ? cursor : window.start,
      window.end > limit ? limit : window.end));
    cursor = window.end;
  }
  result.push(...clip(base, cursor, limit));
  const merged: Stretch[] = [];
  for (const stretch of result) {
    const last = merged.at(-1);
    if (last?.parent === stretch.parent) last.end = stretch.end;
    else merged.push(stretch);
  }
  return merged;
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
    if (parent !== "A" && parent !== "B") throw new Error(`${label}: unknown Parent`);
    const stretch = { parent, start: instant(change.start), end: instant(change.end) };
    return { label, ...stretch, stretches: [stretch] };
  });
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
