import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Ambiente de nuvem já tem um Chromium instalado aqui; no seu computador o Playwright usa o dele.
const chromiumLocal = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;

const PORTA = 3100;
export const E2E_DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgresql://postgres@localhost:5433/curriculo_e2e";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/preparar.ts",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://localhost:${PORTA}`, trace: "off", launchOptions: { executablePath: chromiumLocal } },
  projects: [{ name: "celular", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: `npx next start -p ${PORTA}`,
    port: PORTA,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { MP_ACCESS_TOKEN: "", EMAIL_PROVEDOR: "", APP_ENV: "", SITE_URL: `http://localhost:${PORTA}`, DATABASE_URL: E2E_DATABASE_URL },
  },
});
