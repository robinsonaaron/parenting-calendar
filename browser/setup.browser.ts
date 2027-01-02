import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-02T03:00:00Z"));
  await page.goto("/");
});

test("keyboard setup opens an unassigned Month for two Children", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Calendar name")).toHaveValue("Family calendar");
  await expect(dialog.getByLabel("Calendar start")).toHaveValue("2027-01-01");
  await expect(dialog.getByText("Central Time — Chicago", { exact: true }).filter({ visible: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Add child" }).press("Enter");
  await expect(dialog.getByLabel("Child 2", { exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: "Regular Rotation" })).toBeVisible();
  await expect(page.getByRole("complementary").getByText("Parent A", { exact: true })).toBeVisible();
  await expect(page.getByRole("complementary").getByText("Parent B", { exact: true })).toBeVisible();
  await expect(page.getByText("2 children", { exact: true })).toBeVisible();
  await expect(page.getByText("Unassigned", { exact: true })).toBeVisible();
  await expect(page.getByRole("table")).toHaveAccessibleName("January 2027");
  await expect(page.getByRole("cell", { name: "31", exact: true })).toBeVisible();
  await expect(page.getByText(/%|Overnights/)).toHaveCount(0);
  for (const name of ["Seasonal Rotations", "Holidays", "One-Time Changes"]) {
    await expect(page.getByRole("button", { name })).toBeDisabled();
  }
});

test("settings validate before applying and cancel restores the last Family", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const field = (name: string) => page.getByLabel(name, { exact: true });
  await field("Calendar name").fill("  ");
  await button("Continue").click();
  await expect(page.getByRole("alert")).toContainText("Calendar name");
  await field("Calendar name").fill("Lake calendar");
  await field("Calendar start").fill("");
  await button("Continue").click();
  await expect(page.getByRole("alert")).toContainText("Calendar start");
  await field("Calendar start").fill("2028-02-29");
  await field("Child 1").fill("Sam");
  await button("Add child").click();
  await field("Child 2").fill("Casey");
  await button("Continue").click();
  await expect(page.getByRole("table")).toHaveAccessibleName("February 2028");
  await button("Calendar settings").click();
  await button("Remove child 1").click();
  await expect(field("Child 1")).toHaveValue("Casey");
  await expect(button("Remove child 1")).toBeDisabled();
  await page.getByRole("combobox", { name: "Timezone" }).fill("+05:00");
  await button("Apply").click();
  await expect(page.getByRole("alert")).toContainText("Timezone");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Calendar settings").click();
  await expect(page.getByText("Central Time — Chicago", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(field("Child 1")).toHaveValue("Sam");
  await expect(field("Child 2")).toHaveValue("Casey");
  await field("Parent A").fill("Alex");
  await button("Apply").click();
  await expect(page.getByText("Alex", { exact: true })).toBeVisible();
  await button("Calendar settings").click();
  await expect(field("Child 1")).toHaveValue("Sam");
  await expect(field("Child 2")).toHaveValue("Casey");
  await button("Remove child 2").click();
  await button("Apply").click();
  await expect(page.getByText("1 child", { exact: true })).toBeVisible();
  await button("Calendar settings").click();
  await field("Calendar name").fill("Discard this");
  await button("Cancel").click();
  await expect(page.getByRole("heading", { name: "Lake calendar" })).toBeVisible();
});

test("a private trial warns before leaving and confirms Start over", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  const name = page.getByLabel("Calendar name");
  await name.fill("Juniper calendar");
  await page.getByLabel("Child 1", { exact: true }).fill("Sam");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(/Unsaved/)).toBeVisible();

  const leaving = page.waitForEvent("dialog", { timeout: 3000 });
  await page.close({ runBeforeUnload: true });
  const warning = await leaving;
  await warning.dismiss();
  expect(warning.type()).toBe("beforeunload");

  const reset = page.getByRole("button", { name: "Start over" });
  await reset.click();
  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByRole("heading", { name: "Juniper calendar" })).toBeVisible();
  await reset.click();
  await page.getByRole("button", { name: "Discard calendar" }).click();
  await expect(name).toHaveValue("Family calendar");
  await expect(page.getByLabel("Child 1", { exact: true })).toHaveValue("");
  expect(requests).toEqual([]);
  await name.fill("Another calendar");
  page.once("dialog", dialog => dialog.accept());
  const [prompt] = await Promise.all([page.waitForEvent("dialog", { timeout: 3000 }), page.reload()]);
  expect(prompt.type()).toBe("beforeunload");
  await expect(name).toHaveValue("Family calendar");
});

test("search Timezones by city or common name without network requests", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  const picker = page.getByRole("combobox", { name: "Timezone" });
  await expect(picker).toBeVisible();
  await picker.fill("new york");
  await expect(page.getByRole("option", { name: /Eastern Time.*New York.*UTC−05:00/ })).toBeVisible();
  await picker.press("Enter");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("America/New_York", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Calendar settings" }).click();
  await picker.fill("central time");
  await page.getByRole("option", { name: /Central Time.*Chicago.*UTC−06:00/ }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("America/New_York", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Calendar settings" }).click();
  await picker.fill("America/Chicago");
  await picker.press("Enter");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("America/Chicago", { exact: true })).toBeVisible();
  expect(requests).toEqual([]);
});

test("device Timezone stays first and updates its offset without a reload", async ({ page }) => {
  const picker = page.getByRole("combobox", { name: "Timezone" });
  await picker.fill("Central Time");
  await expect(page.getByRole("option").first()).toHaveAccessibleName(/Chicago.*UTC−06:00/);
  await picker.press("Enter");
  await picker.press("Tab");
  await page.clock.setFixedTime(new Date("2027-07-01T12:00:00Z"));
  await picker.fill("Central Time");
  await expect(page.getByRole("option").first()).toHaveAccessibleName(/Chicago.*UTC−05:00/);
  await picker.press("Enter");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("America/Chicago", { exact: true })).toBeVisible();
});

test("modern and older IANA names and major cities find the same Timezone offline", async ({ page }) => {
  await page.context().setOffline(true);
  const picker = page.getByRole("combobox", { name: "Timezone" });
  for (const [query, expected] of [
    ["Kolkata", /Kolkata.*UTC\+05:30/],
    ["Asia/Kolkata", /Kolkata.*UTC\+05:30/],
    ["America/Menominee", /Menominee.*UTC−06:00/],
    ["Asia/Calcutta", /Kolkata.*UTC\+05:30/],
    ["Europe/Kiev", /Kyiv.*UTC\+02:00/],
    ["Europe/Kyiv", /Kyiv.*UTC\+02:00/],
    ["Dallas", /Central Time.*Chicago/],
  ] as const) {
    await picker.fill(query);
    await expect(page.getByRole("option").first()).toHaveAccessibleName(expected);
  }
  await picker.press("Enter");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("America/Chicago", { exact: true })).toBeVisible();
});
