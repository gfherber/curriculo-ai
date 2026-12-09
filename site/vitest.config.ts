import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@marca": path.resolve(import.meta.dirname, "../marca.json"),
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/integracao/**/*.test.ts"],
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgresql://postgres@localhost:5433/curriculo_test",
      APP_ENV: "",
      MP_ACCESS_TOKEN: "",
    },
    globalSetup: ["tests/preparar-banco.ts"],
    fileParallelism: false,
  },
});
