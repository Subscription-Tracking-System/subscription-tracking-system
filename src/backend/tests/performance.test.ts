import { performance } from "node:perf_hooks";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { LogMailer } from "../src/mail/mailer.js";
import { createTestApp as createApp } from "./helpers.js";

/**
 * NFR-PRF-01: with 1,000 subscriptions, 95% of requests must complete in under 500 ms.
 * Setup (creating the subscriptions) is not measured. Each endpoint is warmed up first.
 */
const SUBSCRIPTION_COUNT = 1000;
const REQUESTS_PER_ENDPOINT = 100;
const WARMUP_REQUESTS = 5;
const P95_LIMIT_MS = 500;

const U1 = { Authorization: "Bearer test-token-user-1" };

function percentile(sortedMs: number[], p: number): number {
  const index = Math.ceil(p * sortedMs.length) - 1;
  return sortedMs[Math.max(0, index)]!;
}

describe("NFR-PRF-01: performance with 1,000 subscriptions", () => {
  it("serves 95% of requests in under 500 ms", async () => {
    const app = createApp({ now: () => new Date("2026-11-30T12:00:00Z"), mailer: new LogMailer(() => undefined) });
    const currencies = ["TRY", "USD", "EUR"];
    const cycles = ["MONTHLY", "YEARLY"];
    const categories = ["MUSIC", "VIDEO"];

    let firstId = "";
    for (let i = 0; i < SUBSCRIPTION_COUNT; i++) {
      const res = await request(app)
        .post("/subscriptions")
        .set(U1)
        .send({
          name: `Perf Subscription ${String(i).padStart(4, "0")}`,
          price: 10 + (i % 90),
          currency: currencies[i % currencies.length],
          billingCycle: cycles[i % cycles.length],
          renewalDate: "2026-12-01T00:00:00Z",
          category: categories[i % categories.length],
        });
      expect(res.status, `create #${i}: ${JSON.stringify(res.body)}`).toBe(201);
      if (i === 0) firstId = res.body.id as string;
    }

    const endpoints = [
      { label: "GET /subscriptions", path: "/subscriptions" },
      { label: "GET /subscriptions/{id}", path: `/subscriptions/${firstId}` },
      { label: "GET /dashboard/summary", path: "/dashboard/summary" },
      { label: "GET /dashboard/forecast", path: "/dashboard/forecast" },
      { label: "GET /dashboard/insights", path: "/dashboard/insights" },
    ];

    const rows: Record<string, string | number>[] = [];
    const allTimes: number[] = [];
    const failures: string[] = [];

    for (const ep of endpoints) {
      for (let i = 0; i < WARMUP_REQUESTS; i++) await request(app).get(ep.path).set(U1);
      const times: number[] = [];
      for (let i = 0; i < REQUESTS_PER_ENDPOINT; i++) {
        const start = performance.now();
        const res = await request(app).get(ep.path).set(U1);
        times.push(performance.now() - start);
        expect(res.status, ep.label).toBe(200);
      }
      const sorted = [...times].sort((a, b) => a - b);
      const p95 = percentile(sorted, 0.95);
      allTimes.push(...times);
      rows.push({
        endpoint: ep.label,
        requests: times.length,
        "p50 (ms)": Number(percentile(sorted, 0.5).toFixed(1)),
        "p95 (ms)": Number(p95.toFixed(1)),
        "max (ms)": Number(sorted[sorted.length - 1]!.toFixed(1)),
      });
      if (p95 >= P95_LIMIT_MS) failures.push(`${ep.label}: p95 ${p95.toFixed(1)} ms`);
    }

    const allSorted = [...allTimes].sort((a, b) => a - b);
    const overallP95 = percentile(allSorted, 0.95);
    rows.push({
      endpoint: "ALL REQUESTS",
      requests: allSorted.length,
      "p50 (ms)": Number(percentile(allSorted, 0.5).toFixed(1)),
      "p95 (ms)": Number(overallP95.toFixed(1)),
      "max (ms)": Number(allSorted[allSorted.length - 1]!.toFixed(1)),
    });

    console.log(`NFR-PRF-01 | storage: ${process.env.TEST_STORAGE ?? "memory"} | ${SUBSCRIPTION_COUNT} subscriptions | limit: p95 < ${P95_LIMIT_MS} ms`);
    console.table(rows);

    expect(failures, "endpoints over the limit").toEqual([]);
    expect(overallP95).toBeLessThan(P95_LIMIT_MS);
  }, 180_000);
});


