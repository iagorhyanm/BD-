import { defineConfig, devices } from "@playwright/test";

const PORTA = 3100;
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: { baseURL: `http://localhost:${PORTA}`, screenshot: "only-on-failure", trace: "off" },
  projects: [
    { name: "iphone", use: { ...devices["iPhone 13"], browserName: "chromium" } },
    { name: "android", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npx next dev -p ${PORTA}`,
    port: PORTA,
    reuseExistingServer: true,
    timeout: 180_000,
    env: {
      DATABASE_URL: "mysql://bandinha:bandinha@127.0.0.1:3306/bandinha_e2e",
      UPLOAD_DIR: "./uploads-e2e",
      SETUP_TOKEN: "token-e2e-1234567890",
      SESSION_SECRET: "segredo-e2e",
      APP_URL: `http://localhost:${PORTA}`,
      NEXT_DIST_DIR: ".next-e2e",
    },
  },
});
