import { DateTime } from "luxon";
import type { Calendar, ExportRange, Family, HolidayDate } from "./model.js";
import { CLOCK_TIME, addDays, isLocalDate, localInstant, localMidnight } from "./time.js";
import { isParentRole } from "./parent.js";
import { singleParentWindow } from "./stretch.js";

// Gregorian Easter, Meeus/Jones/Butcher algorithm.
function easter(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const value = h + l - 7 * m + 114;
  return DateTime.utc(year, Math.floor(value / 31), value % 31 + 1).toISODate()!;
}

function holidayDate(rule: HolidayDate, year: number, label: string, family: Family, calendar: Calendar): string | undefined {
  function nth(month: number, weekday: number, week: number) {
    const first = DateTime.utc(year, month, 1);
    return first.plus({ days: (weekday - first.weekday + 7) % 7 + 7 * (week - 1) }).toISODate()!;
  }
  const fixed = (month: number, day: number) => DateTime.utc(year, month, day).toISODate()!;
  switch (rule.type) {
    case "thanksgiving-day": return nth(11, 4, 4);
    case "thanksgiving-weekend": return addDays(nth(11, 4, 4), 1);
    case "christmas-eve": return fixed(12, 24);
    case "christmas-day": return fixed(12, 25);
    case "new-years-eve": return fixed(12, 31);
    case "new-years-day": return fixed(1, 1);
    case "mothers-day": return nth(5, 7, 2);
    case "fathers-day": return nth(6, 7, 3);
    case "memorial-day": return addDays(nth(6, 1, 1), -7);
    case "independence-day": return fixed(7, 4);
    case "labor-day": return nth(9, 1, 1);
    case "halloween": return fixed(10, 31);
    case "easter": return easter(year);
    case "birthday": {
      const birth = family.children.find(c => c.id === rule.childId)?.birthDate;
      if (!calendar.children.includes(rule.childId) || !birth || !isLocalDate(birth)) {
        throw new Error(`${label}: expected a covered Child with a birth date for "${rule.childId}"`);
      }
      return DateTime.fromISO(birth, { zone: "UTC" }).set({ year }).toISODate()!;
    }
  }
  if (rule.type === "per-year" || rule.type === "spring-break") {
    const date = rule.dates?.[year];
    if (date === undefined) return undefined;
    if (!isLocalDate(date) || Number(date.slice(0, 4)) !== year) {
      throw new Error(`${label}: invalid date for ${year}`);
    }
    return date;
  }
  if (rule.type !== "fixed" || !Number.isInteger(rule.month) || !Number.isInteger(rule.day)) {
    throw new Error(`${label}: invalid Holiday date`);
  }
  const date = DateTime.utc(year, rule.month, rule.day);
  if (!date.isValid) throw new Error(`${label}: invalid date for ${year}`);
  return date.toISODate()!;
}

export function holidayWindows(family: Family, calendar: Calendar, range: ExportRange) {
  const from = DateTime.fromISO(range.startDate, { zone: "UTC" });
  const to = DateTime.fromISO(range.endDate, { zone: "UTC" });
  const afterLast = addDays(range.endDate, 1);
  const opening = localMidnight(range.startDate, calendar.timezone);
  const closing = localMidnight(afterLast, calendar.timezone);
  return (calendar.holidays ?? []).flatMap((holiday, index) => {
    const label = `Calendar "${calendar.name}", Holiday "${holiday.name || index + 1}"`;
    const { start, end, parent } = holiday;
    if (typeof holiday.name !== "string" || !holiday.name.trim() || !holiday.date ||
        ![start, end].every(b => Number.isSafeInteger(b?.dayOffset) && CLOCK_TIME.test(b.time)) ||
        start.dayOffset > end.dayOffset || (start.dayOffset === end.dayOffset && start.time >= end.time) ||
        !(typeof parent === "string" ? [parent] : [parent?.odd, parent?.even]).every(isParentRole)) {
      throw new Error(`${label}: invalid Name, window or Parent`);
    }
    // An end at opening midnight is excluded. A start at closing midnight counts
    // for the final Overnight. Compare instants because clocks can skip midnight.
    const endsAtOpening = localInstant(range.startDate, end.time, calendar.timezone).equals(opening);
    const startsAtClosing = localInstant(afterLast, start.time, calendar.timezone).equals(closing);
    const first = from.plus({ days: (endsAtOpening ? 1 : 0) - end.dayOffset });
    const last = to.plus({ days: (startsAtClosing ? 1 : 0) - start.dayOffset });
    if (!first.isValid || !last.isValid) throw new Error(`${label}: invalid offsets`);
    const windows = [];
    for (let year = Math.min(first.year, from.year); year <= Math.max(last.year, to.year); year++) {
      const exported = year >= from.year && year <= to.year;
      if (!exported && (year < first.year || year > last.year)) continue;
      if (holiday.date.type === "fixed" && holiday.date.month === 2 && holiday.date.day === 29 &&
          !DateTime.utc(year).isInLeapYear) continue;
      const date = holidayDate(holiday.date, year, label, family, calendar);
      if (!date) throw new Error(`${label}: missing date for ${year}`);
      const startDay = addDays(date, start.dayOffset);
      const endDay = addDays(date, end.dayOffset);
      if (!exported && (endDay < range.startDate || startDay > afterLast)) continue;
      windows.push(singleParentWindow(label, {
        start: localInstant(startDay, start.time, calendar.timezone),
        end: localInstant(endDay, end.time, calendar.timezone),
        parent: typeof parent === "string" ? parent : year % 2 ? parent.odd : parent.even,
      }));
    }
    return windows;
  });
}
