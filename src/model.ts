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

export interface Calendar {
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
  regularSchedule: RegularSchedule;
}

export interface RegularSchedule {
  rotation: Rotation;
  /** First date of the schedule; the starting Parent has the Children from its local midnight. */
  startDate: LocalDate;
  startingParent: ParentRole;
  exchangeTimes: ExchangeTimes;
}

export type Rotation = { type: "alternating-weeks" };

export interface ExchangeTimes {
  default: LocalTime;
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
