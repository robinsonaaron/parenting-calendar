import { timezonePicker } from "./timezone.js";
import { isLocalDate, isValidTimezone } from "../src/time.js";
import { DateTime } from "luxon";
import type { Calendar, Child, Parent } from "../src/model.js";

interface Trial {
  id: string;
  parents: [Parent, Parent];
  children: Child[];
  calendar: Pick<Calendar, "id" | "name" | "timezone" | "parentA" | "parentB" | "children"> & {
    start: string;
  };
}

const dialog = document.querySelector("dialog")!;
const form = document.querySelector("form")!;
const calendarName = document.querySelector<HTMLInputElement>("#name")!;
const start = document.querySelector<HTMLInputElement>("#start")!;
const zone = timezonePicker(document.querySelector<HTMLInputElement>("#zone")!);
const parentAName = document.querySelector<HTMLInputElement>("#parentAName")!;
const parentBName = document.querySelector<HTMLInputElement>("#parentBName")!;
const children = document.querySelector("#children")!;

function showMonth(date: string) {
  const month = DateTime.fromISO(date, { zone: "UTC" }).startOf("month");
  document.querySelector("#period")!.textContent = month.toFormat("MMMM yyyy");
  const body = document.querySelector("tbody")!;
  body.replaceChildren();
  const offset = month.weekday % 7;
  const days = month.daysInMonth!;
  for (let week = 0; week < offset + days; week += 7) {
    const row = body.insertRow();
    for (let column = 0; column < 7; column++) {
      const cell = row.insertCell();
      const day = week + column - offset + 1;
      if (day >= 1 && day <= days) cell.textContent = String(day);
    }
  }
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

function showTrial(trial: Trial) {
  document.querySelector("h1")!.textContent = trial.calendar.name;
  showMonth(trial.calendar.start);
  const count = trial.children.length;
  const family = document.querySelector("#family")!;
  family.replaceChildren();
  for (const text of [trial.parents[0].name || "Parent A", trial.parents[1].name || "Parent B",
    count === 1 ? "1 child" : count + " children", trial.calendar.timezone]) {
    const line = document.createElement("div");
    line.textContent = text;
    family.append(line);
  }
}

let trial: Trial | undefined;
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
  trial = {
    id: trial?.id ?? crypto.randomUUID(), parents, children: included,
    calendar: {
      ...trial?.calendar,
      id: trial?.calendar.id ?? crypto.randomUUID(), name: calendarName.value.trim(),
      start: start.value, timezone,
      parentA: parents[0].id, parentB: parents[1].id,
      children: included.map(child => child.id),
    },
  };
  showTrial(trial);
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
  openSettings();
  document.querySelector("h1")!.textContent = calendarName.value;
  document.querySelector("#family")!.replaceChildren();
  showMonth(start.value);
}

const discard = document.querySelector<HTMLDialogElement>("#discard")!;
document.querySelector("#reset")!.addEventListener("click", () => {
  discard.returnValue = "";
  discard.showModal();
});
discard.onclose = () => {
  if (discard.returnValue === "discard") startOver();
};

// Back/forward navigation can restore the entire page from memory.
window.addEventListener("pageshow", event => {
  if (event.persisted) {
    discard.close();
    startOver();
  }
});
startOver();
