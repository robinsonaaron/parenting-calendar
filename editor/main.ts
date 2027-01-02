import { timezonePicker } from "./timezone.js";
import { projectDraft, type CalendarDraft, type DraftRotation } from "../src/draft.js";
import { CLOCK_TIME, addDays, isLocalDate, isValidTimezone, localMidnight } from "../src/time.js";
import { DateTime } from "luxon";
import type { Calendar, Child, Parent, ParentingTimeInterval } from "../src/model.js";

interface Trial {
  id: string;
  parents: [Parent, Parent];
  children: Child[];
  calendar: Pick<Calendar, "id" | "name" | "timezone" | "parentA" | "parentB" | "children"> & {
    start: string;
  };
}

interface ScheduleEdit {
  coverageStart: string;
  anchorFollowsCoverage: boolean;
  rotation: DraftRotation | null;
}

const dialog = document.querySelector("dialog")!;
const form = document.querySelector("form")!;
const calendarName = document.querySelector<HTMLInputElement>("#name")!;
const start = document.querySelector<HTMLInputElement>("#start")!;
const zone = timezonePicker(document.querySelector<HTMLInputElement>("#zone")!);
const parentAName = document.querySelector<HTMLInputElement>("#parentAName")!;
const parentBName = document.querySelector<HTMLInputElement>("#parentBName")!;
const children = document.querySelector("#children")!;
const startingParent = document.querySelector<HTMLSelectElement>("#startingParent")!;
const patternStart = document.querySelector<HTMLInputElement>("#patternStart")!;
const exchangeTime = document.querySelector<HTMLInputElement>("#exchangeTime")!;
const patternError = document.querySelector("#pattern-error")!;
const undoButton = document.querySelector<HTMLButtonElement>("#undo")!;
const redoButton = document.querySelector<HTMLButtonElement>("#redo")!;

let trial: Trial | undefined;
let schedule: ScheduleEdit = { coverageStart: "", anchorFollowsCoverage: true, rotation: null };
let undoStack: ScheduleEdit[] = [];
let redoStack: ScheduleEdit[] = [];

function parentName(role: "A" | "B") {
  const parent = trial?.parents[role === "A" ? 0 : 1];
  return parent?.name || (role === "A" ? "Parent A" : "Parent B");
}

function formatClock(iso: string, timezone: string) {
  return DateTime.fromISO(iso, { setZone: true }).setZone(timezone).toFormat("h:mm a");
}

function draftFromTrial(): CalendarDraft | undefined {
  if (!trial) return;
  return {
    name: trial.calendar.name,
    timezone: trial.calendar.timezone,
    coverageStart: schedule.coverageStart,
    ...(schedule.rotation ? { rotation: schedule.rotation } : {}),
  };
}

function monthRange(date: string) {
  const month = DateTime.fromISO(date, { zone: "UTC" }).startOf("month");
  return { startDate: month.toISODate()!, endDate: month.endOf("month").toISODate()! };
}

function dayLabel(date: string, intervals: ParentingTimeInterval[], timezone: string) {
  const dayStart = localMidnight(date, timezone);
  const dayEnd = localMidnight(addDays(date, 1), timezone);
  const parts: string[] = [];
  for (const interval of intervals) {
    const startAt = DateTime.fromISO(interval.start, { setZone: true });
    const endAt = DateTime.fromISO(interval.end, { setZone: true });
    if (endAt <= dayStart || startAt >= dayEnd) continue;
    const clippedEnd = endAt < dayEnd ? endAt : dayEnd;
    const name = parentName(interval.parent);
    parts.push(clippedEnd < dayEnd ? `${name} until ${formatClock(interval.end, timezone)}` : name);
  }
  const heading = DateTime.fromISO(date, { zone: "UTC" }).toFormat("d LLLL yyyy");
  return parts.length ? `${heading}, ${parts.join(", then ")}` : heading;
}

