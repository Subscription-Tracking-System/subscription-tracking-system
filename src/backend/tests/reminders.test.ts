import nodemailer from "nodemailer";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { openDatabase } from "../src/db/database.js";
import { SqliteBudgetRepository, SqliteNotificationRepository, SqliteSubscriptionRepository } from "../src/db/sqlite-repositories.js";
import { LogMailer, SmtpMailer, type Mail, type Mailer } from "../src/mail/mailer.js";
import { reminderEmail } from "../src/mail/reminder-email.js";
import { InMemoryNotificationRepository } from "../src/repository/notification-repository.js";
import { InMemorySubscriptionRepository } from "../src/repository/subscription-repository.js";
import { dueReminders, NotificationService } from "../src/services/notification-service.js";
import type { Subscription } from "../src/types.js";
import { storage } from "./helpers.js";

const U1 = { Authorization: "Bearer test-token-user-1" };
const U2 = { Authorization: "Bearer test-token-user-2" };
let clock = new Date("2026-11-30T08:00:00Z");
const sub = (id: string, name: string, renewalDate: string, extra: Partial<Subscription> = {}): Subscription => ({
  id, name, price: 99.99, currency: "TRY", billingCycle: "MONTHLY", renewalDate, status: "ACTIVE", category: "MUSIC", ...extra,
});

class FakeMailer implements Mailer {
  readonly transport = "smtp" as const;
  sent: Mail[] = [];
  fail = false;
  async send(m: Mail) {
    if (this.fail) throw new Error("SMTP down");
    this.sent.push(m);
  }
}

function setup() {
  const mailer = new FakeMailer();
  const now = () => clock;
  if (storage === "sqlite") {
    const db = openDatabase(":memory:");
    const built = buildApp({ now, mailer, repo: new SqliteSubscriptionRepository(db, now), budgets: new SqliteBudgetRepository(db, now), notifications: new SqliteNotificationRepository(db, now) });
    return { ...built, mailer };
  }
  return { ...buildApp({ now, mailer }), mailer };
}

beforeEach(() => { clock = new Date("2026-11-30T08:00:00Z"); });

describe("which reminders are due (#69)", () => {
  const today = new Date("2026-11-30T08:00:00Z");

  it("finds payments exactly 1, 3 and 7 days ahead, as chosen", () => {
    const subs = [sub("A", "Spotify", "2026-12-01T00:00:00Z"), sub("B", "Netflix", "2026-12-03T00:00:00Z"), sub("C", "Disney+", "2026-12-07T00:00:00Z"), sub("D", "Later", "2026-12-05T00:00:00Z")];
    expect(dueReminders(subs, [1, 3, 7], today).map((r) => [r.name, r.daysBefore, r.dueDate])).toEqual([
      ["Spotify", 1, "2026-12-01"], ["Netflix", 3, "2026-12-03"], ["Disney+", 7, "2026-12-07"],
    ]);
    expect(dueReminders(subs, [3], today).map((r) => r.name)).toEqual(["Netflix"]);
  });

  it("follows the payment schedule: monthly repeats, yearly only in its month, the 31st on the month end", () => {
    expect(dueReminders([sub("A", "Monthly", "2026-10-01T00:00:00Z")], [1], today)).toHaveLength(1); // 1 Dec is a monthly repeat
    expect(dueReminders([sub("A", "Yearly", "2025-12-01T00:00:00Z", { billingCycle: "YEARLY" })], [1], today)).toHaveLength(1);
    expect(dueReminders([sub("A", "Yearly", "2026-01-01T00:00:00Z", { billingCycle: "YEARLY" })], [1], today)).toHaveLength(0);
    expect(dueReminders([sub("A", "Month end", "2026-01-31T00:00:00Z")], [1], new Date("2027-02-27T10:00:00Z"))[0]?.dueDate).toBe("2027-02-28");
  });

  it("reminds about the end of a free trial and skips payments before it", () => {
    const s = sub("A", "Trial", "2026-12-01T00:00:00Z", { trialEndsAt: "2026-12-03T00:00:00Z" });
    expect(dueReminders([s], [1, 3, 7], today).map((r) => [r.kind, r.dueDate])).toEqual([["TRIAL_END", "2026-12-03"]]);
  });

  it("ignores paused and cancelled subscriptions", () => {
    expect(dueReminders([sub("A", "P", "2026-12-01T00:00:00Z", { status: "PAUSED" }), sub("B", "C", "2026-12-01T00:00:00Z", { status: "CANCELLED" })], [1], today)).toEqual([]);
  });
});

