/** A local calendar date, `YYYY-MM-DD`. */
export type LocalDate = string;
/** A local clock time, `HH:mm`. */
export type LocalTime = string;

/** One of the two Parent roles inside a Calendar. */
export type ParentRole = "A" | "B";

export interface Parent {
  id: string;
  name?: string;
}

export interface Child {
  birthDate?: LocalDate;
  id: string;
  name?: string;
}

export interface Family {
  /** Stable, globally unique Family identifier for calendar imports. */
  id?: string;
  parents: Parent[];
  children: Child[];
  calendars: Calendar[];
}

export type Calendar = CalendarWithRevisions | (CalendarDetails & {
  regularSchedule: RegularSchedule;
  regularSchedules?: never;
});

export interface CalendarWithRevisions extends CalendarDetails {
  regularSchedules: RegularScheduleRevision[];
  regularSchedule?: never;
}

interface CalendarDetails {
  /** ISO instant of the last revision, used for the iCalendar DTSTAMP. */
  updatedAt?: string;
  id: string;
  name: string;
  /** Family Parent id filling the Parent A role. */
  parentA: string;
  /** Family Parent id filling the Parent B role. */
  parentB: string;
  /** Family Child ids covered by this Calendar. */
  children: string[];
  /** IANA timezone, e.g. `America/Chicago`. */
  timezone: string;
  seasonalSchedules?: SeasonalSchedule[];
  holidays?: Holiday[];
  oneTimeChanges?: OneTimeChange[];
}

export interface OneTimeChange {
  name: string;
  /** Local YYYY-MM-DDTHH:mm in the Calendar's Timezone. */
  start: string;
  end: string;
  parent: ParentRole;
}

export interface SeasonalSchedule extends RegularSchedule {
  name: string;
  endDate: LocalDate;
  startTime?: LocalTime;
  endTime?: LocalTime;
}

export interface RegularSchedule {
  rotation: Rotation;
  /** First date of the schedule; the starting Parent has the Children from its local midnight. */
  startDate: LocalDate;
  startingParent: ParentRole;
  exchangeTimes: ExchangeTimes;
}

/** A complete Regular Schedule, active until the next revision's local midnight. */
export interface RegularScheduleRevision extends Omit<RegularSchedule, "startDate"> {
  effectiveDate: LocalDate;
  /** Origin for the Rotation, including weekday alignment, independent of effectiveDate. */
  rotationAnchor: LocalDate;
}

/** ISO weekday, Monday = 1 through Sunday = 7. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Exchange {
  dayOffset: number;
  parent: ParentRole;
  time?: LocalTime;
}

export type WeekendRotation = (
  | { type: "alternating-weekends" }
  | { type: "alternating-weekends-with-one-weeknight";
      weeknight: { weekday?: Weekday; startTime: LocalTime; endTime: LocalTime } }
) & {
  weekendParent: ParentRole;
  startWeekday?: Weekday;
  firstWeekend?: 1 | 2;
  weekendStart?: { weekday?: Weekday; time?: LocalTime };
  weekendEnd?: { weekday?: Weekday; time?: LocalTime };
}

export type Rotation =
  | WeekendRotation
  | { type: "alternating-weeks" | "2-2-3" | "2-2-5-5" | "5-2-2-5"; startWeekday?: Weekday }
  | { type: "custom"; cycleDays: number; exchanges: Exchange[] };

export interface ExchangeTimes {
  default: LocalTime;
  byWeekday?: Partial<Record<Weekday, LocalTime>>;
}

/** Inclusive local dates in the Calendar's Timezone. */
export interface ExportRange {
  startDate: LocalDate;
  endDate: LocalDate;
}

export interface ParentingTimeInterval {
  parent: ParentRole;
  /** ISO 8601 instant with the Calendar's local offset; the interval includes it. */
  start: string;
  /** ISO 8601 instant with the Calendar's local offset; the interval excludes it. */
  end: string;
}

export interface ParentSummary {
  /** Real elapsed time with the Children inside the Export Range. */
  elapsedMinutes: number;
  /** Share of the Export Range's elapsed time, 0-100. */
  elapsedPercent: number;
  /** Dates whose closing local midnight belongs to this Parent. */
  overnights: number;
  /** Share of all Overnights in the Export Range, 0-100. */
  overnightPercent: number;
}

export interface Summary {
  intervals: ParentingTimeInterval[];
  parents: Record<ParentRole, ParentSummary>;
}

export interface Resolution {
  intervals: ParentingTimeInterval[];
  summary: Summary;
  /** RFC 5545 calendar with one event per continuous stretch with one Parent. */
  ics: string;
}

export type HolidayDate =
  | { type: "fixed"; month: number; day: number }
  | { type: "birthday"; childId: string }
  | { type: "thanksgiving-day" | "thanksgiving-weekend" | "christmas-eve" | "christmas-day"
      | "new-years-eve" | "new-years-day" | "mothers-day" | "fathers-day" | "memorial-day"
      | "independence-day" | "labor-day" | "halloween" | "easter" }
  | { type: "per-year" | "spring-break"; dates: Record<number, LocalDate> };

export interface Holiday {
  name: string;
  date: HolidayDate;
  start: { dayOffset: number; time: LocalTime };
  end: { dayOffset: number; time: LocalTime };
  parent: ParentRole | { odd: ParentRole; even: ParentRole };
}