function fillCell(cell: HTMLTableCellElement, date: string, intervals: ParentingTimeInterval[], timezone: string) {
  const dayStart = localMidnight(date, timezone);
  const dayEnd = localMidnight(addDays(date, 1), timezone);
  const total = dayEnd.diff(dayStart, "minutes").minutes;
  cell.replaceChildren();
  const number = document.createElement("div");
  number.className = "day-number";
  number.textContent = String(DateTime.fromISO(date, { zone: "UTC" }).day);
  cell.append(number);
  if (date < schedule.coverageStart || !schedule.rotation) return;
  const fills = document.createElement("div");
  fills.className = "fills";
  const labels: string[] = [];
  for (const interval of intervals) {
    const startAt = DateTime.fromISO(interval.start, { setZone: true });
    const endAt = DateTime.fromISO(interval.end, { setZone: true });
    if (endAt <= dayStart || startAt >= dayEnd) continue;
    const clippedStart = startAt > dayStart ? startAt : dayStart;
    const clippedEnd = endAt < dayEnd ? endAt : dayEnd;
    const segment = document.createElement("span");
    segment.className = "fill-" + interval.parent;
    segment.style.flex = String(clippedEnd.diff(clippedStart, "minutes").minutes / total);
    fills.append(segment);
    if (clippedEnd < dayEnd) labels.push(formatClock(interval.end, timezone));
  }
  cell.append(fills);
  if (labels.length) {
    const exchange = document.createElement("div");
    exchange.className = "exchange";
    exchange.textContent = labels.join(" · ");
    cell.append(exchange);
  }
  cell.setAttribute("aria-label", dayLabel(date, intervals, timezone));
}

function showPreview() {
  const body = document.querySelector("#preview tbody")!;
  body.replaceChildren();
  const rotation = schedule.rotation;
  if (!rotation) return;
  const anchor = DateTime.fromISO(rotation.anchor, { zone: "UTC" });
  const leading = anchor.weekday % 7;
  const cells = leading + 14;
  const trailing = (7 - (cells % 7)) % 7;
  for (let index = 0; index < cells + trailing; index += 7) {
    const row = (body as HTMLTableSectionElement).insertRow();
    for (let column = 0; column < 7; column++) {
      const cell = row.insertCell();
      const day = index + column - leading;
      if (day >= 0 && day < 14) cell.textContent = String(anchor.plus({ days: day }).day);
    }
  }
}

function showMonth(date: string) {
  const month = DateTime.fromISO(date, { zone: "UTC" }).startOf("month");
  document.querySelector("#period")!.textContent = month.toFormat("MMMM yyyy");
  const body = document.querySelector("section tbody")!;
  body.replaceChildren();
  const offset = month.weekday % 7;
  const days = month.daysInMonth!;
  const draft = draftFromTrial();
  const intervals = draft && schedule.rotation
    ? projectDraft(draft, monthRange(date)).intervals
    : [];
  for (let week = 0; week < offset + days; week += 7) {
    const row = (body as HTMLTableSectionElement).insertRow();
    for (let column = 0; column < 7; column++) {
      const cell = row.insertCell();
      const day = week + column - offset + 1;
      if (day >= 1 && day <= days) {
        const iso = month.set({ day }).toISODate()!;
        if (trial) fillCell(cell, iso, intervals, trial.calendar.timezone);
        else cell.textContent = String(day);
      }
    }
  }
}

function syncPatternControls() {
  const selected = Boolean(schedule.rotation);
  document.querySelector<HTMLElement>("#no-pattern")!.hidden = selected;
  document.querySelector<HTMLElement>("#alternating-weeks")!.hidden = selected;
  document.querySelector<HTMLElement>("#pattern-controls")!.hidden = !selected;
  document.querySelector(".status + .status, section .status")!.textContent = selected ? "Assigned" : "Unassigned";
  if (schedule.rotation) {
    startingParent.options[0]!.textContent = parentName("A");
    startingParent.options[1]!.textContent = parentName("B");
    startingParent.value = schedule.rotation.startingParent;
    patternStart.value = schedule.rotation.anchor;
    exchangeTime.value = schedule.rotation.exchangeTime;
  } else {
    startingParent.options[0]!.textContent = "";
    startingParent.options[1]!.textContent = "";
  }
  undoButton.disabled = undoStack.length === 0;
  redoButton.disabled = redoStack.length === 0;
  showPreview();
}

