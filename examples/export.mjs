import { mkdir, writeFile } from "node:fs/promises";
import { readFamily, resolveCalendar } from "parenting-calendar";

const family = await readFamily("examples/family.json");
const range = { startDate: "2027-01-01", endDate: "2027-12-31" };
await mkdir("output", { recursive: true });
for (const id of ["current", "proposed"]) {
  const { summary, ics } = resolveCalendar(family, id, range);
  await writeFile(`output/${id}.ics`, ics);
  await writeFile(`output/${id}.json`, JSON.stringify(summary, null, 2) + "\n");
  console.log(id, summary.intervals.length, "intervals");
  console.table(summary.parents);
}
