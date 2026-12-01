import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

// The UI calls the API on the same origin. In `npm run dev` and `npm run preview`, Vite forwards the
// API paths to VITE_API_URL. In production the API serves the built UI (STATIC_DIR), or the UI is
// built with VITE_API_BASE pointing at the API and the API lists the UI origin in CORS_ORIGINS.
const api = process.env.VITE_API_URL ?? "http://localhost:8000";
const proxy = Object.fromEntries(["/auth", "/subscriptions", "/dashboard", "/budget", "/notifications"].map((p) => [p, api]));
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      all: true,
      include: ["src/**/*.{ts,tsx}"],
      exclude: [...configDefaults.exclude, "src/**/*.test.{ts,tsx}", "src/test/**", "src/**/*.d.ts"],
      reporter: ["text", "html", "json-summary"],
    },
  },
});
