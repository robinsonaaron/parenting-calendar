import { DateTime } from "luxon";
import type { Calendar, ExportRange, HolidayDate } from "./model.js";
import { CLOCK_TIME, addDays, isLocalDate, localInstant } from "./time.js";

function holidayDate(rule: HolidayDate, year: number, label: string): string | undefined {
  if (rule.type === "per-year") {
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

export function holidayWindows(calendar: Calendar, range: ExportRange) {
  const from = DateTime.fromISO(range.startDate, { zone: "UTC" });
  const to = DateTime.fromISO(range.endDate, { zone: "UTC" });
  const afterLast = addDays(range.endDate, 1);
  return (calendar.holidays ?? []).flatMap((holiday, index) => {
    const label = `Calendar "${calendar.name}", Holiday "${holiday.name || index + 1}"`;
    const { start, end, parent } = holiday;
    if (typeof holiday.name !== "string" || !holiday.name.trim() || !holiday.date ||
        ![start, end].every(b => Number.isSafeInteger(b?.dayOffset) && CLOCK_TIME.test(b.time)) ||
        start.dayOffset > end.dayOffset || (start.dayOffset === end.dayOffset && start.time >= end.time) ||
        !(typeof parent === "string" ? [parent] : [parent?.odd, parent?.even]).every(p => p === "A" || p === "B")) {
      throw new Error(`${label}: invalid Name, window or Parent`);
    }
    // Invert both offsets to find Holiday dates that could reach the export.
    const first = from.minus({ days: end.dayOffset });
    const last = to.plus({ days: 1 - start.dayOffset });
    if (!first.isValid || !last.isValid) throw new Error(`${label}: invalid offsets`);
    const windows = [];
    for (let year = Math.min(first.year, from.year); year <= Math.max(last.year, to.year); year++) {
      if (holiday.date.type === "fixed" && holiday.date.month === 2 && holiday.date.day === 29 &&
          !DateTime.utc(year).isInLeapYear) continue;
      const date = holidayDate(holiday.date, year, label);
      if (!date) {
        if (year >= from.year && year <= to.year) throw new Error(`${label}: missing date for ${year}`);
        continue;
      }
      const startDay = addDays(date, start.dayOffset);
      const endDay = addDays(date, end.dayOffset);
      if ((year < from.year || year > to.year) && (endDay < range.startDate || startDay > afterLast)) continue;
      const interval = {
        start: localInstant(startDay, start.time, calendar.timezone),
        end: localInstant(endDay, end.time, calendar.timezone),
        parent: typeof parent === "string" ? parent : year % 2 ? parent.odd : parent.even,
      };
      windows.push({ label, ...interval, stretches: [interval] });
    }
    return windows;
  });
}
