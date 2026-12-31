import { addDays, localMidnight } from "./time.js";
import type { Stretch } from "./stretch.js";
import type {
  LocalDate,
  ParentRole,
  ParentSummary,
  ParentingTimeInterval,
  Summary,
} from "./model.js";
import type { DateTime } from "luxon";

const toIsoInstant = (instant: DateTime) => instant.toISO({ suppressMilliseconds: true })!;

export function countOvernights(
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

export function summarize(stretches: Stretch[], overnights: Record<ParentRole, number>): Summary {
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
