import { Temporal } from "@js-temporal/polyfill";
import { DateTime, IANAZone } from "luxon";
import type { LocalDate, LocalTime } from "./model.js";

export const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function localInstant(date: LocalDate, time: LocalTime, zone: string): DateTime {
  const requested = Temporal.PlainDateTime.from(`${date}T${time}`);
  const earlier = requested.toZonedDateTime(zone, { disambiguation: "earlier" });
  // In a gap the earlier candidate precedes the jump. Use the jump itself.
  const instant = earlier.toPlainDateTime().equals(requested)
    ? earlier
    : earlier.getTimeZoneTransition("next")!;
  return DateTime.fromMillis(instant.epochMilliseconds, { zone });
}

export function localMidnight(date: LocalDate, zone: string): DateTime {
  return localInstant(date, "00:00", zone);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return DateTime.fromISO(date, { zone: "UTC" }).plus({ days }).toISODate()!;
}

export function isLocalDate(date: unknown): date is LocalDate {
  return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && DateTime.fromISO(date, { zone: "UTC" }).isValid;
}

export function isValidTimezone(zone: string): boolean {
  return !/^[+-]/.test(zone) && IANAZone.isValidZone(zone);
}
