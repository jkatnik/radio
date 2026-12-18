import { defineConfig, devices } from "@playwright/test";

// The production build, offline: the directory and the streams are faked in the tests.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  use: { baseURL: "http://localhost:4175", locale: "pl-PL", serviceWorkers: "block", trace: "retain-on-failure" },
  projects: [
    { name: "Pixel 7", use: { ...devices["Pixel 7"] } },
    { name: "iPhone 14", use: { ...devices["iPhone 14"] } },
  ],
  webServer: { command: "npm run build && npm run preview -- --strictPort", url: "http://localhost:4175", reuseExistingServer: false },
});
