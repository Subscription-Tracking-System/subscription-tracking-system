import type { DueReminder, Locale } from "../types.js";

const money = (n: number, currency: string, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const day = (d: string, locale: Locale) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

const T = {
  "en-US": {
    subject: (n: number, first: string) => (n === 1 ? `Reminder: ${first}` : `Reminder: ${n} upcoming payments`),
    intro: "Here is what is coming up in your subscriptions:",
    payment: (r: DueReminder, l: Locale) => `- ${r.name}: ${money(r.price, r.currency, l)} on ${day(r.dueDate, l)} (in ${r.daysBefore} ${r.daysBefore === 1 ? "day" : "days"})`,
    trial: (r: DueReminder, l: Locale) => `- ${r.name}: the free trial ends on ${day(r.dueDate, l)} (in ${r.daysBefore} ${r.daysBefore === 1 ? "day" : "days"}). Cancel before then if you do not want to pay ${money(r.price, r.currency, l)}.`,
    footer: "You get this e-mail because reminders are switched on in Subscription Tracking System. You can change the days or switch them off under Notifications.",
    testSubject: "Test e-mail from Subscription Tracking System",
    testText: "E-mail reminders work. You will get a reminder before your payments and free-trial ends.",
  },
  "tr-TR": {
    subject: (n: number, first: string) => (n === 1 ? `Hatırlatma: ${first}` : `Hatırlatma: ${n} yaklaşan ödeme`),
    intro: "Aboneliklerinizde yaklaşanlar:",
    payment: (r: DueReminder, l: Locale) => `- ${r.name}: ${day(r.dueDate, l)} tarihinde ${money(r.price, r.currency, l)} (${r.daysBefore} gün sonra)`,
    trial: (r: DueReminder, l: Locale) => `- ${r.name}: ücretsiz deneme ${day(r.dueDate, l)} tarihinde bitiyor (${r.daysBefore} gün sonra). ${money(r.price, r.currency, l)} ödemek istemiyorsanız bu tarihten önce iptal edin.`,
    footer: "Bu e-postayı Abonelik Takip Sistemi'nde hatırlatmalar açık olduğu için alıyorsunuz. Günleri Bildirimler bölümünden değiştirebilir veya kapatabilirsiniz.",
    testSubject: "Abonelik Takip Sistemi'nden deneme e-postası",
    testText: "E-posta hatırlatmaları çalışıyor. Ödemelerinizden ve ücretsiz denemelerin bitişinden önce hatırlatma alacaksınız.",
  },
} as const;

/** One e-mail with all reminders of a user that are due in this run, in the user's language. */
export function reminderEmail(items: readonly DueReminder[], locale: Locale) {
  const t = T[locale];
  const lines = [...items]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name))
    .map((r) => (r.kind === "PAYMENT" ? t.payment(r, locale) : t.trial(r, locale)));
  return { subject: t.subject(items.length, items[0]?.name ?? ""), text: [t.intro, "", ...lines, "", t.footer].join("\n") };
}

export function testEmail(locale: Locale) {
  const t = T[locale];
  return { subject: t.testSubject, text: `${t.testText}\n\n${t.footer}` };
}
