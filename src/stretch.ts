import type { DateTime } from "luxon";
import type { ParentRole } from "./model.js";

/** Includes `start`, excludes `end`. Empty when start >= end. */
export interface Bounds {
  start: DateTime;
  end: DateTime;
}

export function intersection(a: Bounds, b: Bounds): Bounds {
  return { start: a.start > b.start ? a.start : b.start, end: a.end < b.end ? a.end : b.end };
}

/** A continuous stretch with one Parent. */
export interface Stretch extends Bounds {
  parent: ParentRole;
}

export interface Window extends Bounds {
  label: string;
  stretches: Stretch[];
}

export function singleParentWindow(label: string, stretch: Stretch): Window {
  return { label, start: stretch.start, end: stretch.end, stretches: [stretch] };
}

export function clip(stretches: Stretch[], bounds: Bounds): Stretch[] {
  return stretches
    .map(s => ({ parent: s.parent, ...intersection(s, bounds) }))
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
    result.push(...clip(base, { start: cursor, end: window.start }));
    result.push(...clip(window.stretches, intersection(window, { start: cursor, end: limit })));
    cursor = window.end;
  }
  result.push(...clip(base, { start: cursor, end: limit }));
  const merged: Stretch[] = [];
  for (const stretch of result) {
    const last = merged.at(-1);
    if (last?.parent === stretch.parent) last.end = stretch.end;
    else merged.push(stretch);
  }
  return merged;
}
