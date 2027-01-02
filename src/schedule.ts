import { DateTime } from "luxon";
import type { ParentRole, RegularSchedule, Weekday } from "./model.js";
import { exchangeTime, rotationPattern } from "./rotation.js";
import type { Bounds, Stretch } from "./stretch.js";
import { localInstant } from "./time.js";

export function scheduleStretches(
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
