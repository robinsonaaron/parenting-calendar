import { rawTimeZones } from "@vvo/tzdb";
import { isValidTimezone } from "../src/time.js";
import TomSelect from "tom-select/base";
import "tom-select/dist/css/tom-select.css";

function timezoneOptions(device: string, now: Date) {
  const zones = new Set([device, "UTC", ...Intl.supportedValuesOf("timeZone")]);
  const labels = new Map<string, string>();
  const keywords = new Map<string, string[]>();

  // A tzdb group can contain distinct zones like Chicago and Menominee.
  // Use the browser's own alias resolution before attaching search terms.
  for (const { name, group, mainCities, alternativeName } of rawTimeZones) {
    for (const id of group) {
      if (!isValidTimezone(id)) continue;
      const value = zones.has(id) ? id : new Intl.DateTimeFormat("en", { timeZone: id }).resolvedOptions().timeZone;
      const terms = keywords.get(value) ?? [];
      terms.push(id, id.replaceAll("_", " "));
      if (id === name) {
        labels.set(value, name);
        terms.push(alternativeName, ...mainCities);
      }
      keywords.set(value, terms);
    }
  }

  return Array.from(zones, value => {
    const city = (labels.get(value) ?? value).split("/").at(-1)!.replaceAll("_", " ");
    const name = new Intl.DateTimeFormat("en-US", { timeZone: value, timeZoneName: "longGeneric" })
      .formatToParts(now).find(part => part.type === "timeZoneName")!.value;
    return {
      value,
      text: name.includes(city) ? name : name + " — " + city,
      keywords: keywords.get(value)?.join(" ") ?? "",
      priority: value === device ? 0 : 1,
      offset: new Intl.DateTimeFormat("en-US", { timeZone: value, timeZoneName: "longOffset" }),
    };
  });
}

export function timezonePicker(input: HTMLInputElement) {
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let now = new Date();
  const picker = new TomSelect(input, {
    options: timezoneOptions(device, now),
    sortField: [
      { field: "priority", direction: "asc" },
      { field: "$score", direction: "desc" },
      { field: "text", direction: "asc" },
    ],
    maxItems: 1,
    maxOptions: null,
    placeholder: "Search city or timezone",
    searchField: ["text", "value", "keywords"],
    refreshThrottle: 0,
    highlight: false,
    onDropdownOpen() {
      const opened = new Date();
      // Tom Select reuses rendered options across searches and dialog visits.
      if (Math.floor(opened.getTime() / 60000) === Math.floor(now.getTime() / 60000)) return;
      now = opened;
      picker.clearCache();
      picker.refreshOptions(false);
    },
    render: {
      option(data: ReturnType<typeof timezoneOptions>[number], escape: (value: string) => string) {
        const offset = data.offset.formatToParts(now).find(part => part.type === "timeZoneName")!.value
          .replace("GMT", "UTC").replace("-", "−");
        return `<div><span>${escape(data.text)}</span> <span>${escape(offset)}</span></div>`;
      },
      no_results: () => "<div>No matching timezone. Try a city like Chicago.</div>",
    },
  });
  // Don't silently apply the previous selection after an unmatched search.
  picker.control_input.addEventListener("input", () => {
    if (picker.control_input.value) picker.clear();
  });
  return picker;
}
