import { DateTime } from "luxon";
import { CLOCK_TIME } from "./time.js";
import { isParentRole, otherParent } from "./parent.js";
import type {
  Exchange,
  ExchangeTimes,
  LocalDate,
  RegularSchedule,
  Rotation,
  Weekday,
  WeekendRotation,
} from "./model.js";

const presetOffsets = {
  "alternating-weeks": [0, 7],
  "2-2-3": [0, 2, 4, 7, 9, 11],
  "2-2-5-5": [0, 2, 4, 9],
  "5-2-2-5": [0, 5, 7, 9],
};

export function exchangeTime(times: ExchangeTimes, weekday: Weekday, explicit?: string) {
  return explicit ?? times.byWeekday?.[weekday] ?? times.default;
}

function isWeekendRotation(rotation: Rotation): rotation is WeekendRotation {
  return rotation.type === "alternating-weekends" ||
    rotation.type === "alternating-weekends-with-one-weeknight";
}

function weekendExchanges(
  rotation: WeekendRotation, weekday: number, times: ExchangeTimes, error: (detail: string) => Error,
): Exchange[] {
  const { weekendParent, firstWeekend = 1 } = rotation;
  if (!isParentRole(weekendParent) || ![1, 2].includes(firstWeekend)) {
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

  // Keep an end beyond day 13 attached to the Parenting Time stretch that actually started it.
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

export function rotationPattern(schedule: Omit<RegularSchedule, "startDate">, startDate: LocalDate, label: string) {
  const { rotation, startingParent, exchangeTimes } = schedule;
  const error = (detail: string) => new Error(`${label}: invalid Rotation, ${detail}`);
  for (const [day, time] of Object.entries(exchangeTimes.byWeekday ?? {})) {
    if (!/^[1-7]$/.test(day) || !CLOCK_TIME.test(time)) throw error("invalid weekday or time");
  }
  if (!isParentRole(startingParent)) throw error("unknown starting Parent");
  const start = DateTime.fromISO(startDate, { zone: "UTC" });
  if (!rotation) throw error("missing type");
  if (rotation.type !== "custom") {
    const weekday = rotation.startWeekday ?? start.weekday;
    if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) throw error("invalid start weekday");
    const anchor = start.plus({ days: (weekday - start.weekday + 7) % 7 });
    if (isWeekendRotation(rotation)) {
      if (rotation.weekendParent === startingParent) {
        throw error("starting Parent must be the Parent outside the weekend Parenting Time");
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
  if (!Array.isArray(exchanges) || new Set(exchanges.map(e => e?.parent)).size !== 2) {
    throw error("Exchanges must assign both Parents");
  }
  for (const exchange of exchanges) {
    if (!exchange) throw error("missing Exchange");
    const { dayOffset, time, parent } = exchange;
    if (!Number.isInteger(dayOffset) || dayOffset < 0 || dayOffset >= cycleDays ||
        (time !== undefined && !CLOCK_TIME.test(time)) || !isParentRole(parent)) {
      throw error("invalid Exchange");
    }
  }
  return { anchor: start, cycleDays, exchanges };
}
