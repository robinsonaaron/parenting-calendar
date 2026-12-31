import { Temporal } from "@js-temporal/polyfill";

// Use the runtime's IANA rules for both the intervals and their embedded definition.
// RFC 5545 observances start at the wall time immediately before the offset changes.
export function timezoneComponent(zone: string, start: number, end: number): string {
  const first = Temporal.Instant.fromEpochMilliseconds(start).toZonedDateTimeISO(zone);
  const initial = first.subtract({ days: 1 });
  const lines = ["BEGIN:VTIMEZONE", "TZID:" + zone];
  function observance(at: Temporal.ZonedDateTime, before: Temporal.ZonedDateTime) {
    const kind = at.offsetNanoseconds > before.offsetNanoseconds
      ? "DAYLIGHT" : "STANDARD";
    const local = at.toPlainDateTime().add({ nanoseconds: before.offsetNanoseconds - at.offsetNanoseconds }).toString({ smallestUnit: "second" });
    lines.push("BEGIN:" + kind, "DTSTART:" + local.replace(/[-:]/g, ""),
      "TZOFFSETFROM:" + before.offset.replaceAll(":", ""),
      "TZOFFSETTO:" + at.offset.replaceAll(":", ""), "END:" + kind);
  }
  observance(initial, initial);
  let previous = initial;
  for (;;) {
    const next = previous.getTimeZoneTransition("next");
    if (!next || next.epochMilliseconds > end) break;
    observance(next, previous);
    previous = next;
  }
  return [...lines, "END:VTIMEZONE"].join("\r\n");
}
