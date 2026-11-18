import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In development the UI calls the API through the same origin; Vite forwards these paths to the backend.
const api = process.env.VITE_API_URL ?? "http://localhost:8000";
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/subscriptions": api, "/dashboard": api } },
  test: { include: ["src/**/*.test.{ts,tsx}"] },
});
