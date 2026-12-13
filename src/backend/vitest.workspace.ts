import { defineWorkspace } from "vitest/config";

// Every test file runs twice: once with the in-memory repositories and once with SQLite
// (tests/helpers.ts reads TEST_STORAGE), so both storages keep the same behaviour.
export default defineWorkspace([
  { extends: "./vitest.config.ts", test: { name: "memory" } },
  { extends: "./vitest.config.ts", test: { name: "sqlite", env: { TEST_STORAGE: "sqlite" } } },
]);