function render() {
  if (!trial) return;
  showMonth(trial.calendar.start);
  syncPatternControls();
}

function remember(next: ScheduleEdit) {
  undoStack.push(structuredClone(schedule));
  redoStack = [];
  schedule = next;
  patternError.textContent = "";
  render();
}

function updateChildLabels() {
  const rows = children.querySelectorAll(".row");
  rows.forEach((row, index) => {
    row.querySelector("label")!.textContent = "Child " + (index + 1);
    const remove = row.querySelector("button")!;
    remove.setAttribute("aria-label", "Remove child " + (index + 1));
    remove.disabled = rows.length === 1;
  });
}

function addChild(child: Child = { id: crypto.randomUUID() }) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.id = child.id;
  input.value = child.name ?? "";
  label.htmlFor = input.id;
  const row = document.createElement("div");
  row.className = "row";
  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Remove";
  remove.onclick = () => {
    row.remove();
    updateChildLabels();
    children.querySelector("input")!.focus();
  };
  row.append(label, input, remove);
  children.append(row);
  updateChildLabels();
  return input;
}

function showTrial(next: Trial) {
  document.querySelector("h1")!.textContent = next.calendar.name;
  const count = next.children.length;
  const family = document.querySelector("#family")!;
  family.replaceChildren();
  for (const text of [next.parents[0].name || "Parent A", next.parents[1].name || "Parent B",
    count === 1 ? "1 child" : count + " children", next.calendar.timezone]) {
    const line = document.createElement("div");
    line.textContent = text;
    family.append(line);
  }
  const previousStart = schedule.coverageStart;
  const coverageChanged = previousStart !== next.calendar.start;
  trial = next;
  if (!schedule.coverageStart) {
    schedule = { coverageStart: next.calendar.start, anchorFollowsCoverage: true, rotation: null };
  } else if (coverageChanged) {
    const rotation = schedule.rotation && schedule.anchorFollowsCoverage
      ? { ...schedule.rotation, anchor: next.calendar.start }
      : schedule.rotation;
    remember({ ...schedule, coverageStart: next.calendar.start, rotation });
    return;
  }
  render();
}

const error = document.querySelector<HTMLElement>('[role="alert"]')!;
function invalid(input: HTMLInputElement, message: string) {
  input.focus();
  error.textContent = message;
  error.scrollIntoView({ block: "nearest" });
}

form.onsubmit = event => {
  event.preventDefault();
  if (!calendarName.value.trim()) return invalid(calendarName, "Enter a Calendar name.");
  if (!isLocalDate(start.value)) return invalid(start, "Enter a valid Calendar start date.");
  const timezone = String(zone.getValue());
  if (!isValidTimezone(timezone)) {
    return invalid(zone.control_input, "Select a Timezone from the list.");
  }
  const parents: Trial["parents"] = [
    { id: trial?.parents[0].id ?? crypto.randomUUID(), name: parentAName.value.trim() },
    { id: trial?.parents[1].id ?? crypto.randomUUID(), name: parentBName.value.trim() },
  ];
  const included = Array.from(children.querySelectorAll("input"), input => ({
    id: input.id, name: input.value.trim(),
  }));
  const next: Trial = {
    id: trial?.id ?? crypto.randomUUID(), parents, children: included,
    calendar: {
      ...trial?.calendar,
      id: trial?.calendar.id ?? crypto.randomUUID(), name: calendarName.value.trim(),
      start: start.value, timezone,
      parentA: parents[0].id, parentB: parents[1].id,
      children: included.map(child => child.id),
    },
  };
  showTrial(next);
  dialog.close();
};

