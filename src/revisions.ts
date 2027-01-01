import type { Calendar, CalendarWithRevisions, LocalDate, RegularScheduleRevision } from "./model.js";
import { rotationPattern } from "./rotation.js";
import { CLOCK_TIME, isLocalDate } from "./time.js";

function prepare(revision: RegularScheduleRevision, label: string) {
  if (revision == null) throw new Error(`${label}: missing revision`);
  if (!isLocalDate(revision.effectiveDate)) {
    throw new Error(`${label}: invalid effective date "${revision.effectiveDate}"`);
  }
  if (!isLocalDate(revision.rotationAnchor)) {
    throw new Error(`${label}: invalid Rotation anchor "${revision.rotationAnchor}"`);
  }
  const time = revision.exchangeTimes?.default;
  if (typeof time !== "string" || !CLOCK_TIME.test(time)) {
    throw new Error(`${label}: Exchange time "${time}" is not a clock time (HH:mm)`);
  }
  return { revision, pattern: rotationPattern(revision, revision.rotationAnchor, label) };
}

/** Validate the entire history, even when only one revision is being exported. */
export function regularRevisions(calendar: Calendar) {
  const label = `Calendar "${calendar.name}", Regular Schedule`;
  if (calendar.regularSchedule !== undefined && calendar.regularSchedules !== undefined) {
    throw new Error(`${label}: provide only one of regularSchedule or regularSchedules`);
  }
  if (calendar.regularSchedule) {
    const { startDate, ...schedule } = calendar.regularSchedule;
    return [prepare({ ...schedule, effectiveDate: startDate, rotationAnchor: startDate }, label)];
  }
  const revisions = calendar.regularSchedules;
  if (!Array.isArray(revisions) || !revisions.length) {
    throw new Error(`${label}: at least one revision is required`);
  }
  const dates = new Set<string>();
  // Array.from visits holes that would otherwise become null when written as JSON.
  return Array.from(revisions, (revision, i) => {
    const prepared = prepare(revision, `${label} revision ${i + 1}`);
    if (dates.has(revision.effectiveDate)) {
      throw new Error(`${label}: duplicate effective date "${revision.effectiveDate}"`);
    }
    dates.add(revision.effectiveDate);
    return prepared;
  }).sort((a, b) => a.revision.effectiveDate.localeCompare(b.revision.effectiveDate));
}

/** Return an independent Calendar. The edit lasts until the next scheduled revision. */
export function reviseRegularSchedule(
  calendar: Calendar, effectiveDate: LocalDate,
  edit: (draft: Omit<RegularScheduleRevision, "effectiveDate">) => void,
): CalendarWithRevisions {
  const label = `Calendar "${calendar.name}", Regular Schedule`;
  if (!isLocalDate(effectiveDate)) throw new Error(`${label}: invalid effective date "${effectiveDate}"`);
  const copy = structuredClone(calendar);
  const revisions = regularRevisions(copy).map(({ revision }) => revision);
  const { regularSchedule, regularSchedules, ...details } = copy;
  const next = revisions.findIndex(r => r.effectiveDate > effectiveDate);
  const index = (next === -1 ? revisions.length : next) - 1;
  if (index < 0) throw new Error(`${label}: edit on ${effectiveDate} precedes the first revision`);
  const active = revisions[index]!;
  const draft = structuredClone(active);
  edit(draft);
  draft.effectiveDate = effectiveDate;
  prepare(draft, label);
  if (active.effectiveDate === effectiveDate) revisions[index] = draft;
  else revisions.splice(index + 1, 0, draft);
  return { ...details, regularSchedules: revisions };
}