describe("reminder e-mails (#69)", () => {
  it("are written in the user's language with money and dates formatted", () => {
    const items = [
      { kind: "PAYMENT" as const, subscriptionId: "A", name: "Spotify", dueDate: "2026-12-01", daysBefore: 1 as const, price: 59.99, currency: "TRY" as const },
      { kind: "TRIAL_END" as const, subscriptionId: "B", name: "Disney+", dueDate: "2026-12-03", daysBefore: 3 as const, price: 134.99, currency: "TRY" as const },
    ];
    const nb = (t: string) => t.replace(/[\u00a0\u202f]/g, " ");
    const tr = reminderEmail(items, "tr-TR");
    expect(tr.subject).toBe("Hatırlatma: 2 yaklaşan ödeme");
    expect(nb(tr.text)).toContain("- Spotify: 1 Aralık 2026 tarihinde ₺59,99 (1 gün sonra)");
    expect(tr.text).toContain("ücretsiz deneme 3 Aralık 2026 tarihinde bitiyor");
    const en = reminderEmail(items.slice(0, 1), "en-US");
    expect(en.subject).toBe("Reminder: Spotify");
    expect(nb(en.text)).toContain("- Spotify: TRY 59.99 on December 1, 2026 (in 1 day)");
  });
});

describe("reminder settings API (#69)", () => {
  it("returns defaults until saved, then the saved settings in the request language", async () => {
    const { app } = setup();
    expect((await request(app).get("/notifications/settings").set(U1)).body).toEqual({ email: null, emailEnabled: false, daysBefore: [1, 3, 7], locale: "en-US" });
    const saved = await request(app).put("/notifications/settings").set({ ...U1, "Accept-Language": "tr-TR" }).send({ email: " furkan@example.com ", emailEnabled: true, daysBefore: [7, 1] });
    expect(saved.body).toEqual({ email: "furkan@example.com", emailEnabled: true, daysBefore: [1, 7], locale: "tr-TR" });
    expect((await request(app).get("/notifications/settings").set(U1)).body).toEqual(saved.body);
    expect((await request(app).get("/notifications/settings").set(U2)).body.emailEnabled).toBe(false);
  });

  it("rejects bad settings with a localized 400", async () => {
    const { app } = setup();
    const bad = async (body: unknown) => (await request(app).put("/notifications/settings").set({ ...U1, "Accept-Language": "tr-TR" }).send(body as object)).body;
    expect((await bad({ emailEnabled: true, daysBefore: [1] })).detail).toBe("E-posta hatırlatmaları için geçerli bir e-posta adresi girin.");
    expect((await bad({ email: "not-an-email", emailEnabled: false, daysBefore: [1] })).code).toBe("INVALID_INPUT");
    for (const body of [{ emailEnabled: "yes", daysBefore: [1] }, { emailEnabled: false, daysBefore: [] }, { emailEnabled: false, daysBefore: [2] },
      { emailEnabled: false, daysBefore: [1, 1] }, { emailEnabled: false }, { emailEnabled: false, daysBefore: [1], extra: 1 }, [1]]) {
      expect((await bad(body)).status).toBe(400);
    }
  });

  it("sends a test e-mail to the saved address, 400 without one", async () => {
    const { app, mailer } = setup();
    expect((await request(app).post("/notifications/test").set(U1)).status).toBe(400);
    await request(app).put("/notifications/settings").set(U1).send({ email: "a@example.com", emailEnabled: false, daysBefore: [1] });
    const r = await request(app).post("/notifications/test").set({ ...U1, "Accept-Language": "tr-TR" });
    expect([r.status, r.body]).toEqual([202, { to: "a@example.com", transport: "smtp" }]);
    expect(mailer.sent).toEqual([expect.objectContaining({ to: "a@example.com", subject: "Abonelik Takip Sistemi'nden deneme e-postası" })]);
  });

  it("answers a failing SMTP server with a 500 problem, without details", async () => {
    const { app, mailer } = setup();
    await request(app).put("/notifications/settings").set(U1).send({ email: "a@example.com", emailEnabled: false, daysBefore: [1] });
    mailer.fail = true;
    const spy = console.error;
    console.error = () => undefined;
    try {
      const r = await request(app).post("/notifications/test").set(U1);
      expect([r.status, r.body.code]).toEqual([500, "INTERNAL_ERROR"]);
      expect(JSON.stringify(r.body)).not.toContain("SMTP down");
    } finally {
      console.error = spy;
    }
  });
});

