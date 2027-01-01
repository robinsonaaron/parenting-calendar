import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFamily, writeFamily } from "../src/index.js";
import type { Calendar, Family, RegularSchedule } from "../src/index.js";

type LegacyCalendar = Calendar & { regularSchedule: RegularSchedule };

/** Two Parents (only Parent A named), two named Children, one alternating-weeks Calendar. */
export function aFamily(): Omit<Family, "calendars"> & { calendars: LegacyCalendar[] } {
  return {
    parents: [{ id: "p1", name: "Alex" }, { id: "p2" }],
    children: [
      { id: "c1", name: "Sam" },
      { id: "c2", name: "Riley" },
    ],
    calendars: [
      {
        id: "current",
        name: "Current order",
        parentA: "p1",
        parentB: "p2",
        children: ["c1", "c2"],
        timezone: "America/Chicago",
        regularSchedule: {
          rotation: { type: "alternating-weeks" },
          startDate: "2027-01-01",
          startingParent: "A",
          exchangeTimes: { default: "18:00" },
        },
      },
    ],
  };
}

export interface IcsEvent {
  summary: string | undefined;
  description: string | undefined;
  /** Raw DTSTART parameters and value, e.g. `TZID=America/Chicago:20270101T000000`. */
  dtstart: string | undefined;
  dtend: string | undefined;
}

/** Reads VEVENTs from RFC 5545 text, unfolding lines and unescaping text values. */
export function icsEvents(ics: string): IcsEvent[] {
  const lines = ics.replace(/\r\n[ \t]/g, "").split("\r\n");
  const events: IcsEvent[] = [];
  let props: Map<string, string> | undefined;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") props = new Map();
    else if (line === "END:VEVENT" && props) {
      events.push({
        summary: props.get("SUMMARY"),
        description: props.get("DESCRIPTION"),
        dtstart: props.get("DTSTART"),
        dtend: props.get("DTEND"),
      });
      props = undefined;
    } else if (props) {
      const name = /^[A-Z-]+/.exec(line)?.[0] ?? "";
      props.set(name, line.slice(name.length + 1).replace(/\\([,;\\])/g, "$1"));
    }
  }
  return events;
}

export async function withFamilyFile<T>(use: (path: string) => Promise<T>): Promise<T> {
  const folder = await mkdtemp(join(tmpdir(), "family-"));
  try {
    return await use(join(folder, "family.json"));
  } finally {
    await rm(folder, { recursive: true });
  }
}

export function roundTripFamily(family: Family): Promise<Family> {
  return withFamilyFile(async path => {
    await writeFamily(path, family);
    return readFamily(path);
  });
}
