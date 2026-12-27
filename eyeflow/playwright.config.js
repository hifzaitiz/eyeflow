// Playwright configuration.
//
// Serves the project folder on 5501 (a separate port from the one used
// for manual testing, so running the suite never fights with a server
// you already have open) and runs every spec against Chromium.
const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 20000,
  expect: { timeout: 5000 },
  // The dwell tests measure real elapsed time, so running many workers
  // at once makes them flaky through CPU contention rather than through
  // any fault in the page. Two workers, in order.
  fullyParallel: false,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:5501",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "python tools/serve.py 5501",
    url: "http://127.0.0.1:5501/index.html",
    reuseExistingServer: true,
    timeout: 30000,
  },
});
