import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173";
export default defineConfig({
  testDir: "./browser",
  testMatch: "**/*.browser.ts",
  webServer: { command: "npm run editor", url: baseURL },
  use: { baseURL, timezoneId: "America/Chicago" },
});
