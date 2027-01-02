import { expect, test, type Page } from "@playwright/test";

async function openEditor(page: Page, start = "2027-01-01") {
  await page.getByLabel("Calendar start").fill(start);
  await page.getByLabel("Parent A", { exact: true }).fill("Alex");
  await page.getByLabel("Parent B", { exact: true }).fill("Jordan");
  await page.getByRole("button", { name: "Continue" }).click();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-02T03:00:00Z"));
  await page.goto("/");
});

test("alternating weeks fills the Month and a Sunday-first Rotation preview from actual dates", async ({ page }) => {
  await openEditor(page);
  await page.getByRole("button", { name: "Alternating weeks" }).click();

  await expect(page.getByText("Typical nights")).toBeVisible();
  await expect(page.getByText("Unassigned", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: /8 January 2027.*5:00 PM/ })).toBeVisible();

  const preview = page.getByRole("table", { name: "Rotation preview" });
  await expect(preview.getByRole("columnheader", { name: "Sun" })).toBeVisible();
  await expect(preview.locator("td")).toHaveCount(21);
  await expect(preview.locator("td").nth(0)).toHaveText("");
  await expect(preview.locator("td").nth(4)).toHaveText("");
  await expect(preview.locator("td").nth(5)).toHaveText("1");
  await expect(preview.locator("td").nth(18)).toHaveText("14");
  await expect(preview.locator("td").nth(19)).toHaveText("");
  await expect(preview.locator("td").nth(20)).toHaveText("");
  await expect(page.getByText("14 days")).toBeVisible();
  await expect(preview.getByText(/cycle day/i)).toHaveCount(0);
});

test("a Sunday pattern start takes two preview rows and settings names keep assignments", async ({ page }) => {
  await openEditor(page, "2027-01-03");
  await page.getByRole("button", { name: "Alternating weeks" }).click();
  const preview = page.getByRole("table", { name: "Rotation preview" });
  await expect(preview.locator("tr")).toHaveCount(3);
  await expect(preview.locator("td")).toHaveCount(14);
  await expect(preview.locator("td").nth(0)).toHaveText("3");
  await expect(preview.locator("td").nth(13)).toHaveText("16");

  await page.getByRole("button", { name: "Calendar settings" }).click();
  await page.getByLabel("Parent A", { exact: true }).fill("Riley");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByLabel("Starting Parent")).toHaveValue("A");
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: "3 January 2027, Riley", exact: true })).toBeVisible();
});

test("coincident and earlier coverage keep the Exchange time and assign no earlier dates", async ({ page }) => {
  await openEditor(page, "2027-01-04");
  await page.getByRole("button", { name: "Alternating weeks" }).click();
  await expect(page.getByLabel("Exchange time")).toHaveValue("17:00");
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: "4 January 2027, Alex", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: /11 January 2027.*5:00 PM/ })).toBeVisible();

  await page.getByRole("button", { name: "Calendar settings" }).click();
  await page.getByLabel("Calendar start").fill("2027-01-01");
  await page.getByLabel("Pattern start").count();
  await page.getByRole("button", { name: "Apply" }).click();
  await page.getByLabel("Pattern start").fill("2027-01-04");
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: "4 January 2027, Jordan until 5:00 PM, then Alex", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: "1 January 2027, Jordan", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "December 2026" })).toHaveCount(0);
});

test("starting Parent and Exchange time changes apply, while invalid or canceled edits do not", async ({ page }) => {
  await openEditor(page);
  await page.getByRole("button", { name: "Alternating weeks" }).click();
  await page.getByLabel("Starting Parent").selectOption("B");
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: "1 January 2027, Jordan", exact: true })).toBeVisible();
  await page.getByLabel("Exchange time").fill("18:30");
  await page.getByLabel("Exchange time").dispatchEvent("change");
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: /8 January 2027.*6:30 PM/ })).toBeVisible();

  await page.getByLabel("Pattern start").evaluate((input: HTMLInputElement) => {
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(page.getByText("Enter a valid pattern start and Exchange time.")).toBeVisible();
  await expect(page.getByLabel("Pattern start")).toHaveValue("2027-01-01");
  await expect(page.getByLabel("Exchange time")).toHaveValue("18:30");
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: /8 January 2027.*6:30 PM/ })).toBeVisible();

  await page.getByRole("button", { name: "Calendar settings" }).click();
  await page.getByLabel("Parent A", { exact: true }).fill("Discarded");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: "1 January 2027, Jordan", exact: true })).toBeVisible();
});

test("undo and redo restore applied edits and a fresh edit clears redo", async ({ page }) => {
  await openEditor(page);
  await page.getByRole("button", { name: "Alternating weeks" }).click();
  await page.getByLabel("Starting Parent").selectOption("B");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByLabel("Starting Parent")).toHaveValue("A");
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: "1 January 2027, Alex", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(page.getByLabel("Starting Parent")).toHaveValue("B");
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByLabel("Exchange time").fill("16:00");
  await page.getByLabel("Exchange time").dispatchEvent("change");
  await expect(page.getByRole("button", { name: "Redo" })).toBeDisabled();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Unassigned", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Unassigned", { exact: true })).toBeVisible();
});

test("undo restores a changed Calendar start", async ({ page }) => {
  await openEditor(page, "2027-01-04");
  await page.getByRole("button", { name: "Alternating weeks" }).click();
  await page.getByRole("button", { name: "Calendar settings" }).click();
  await page.getByLabel("Calendar start").fill("2027-01-01");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("table", { name: "January 2027" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("table", { name: "January 2027" }).getByRole("cell", { name: "4 January 2027, Alex", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Calendar settings" }).click();
  await expect(page.getByLabel("Calendar start")).toHaveValue("2027-01-04");
});

