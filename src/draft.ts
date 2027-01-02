import { rotationPattern } from "./rotation.js";
import { scheduleStretches } from "./schedule.js";
import { clip } from "./stretch.js";
import { countOvernights, summarize } from "./summary.js";
import { CLOCK_TIME, addDays, isLocalDate, isValidTimezone, localMidnight } from "./time.js";
import { isParentRole, otherParent } from "./parent.js";
import type {
  ExportRange,
  LocalDate,
  LocalTime,
  ParentRole,
  ParentingTimeInterval,
  Summary,
} from "./model.js";

export interface DraftRotation {
  id: string;
  type: "alternating-weeks";
  startingParent: ParentRole;
  anchor: LocalDate;
  exchangeTime: LocalTime;
}

export interface CalendarDraft {
  name: string;
  timezone: string;
  coverageStart: LocalDate;
  rotation?: DraftRotation;
}

export interface DraftRule {
  id: string;
  type: DraftRotation["type"];
}

export interface DraftProjection {
  intervals: ParentingTimeInterval[];
  summary: Summary | null;
  rules: DraftRule[];
}

function calculationSchedule(
  anchor: LocalDate,
  coverageStart: LocalDate,
  startingParent: ParentRole,
): { origin: LocalDate; startingParent: ParentRole } {
  if (coverageStart >= anchor) return { origin: anchor, startingParent };
  let origin = anchor;
  while (origin >= coverageStart) origin = addDays(origin, -14);
  // Earlier coverage keeps the Exchange on each projected start, including the origin date.
  return { origin: addDays(origin, -7), startingParent: otherParent(startingParent) };
}

export function projectDraft(draft: CalendarDraft, range: ExportRange): DraftProjection {
  const label = `Calendar "${draft.name}"`;
  if (!isValidTimezone(draft.timezone)) {
    throw new Error(`${label}: Timezone "${draft.timezone}" is not an IANA timezone`);
  }
  if (!isLocalDate(draft.coverageStart)) {
    throw new Error(`${label}: invalid coverage start "${draft.coverageStart}"`);
  }
  if (!isLocalDate(range.startDate) || !isLocalDate(range.endDate) || range.endDate < range.startDate) {
    throw new Error(`${label}: invalid range "${range.startDate}" through "${range.endDate}"`);
  }
  if (!draft.rotation) return { intervals: [], summary: null, rules: [] };

  const { rotation } = draft;
  if (!rotation.id.trim()) throw new Error(`${label}: Rotation identity is required`);
  if (rotation.type !== "alternating-weeks") throw new Error(`${label}: unsupported Rotation`);
  if (!isParentRole(rotation.startingParent)) throw new Error(`${label}: unknown starting Parent`);
  if (!isLocalDate(rotation.anchor)) throw new Error(`${label}: invalid pattern start "${rotation.anchor}"`);
  if (!CLOCK_TIME.test(rotation.exchangeTime)) {
    throw new Error(`${label}: Exchange time "${rotation.exchangeTime}" is not a clock time (HH:mm)`);
  }

  const zone = draft.timezone;
  const coveredStart = range.startDate < draft.coverageStart ? draft.coverageStart : range.startDate;
  if (coveredStart > range.endDate) return { intervals: [], summary: null, rules: [{ id: rotation.id, type: rotation.type }] };

  const calculated = calculationSchedule(rotation.anchor, coveredStart, rotation.startingParent);
  const origin = calculated.origin;
  const schedule = {
    startingParent: calculated.startingParent,
    exchangeTimes: { default: rotation.exchangeTime },
    rotation: { type: "alternating-weeks" as const },
  };
  const pattern = rotationPattern(schedule, origin, label);
  const rangeStart = localMidnight(coveredStart, zone);
  const afterLast = addDays(range.endDate, 1);
  const rangeEnd = localMidnight(afterLast, zone);
  const stretchesThroughClose = scheduleStretches(schedule, pattern, zone, {
    start: rangeStart,
    end: rangeEnd.plus({ milliseconds: 1 }),
  });
  const stretches = clip(stretchesThroughClose, { start: rangeStart, end: rangeEnd });
  const overnights = countOvernights(stretchesThroughClose, coveredStart, afterLast, zone);
  const summary = summarize(stretches, overnights);
  return {
    intervals: summary.intervals,
    summary,
    rules: [{ id: rotation.id, type: rotation.type }],
  };
}
