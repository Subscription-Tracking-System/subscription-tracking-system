import { describe, expect, it } from "vitest";
import { ApiError } from "../src/errors.js";
import { normalizeName } from "../src/domain/name-normalizer.js";
import { DuplicateNameError, InMemorySubscriptionRepository } from "../src/repository/subscription-repository.js";
import { SubscriptionService } from "../src/services/subscription-service.js";
import type { NewSubscription } from "../src/types.js";

const data = (name: string): NewSubscription => ({ name, price: 10, currency: "TRY", billingCycle: "MONTHLY", renewalDate: "2026-12-01T00:00:00Z", category: "OTHER" });
const code = (fn: () => unknown) => { try { fn(); } catch (e) { return e instanceof ApiError ? `${e.status} ${e.code}` : String(e); } return "no error"; };

describe("Name Normalizer (BR-05)", () => {
  it("trims and folds case without locale rules", () => {
    expect(normalizeName("  NetFLIX ")).toBe("netflix");
    expect(normalizeName("İstanbul")).not.toBe(normalizeName("istanbul")); // Q4, pending the PO's decision
  });
});

describe("Subscription Repository", () => {
  it("enforces unique normalized names per user inside save(), even without a prior check (NFR-REL-03)", () => {
    const repo = new InMemorySubscriptionRepository();
    repo.save("u1", { id: "A", ...data("Netflix"), status: "ACTIVE" });
    expect(() => repo.save("u1", { id: "B", ...data(" netflix "), status: "ACTIVE" })).toThrow(DuplicateNameError);
    expect(() => repo.save("u2", { id: "C", ...data("Netflix"), status: "ACTIVE" })).not.toThrow();
    expect(() => repo.save("u1", { id: "A", ...data("NETFLIX"), status: "PAUSED" })).not.toThrow(); // same id: rename to itself
    expect(repo.findByUser("u1")).toHaveLength(1);
    expect(repo.findById("u1", "A")!.status).toBe("PAUSED");
  });

  it("returns copies, so callers cannot change stored data by accident", () => {
    const repo = new InMemorySubscriptionRepository();
    const saved = repo.save("u1", { id: "A", ...data("Netflix"), status: "ACTIVE" });
    saved.name = "changed";
    repo.findByUser("u1")[0]!.name = "changed";
    expect(repo.findById("u1", "A")!.name).toBe("Netflix");
  });

  it("scopes every read and delete by user (BR-06)", () => {
    const repo = new InMemorySubscriptionRepository();
    repo.save("u1", { id: "A", ...data("Netflix"), status: "ACTIVE" });
    expect(repo.findById("u2", "A")).toBeUndefined();
    expect(repo.delete("u2", "A")).toBe(false);
    expect(repo.delete("u1", "A")).toBe(true);
    expect(repo.delete("u1", "A")).toBe(false);
  });

  it("issues new unique ids", () => {
    const repo = new InMemorySubscriptionRepository();
    expect(repo.nextId()).not.toBe(repo.nextId());
  });
});

describe("Subscription Service", () => {
  it("creates ACTIVE subscriptions and rejects duplicates with 409 (FR-02, BR-05)", () => {
    const s = new SubscriptionService(new InMemorySubscriptionRepository());
    expect(s.create("u1", data("Netflix")).status).toBe("ACTIVE");
    expect(code(() => s.create("u1", data(" NETFLIX")))).toBe("409 DUPLICATE_SUBSCRIPTION");
  });

  it("returns 404 for unknown ids on get, update and delete (FR-12)", () => {
    const s = new SubscriptionService(new InMemorySubscriptionRepository());
    expect(code(() => s.get("u1", "X"))).toBe("404 SUBSCRIPTION_NOT_FOUND");
    expect(code(() => s.update("u1", "X", { price: 1 }))).toBe("404 SUBSCRIPTION_NOT_FOUND");
    expect(code(() => s.delete("u1", "X"))).toBe("404 SUBSCRIPTION_NOT_FOUND");
  });

  it("updates partially and keeps the id", () => {
    const s = new SubscriptionService(new InMemorySubscriptionRepository());
    const a = s.create("u1", data("Netflix"));
    expect(s.update("u1", a.id, { price: 20, status: "PAUSED" })).toEqual({ ...a, price: 20, status: "PAUSED" });
  });

  it("maps a clash detected by the repository to 409 (two requests passed the first check)", () => {
    const repo = new InMemorySubscriptionRepository();
    const s = new SubscriptionService(repo);
    const original = repo.existsByNormalizedName.bind(repo);
    s.create("u1", data("Netflix"));
    repo.existsByNormalizedName = () => false; // simulate the race: the pre-check saw no clash
    expect(code(() => s.create("u1", data("netflix")))).toBe("409 DUPLICATE_SUBSCRIPTION");
    repo.existsByNormalizedName = original;
  });

  it("does not hide unexpected repository errors", () => {
    const repo = new InMemorySubscriptionRepository();
    repo.save = () => { throw new Error("disk full"); };
    expect(code(() => new SubscriptionService(repo).create("u1", data("A")))).toBe("Error: disk full");
  });
});
