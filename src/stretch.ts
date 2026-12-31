import type { DateTime } from "luxon";
import type { ParentRole } from "./model.js";

/** A continuous stretch with one Parent: includes `start`, excludes `end`. */
export interface Stretch {
  parent: ParentRole;
  start: DateTime;
  end: DateTime;
}

export interface Window {
  label: string;
  start: DateTime;
  end: DateTime;
  stretches: Stretch[];
}

export function singleParentWindow(label: string, stretch: Stretch): Window {
  return { label, start: stretch.start, end: stretch.end, stretches: [stretch] };
}

export function clip(stretches: Stretch[], from: DateTime, to: DateTime): Stretch[] {
  return stretches
    .map((s) => ({
      parent: s.parent,
      start: s.start < from ? from : s.start,
      end: s.end > to ? to : s.end,
    }))
    .filter((s) => s.start < s.end);
}

export function overlay(base: Stretch[], windows: Window[]): Stretch[] {
  const result: Stretch[] = [];
  let cursor = base[0]!.start;
  const limit = base.at(-1)!.end;
  let previous: Window | undefined;
  for (const window of windows.sort((a, b) => a.start.toMillis() - b.start.toMillis())) {
    if (window.end <= window.start) throw new Error(`${window.label}: end must follow start`);
    if (previous && window.start < previous.end) {
      throw new Error(`${previous.label} overlaps ${window.label}`);
    }
    previous = window;
    if (window.end <= cursor || window.start >= limit) continue;
    result.push(...clip(base, cursor, window.start));
    result.push(...clip(window.stretches, window.start < cursor ? cursor : window.start,
      window.end > limit ? limit : window.end));
    cursor = window.end;
  }
  result.push(...clip(base, cursor, limit));
  const merged: Stretch[] = [];
  for (const stretch of result) {
    const last = merged.at(-1);
    if (last?.parent === stretch.parent) last.end = stretch.end;
    else merged.push(stretch);
  }
  return merged;
}
