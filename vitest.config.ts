import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "tests/stub-server-only.ts"),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/permissoes/**/*.test.ts"],
    environment: "node",
    globalSetup: ["tests/global-setup.ts"],
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 60000,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "mysql://bandinha:bandinha@127.0.0.1:3306/bandinha_teste",
      SESSION_SECRET: "segredo-de-teste-123",
      UPLOAD_DIR: "./uploads-test",
      SETUP_TOKEN: "token-de-setup-teste-123",
      APP_URL: "http://localhost:3000",
    },
  },
});