describe("reminder run (#69)", () => {
  const add = (app: Parameters<typeof request>[0], body: Record<string, unknown>, who = U1) =>
    request(app).post("/subscriptions").set(who).send({ price: 59.99, currency: "TRY", billingCycle: "MONTHLY", ...body });

  it("sends one e-mail per user with the due reminders, and never the same reminder twice", async () => {
    const { app, notifications, mailer } = setup();
    await add(app, { name: "Spotify", renewalDate: "2026-12-01T00:00:00Z" });
    await add(app, { name: "Netflix", renewalDate: "2026-12-07T00:00:00Z" });
    await add(app, { name: "Not due", renewalDate: "2026-12-05T00:00:00Z" });
    await request(app).put("/notifications/settings").set(U1).send({ email: "u1@example.com", emailEnabled: true, daysBefore: [1, 3, 7] });
    await add(app, { name: "Theirs", renewalDate: "2026-12-01T00:00:00Z" }, U2); // user 2 has reminders off

    expect(await notifications.runOnce()).toEqual({ users: 1, emails: 1, reminders: 2, failures: 0 });
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]!.to).toBe("u1@example.com");
    expect(mailer.sent[0]!.text).toContain("Spotify");
    expect(mailer.sent[0]!.text).toContain("Netflix");
    expect(mailer.sent[0]!.text).not.toContain("Not due");

    expect(await notifications.runOnce()).toEqual({ users: 1, emails: 0, reminders: 0, failures: 0 }); // hourly re-run, same day
    clock = new Date("2026-12-02T08:00:00Z"); // Not due is now 3 days ahead
    expect((await notifications.runOnce()).reminders).toBe(1);
    expect(mailer.sent[1]!.subject).toBe("Reminder: Not due");
  });

  it("retries after a failed send and keeps going for other users", async () => {
    const { app, notifications, mailer } = setup();
    await add(app, { name: "Spotify", renewalDate: "2026-12-01T00:00:00Z" });
    await request(app).put("/notifications/settings").set(U1).send({ email: "u1@example.com", emailEnabled: true, daysBefore: [1] });
    mailer.fail = true;
    const errors: string[] = [];
    const svc = notifications as unknown as { log: (m: string) => void };
    svc.log = (m) => errors.push(m);
    expect(await notifications.runOnce()).toEqual({ users: 1, emails: 0, reminders: 0, failures: 1 });
    expect(errors[0]).toContain("SMTP down");
    mailer.fail = false;
    expect((await notifications.runOnce()).emails).toBe(1);
  });

  it("does nothing for users who switched e-mail off", async () => {
    const { app, notifications, mailer } = setup();
    await add(app, { name: "Spotify", renewalDate: "2026-12-01T00:00:00Z" });
    await request(app).put("/notifications/settings").set(U1).send({ email: "u1@example.com", emailEnabled: false, daysBefore: [1] });
    expect(await notifications.runOnce()).toEqual({ users: 0, emails: 0, reminders: 0, failures: 0 });
    expect(mailer.sent).toEqual([]);
  });
});

describe("mail transports", () => {
  it("SMTP mailer hands the e-mail to nodemailer with the sender", async () => {
    const transporter = nodemailer.createTransport({ jsonTransport: true });
    const sent: unknown[] = [];
    const orig = transporter.sendMail.bind(transporter);
    transporter.sendMail = (async (m: Parameters<typeof orig>[0]) => { const info = await orig(m); sent.push(JSON.parse((info as { message: string }).message)); return info; }) as typeof transporter.sendMail;
    await new SmtpMailer(transporter, "Team 5 <t5@example.com>").send({ to: "a@example.com", subject: "S", text: "T" });
    expect(sent[0]).toMatchObject({ subject: "S", text: "T", to: [{ address: "a@example.com" }], from: { address: "t5@example.com" } });
    expect(new SmtpMailer("smtp://localhost:1025", "x@example.com").transport).toBe("smtp");
  });

  it("log mailer writes the e-mail to the log", async () => {
    const lines: string[] = [];
    const m = new LogMailer((l) => lines.push(l));
    await m.send({ to: "a@example.com", subject: "S", text: "T" });
    expect(m.transport).toBe("log");
    expect(lines[0]).toContain("to=a@example.com");
  });

  it("in-memory and SQLite settings stores agree", () => {
    const db = openDatabase(":memory:");
    for (const repo of [new InMemoryNotificationRepository(), new SqliteNotificationRepository(db)]) {
      if (repo instanceof SqliteNotificationRepository) new SqliteSubscriptionRepository(db).save("u1", sub("S1", "x", "2026-12-01T00:00:00Z"));
      repo.save("u1", { email: "a@example.com", emailEnabled: true, daysBefore: [1, 7], locale: "tr-TR" });
      expect(repo.find("u1")).toEqual({ email: "a@example.com", emailEnabled: true, daysBefore: [1, 7], locale: "tr-TR" });
      expect(repo.listEmailEnabled().map((x) => x.userId)).toEqual(["u1"]);
      const key = { userId: "u1", subscriptionId: "S1", kind: "PAYMENT" as const, dueDate: "2026-12-01", daysBefore: 1 as const };
      expect(repo.wasSent(key)).toBe(false);
      repo.markSent(key, "2026-11-30T00:00:00Z");
      repo.markSent(key, "2026-11-30T01:00:00Z");
      expect(repo.wasSent(key)).toBe(true);
      expect(repo.wasSent({ ...key, daysBefore: 3 })).toBe(false);
    }
    expect(new NotificationService(new InMemoryNotificationRepository(), new InMemorySubscriptionRepository(), new LogMailer(() => undefined)).transport).toBe("log");
  });
});
