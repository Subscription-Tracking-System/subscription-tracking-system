import { defineConfig } from "vitest/config";

// Every test file runs twice: once with the in-memory repositories and once with SQLite
// (tests/helpers.ts reads TEST_STORAGE), so both storages keep the same behaviour.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    coverage: { include: ["src/**/*.ts"], exclude: ["src/server.ts"] },
    projects: [
      { extends: true, test: { name: "memory" } },
      { extends: true, test: { name: "sqlite", env: { TEST_STORAGE: "sqlite" } } },
    ],
  },
});