const cancel = document.querySelector<HTMLButtonElement>("#cancel")!;
function openSettings() {
  error.textContent = "";
  document.querySelector("#title")!.textContent = trial ? "Calendar settings" : "Set up your family";
  document.querySelector(".primary")!.textContent = trial ? "Apply" : "Continue";
  cancel.hidden = !trial;
  calendarName.value = trial?.calendar.name ?? "Family calendar";
  start.value = trial?.calendar.start ?? DateTime.now().toISODate()!;
  zone.setValue(trial?.calendar.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone, true);
  parentAName.value = trial?.parents[0].name ?? "";
  parentBName.value = trial?.parents[1].name ?? "";
  children.replaceChildren();
  if (trial) trial.children.forEach(addChild);
  else addChild();
  dialog.showModal();
}

document.querySelector("#settings")!.addEventListener("click", openSettings);
cancel.onclick = () => dialog.close();
dialog.oncancel = event => {
  if (!trial) event.preventDefault();
};

let edited = false;
form.oninput = () => { edited = true; };
document.querySelector("#add")!.addEventListener("click", () => {
  edited = true;
  addChild().focus();
});
window.addEventListener("beforeunload", event => {
  if (trial || edited) {
    event.preventDefault();
    event.returnValue = true;
  }
});

function startOver() {
  trial = undefined;
  edited = false;
  schedule = { coverageStart: "", anchorFollowsCoverage: true, rotation: null };
  undoStack = [];
  redoStack = [];
  openSettings();
  document.querySelector("h1")!.textContent = calendarName.value;
  document.querySelector("#family")!.replaceChildren();
  document.querySelector("section tbody")!.replaceChildren();
  showMonth(start.value);
  syncPatternControls();
}

const discard = document.querySelector<HTMLDialogElement>("#discard")!;
document.querySelector("#reset")!.addEventListener("click", () => {
  discard.returnValue = "";
  discard.showModal();
});
discard.onclose = () => {
  if (discard.returnValue === "discard") startOver();
};

window.addEventListener("pageshow", event => {
  if (event.persisted) {
    discard.close();
    startOver();
  }
});

document.querySelector("#alternating-weeks")!.addEventListener("click", () => {
  if (!trial) return;
  remember({
    coverageStart: schedule.coverageStart || trial.calendar.start,
    anchorFollowsCoverage: true,
    rotation: {
      id: "regular-rotation",
      type: "alternating-weeks",
      startingParent: "A",
      anchor: schedule.coverageStart || trial.calendar.start,
      exchangeTime: "17:00",
    },
  });
});

function applyPatternFields() {
  if (!schedule.rotation) return;
  const time = exchangeTime.value;
  if (!isLocalDate(patternStart.value) || !CLOCK_TIME.test(time)) {
    patternError.textContent = "Enter a valid pattern start and Exchange time.";
    startingParent.value = schedule.rotation.startingParent;
    patternStart.value = schedule.rotation.anchor;
    exchangeTime.value = schedule.rotation.exchangeTime;
    return;
  }
  const nextRotation: DraftRotation = {
    ...schedule.rotation,
    startingParent: startingParent.value === "B" ? "B" : "A",
    anchor: patternStart.value,
    exchangeTime: time,
  };
  if (nextRotation.startingParent === schedule.rotation.startingParent &&
      nextRotation.anchor === schedule.rotation.anchor &&
      nextRotation.exchangeTime === schedule.rotation.exchangeTime) {
    patternError.textContent = "";
    return;
  }
  remember({
    ...schedule,
    anchorFollowsCoverage: schedule.anchorFollowsCoverage && nextRotation.anchor === schedule.coverageStart,
    rotation: nextRotation,
  });
}

startingParent.onchange = applyPatternFields;
patternStart.onchange = applyPatternFields;
exchangeTime.onchange = applyPatternFields;
patternStart.oninput = applyPatternFields;
exchangeTime.oninput = applyPatternFields;

undoButton.onclick = () => {
  const previous = undoStack.pop();
  if (!previous) return;
  redoStack.push(structuredClone(schedule));
  schedule = previous;
  if (trial) trial.calendar.start = schedule.coverageStart;
  patternError.textContent = "";
  render();
};
redoButton.onclick = () => {
  const next = redoStack.pop();
  if (!next) return;
  undoStack.push(structuredClone(schedule));
  schedule = next;
  if (trial) trial.calendar.start = schedule.coverageStart;
  patternError.textContent = "";
  render();
};

startOver();
