import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { migrate, openDatabase, transaction } from "../src/db/database.js";
import { MIGRATIONS } from "../src/db/migrations.js";
import { SqliteBudgetRepository, SqliteSubscriptionRepository } from "../src/db/sqlite-repositories.js";
import { InMemoryBudgetRepository } from "../src/repository/budget-repository.js";
import { DuplicateNameError, InMemorySubscriptionRepository, type SubscriptionRepository } from "../src/repository/subscription-repository.js";
import type { BudgetRepository } from "../src/repository/budget-repository.js";
import type { Subscription } from "../src/types.js";

const dir = mkdtempSync(join(tmpdir(), "sts-db-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const U1 = { Authorization: "Bearer test-token-user-1" };
const sub = (id: string, name: string, extra: Partial<Subscription> = {}): Subscription => ({
  id, name, price: 15.99, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", status: "ACTIVE", category: "VIDEO", ...extra,
});

const storages: [string, () => { subs: SubscriptionRepository; budgets: BudgetRepository }][] = [
  ["in memory", () => ({ subs: new InMemorySubscriptionRepository(), budgets: new InMemoryBudgetRepository() })],
  ["SQLite", () => { const db = openDatabase(":memory:"); return { subs: new SqliteSubscriptionRepository(db), budgets: new SqliteBudgetRepository(db) }; }],
];

describe.each(storages)("repository contract (%s)", (_name, make) => {
  it("stores, reads, updates and deletes per user", () => {
    const { subs } = make();
    const id = subs.nextId();
    expect(subs.save("u1", sub(id, "Netflix", { trialEndsAt: "2026-12-10T00:00:00Z" }))).toEqual(sub(id, "Netflix", { trialEndsAt: "2026-12-10T00:00:00Z" }));
    expect(subs.findById("u2", id)).toBeUndefined();
    subs.save("u1", { ...sub(id, "Netflix"), price: 17.99, status: "PAUSED" });
    expect(subs.findById("u1", id)).toEqual({ ...sub(id, "Netflix"), price: 17.99, status: "PAUSED" }); // trial removed
    expect(subs.findByUser("u1", "ACTIVE")).toEqual([]);
    expect(subs.findByUser("u1", "PAUSED")).toHaveLength(1);
    expect(subs.delete("u2", id)).toBe(false);
    expect(subs.delete("u1", id)).toBe(true);
    expect(subs.findByUser("u1")).toEqual([]);
  });

  it("keeps the order of creation", () => {
    const { subs } = make();
    for (const n of ["C", "A", "B"]) subs.save("u1", sub(subs.nextId(), n));
    expect(subs.findByUser("u1").map((s) => s.name)).toEqual(["C", "A", "B"]);
  });

  it("enforces the unique normalized name per user", () => {
    const { subs } = make();
    const a = subs.nextId();
    subs.save("u1", sub(a, "Netflix"));
    expect(() => subs.save("u1", sub(subs.nextId(), "  NETFLIX "))).toThrow(DuplicateNameError);
    expect(() => subs.save("u2", sub(subs.nextId(), "Netflix"))).not.toThrow();
    expect(() => subs.save("u1", sub(a, "netflix"))).not.toThrow(); // renaming itself
    expect(subs.existsByNormalizedName("u1", "netflix")).toBe(true);
    expect(subs.existsByNormalizedName("u1", "netflix", a)).toBe(false);
  });

  it("keeps the last price change and drops it with the subscription", () => {
    const { subs } = make();
    const id = subs.nextId();
    subs.save("u1", sub(id, "A"));
    subs.recordPriceChange("u1", { subscriptionId: id, oldPrice: 1, newPrice: 2, currency: "USD", changedAt: "2026-11-01T00:00:00.000Z" });
    subs.recordPriceChange("u1", { subscriptionId: id, oldPrice: 2, newPrice: 3, currency: "USD", changedAt: "2026-11-02T00:00:00.000Z" });
    expect(subs.findPriceChanges("u1")).toEqual([{ subscriptionId: id, oldPrice: 2, newPrice: 3, currency: "USD", changedAt: "2026-11-02T00:00:00.000Z" }]);
    expect(subs.findPriceChanges("u2")).toEqual([]);
    subs.delete("u1", id);
    expect(subs.findPriceChanges("u1")).toEqual([]);
  });

  it("stores one budget per user", () => {
    const { budgets } = make();
    expect(budgets.find("u1")).toBeUndefined();
    budgets.save("u1", { amount: 1500, currency: "TRY" });
    budgets.save("u1", { amount: 30, currency: "USD" });
    expect(budgets.find("u1")).toEqual({ amount: 30, currency: "USD" });
    expect(budgets.find("u2")).toBeUndefined();
    expect(budgets.delete("u1")).toBe(true);
    expect(budgets.delete("u1")).toBe(false);
  });

  it("keeps prices exactly (no float drift through the database)", () => {
    const { subs } = make();
    const prices = [0, 0.01, 0.1 + 0.2, 15.99, 999999.99, 1 / 3];
    prices.forEach((p, i) => subs.save("u1", sub(subs.nextId(), `S${i}`, { price: p })));
    expect(subs.findByUser("u1").map((s) => s.price)).toEqual(prices);
  });
});

describe("SQLite database", () => {
  it("keeps all data after the app restarts (persistence and recovery, #65)", async () => {
    const file = join(dir, "restart.db");
    const start = () => {
      const db = openDatabase(file);
      return { db, app: createApp({ repo: new SqliteSubscriptionRepository(db), budgets: new SqliteBudgetRepository(db) }) };
    };
    let { db, app } = start();
    const created = await request(app).post("/subscriptions").set(U1)
      .send({ name: "Netflix", price: 15.99, currency: "USD", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", category: "VIDEO", trialEndsAt: "2026-12-05T00:00:00Z" });
    await request(app).patch(`/subscriptions/${created.body.id}`).set(U1).send({ price: 17.99 });
    await request(app).put("/budget").set(U1).send({ amount: 1000, currency: "TRY" });
    db.close();

    ({ db, app } = start()); // a new process would do exactly this
    expect((await request(app).get(`/subscriptions/${created.body.id}`).set(U1)).body)
      .toEqual({ ...created.body, price: 17.99 });
    expect((await request(app).get("/budget").set(U1)).body).toEqual({ amount: 1000, currency: "TRY" });
    expect((await request(app).get("/dashboard/insights").set(U1)).body.some((i: { type: string }) => i.type === "PRICE_INCREASE")).toBe(true);
    const next = await request(app).post("/subscriptions").set(U1)
      .send({ name: "Spotify", price: 1, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z" });
    expect(next.body.id).not.toBe(created.body.id); // the id sequence continues
    db.close();
  });

  it("creates the schema once and records its version", () => {
    const file = join(dir, "schema.db");
    openDatabase(file).close();
    const db = openDatabase(file); // second open applies nothing
    expect(db.prepare("SELECT version FROM schema_version ORDER BY version").all()).toEqual(MIGRATIONS.map((_, i) => ({ version: i + 1 })));
    const tables = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string }[]).map((t) => t.name);
    expect(tables).toEqual(expect.arrayContaining(["budgets", "counters", "price_changes", "schema_version", "subscriptions", "users"]));
    expect(migrate(db)).toBe(MIGRATIONS.length);
    db.close();
  });

  it("refuses a database made by a newer version of the app", () => {
    const db = openDatabase(":memory:");
    db.prepare("INSERT INTO schema_version (version) VALUES (?)").run(MIGRATIONS.length + 1);
    expect(() => migrate(db)).toThrow(/newer than this app/);
  });

  it("checks values and ownership in the schema itself", () => {
    const db = openDatabase(":memory:");
    const repo = new SqliteSubscriptionRepository(db);
    repo.save("u1", sub("SUB-1", "A"));
    const insert = (cols: string) => () => db.exec(`INSERT INTO subscriptions (id, user_id, name, name_key, price, currency, billing_cycle, renewal_date, status, category, created_at, updated_at) VALUES ${cols}`);
    expect(insert("('X1','u1','B','b',-1,'TRY','MONTHLY','2026-12-01T00:00:00Z','ACTIVE','OTHER','t','t')")).toThrow(/CHECK/);
    expect(insert("('X2','u1','B','b',1,'GBP','MONTHLY','2026-12-01T00:00:00Z','ACTIVE','OTHER','t','t')")).toThrow(/CHECK/);
    expect(insert("('X3','u1','B','b',1,'TRY','MONTHLY','2026-12-01T00:00:00Z','ACTIVE','FOOD','t','t')")).toThrow(/CHECK/);
    expect(insert("('X4','nobody','B','b',1,'TRY','MONTHLY','2026-12-01T00:00:00Z','ACTIVE','OTHER','t','t')")).toThrow(/FOREIGN KEY/);
    expect(() => repo.save("u2", sub("SUB-1", "Hijack"))).toThrow(/another user/);
    expect(repo.findById("u1", "SUB-1")!.name).toBe("A");
  });

  it("rolls a failed transaction back completely", () => {
    const db = openDatabase(":memory:");
    expect(() => transaction(db, () => {
      db.prepare("INSERT INTO users (id, created_at) VALUES ('x', 't')").run();
      throw new Error("boom");
    })).toThrow("boom");
    expect(db.prepare("SELECT COUNT(*) AS n FROM users").get()).toEqual({ n: 0 });
  });

  it("answers the health check with 503 when the database is gone", async () => {
    const db = openDatabase(":memory:");
    const app = createApp({ repo: new SqliteSubscriptionRepository(db), healthCheck: () => { db.prepare("SELECT 1").get(); } });
    expect((await request(app).get("/health")).status).toBe(200);
    db.close();
    const errors: unknown[] = [];
    const spy = console.error;
    console.error = (...a: unknown[]) => errors.push(a);
    try {
      const res = await request(app).get("/health");
      expect([res.status, res.body]).toEqual([503, { status: "unavailable" }]);
    } finally {
      console.error = spy;
    }
  });

  it("is used by the server when DB_PATH is set", async () => {
    const { loadConfig } = await import("../src/config.js");
    expect(loadConfig({ DB_PATH: " /data/app.db " }).dbPath).toBe("/data/app.db");
  });
});
