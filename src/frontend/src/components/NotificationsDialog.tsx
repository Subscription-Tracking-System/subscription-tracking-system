import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiProblem, NetworkError, api } from "../api/client";
import { REMINDER_DAYS, type NotificationSettings, type ReminderDay } from "../api/types";
import { useI18n, type MessageKey } from "../i18n";
import { browserEnabled, browserPermission, sendTestNotification, setBrowserEnabled, type TestResult } from "../lib/browserNotify";
import { useDialog } from "./useDialog";

interface Props { onClose: () => void; onSaved: (s: NotificationSettings) => void; accountEmail?: string | null }

type Msg = { key: MessageKey; vars?: Record<string, string> } | { text: string };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Message for each failed test notification; a closed prompt (#156) is not a block, only "denied" is. */
const TEST_ERROR: Record<Exclude<TestResult, "sent">, MessageKey> = {
  blocked: "notify.browserBlocked",
  dismissed: "notify.browserDismissed",
  unsupported: "notify.browserUnsupported",
  failed: "notify.browserTestFailed",
};

/** #69: e-mail reminders (server) and browser notifications (this device), 1, 3 or 7 days before. */
export function NotificationsDialog({ onClose, onSaved, accountEmail = null }: Props) {
  const { t, locale } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const [saved, setSaved] = useState<NotificationSettings | null>(null);
  const [email, setEmail] = useState("");
  const [emailOn, setEmailOn] = useState(false);
  const [days, setDays] = useState<ReminderDay[]>([...REMINDER_DAYS]);
  const [browser, setBrowser] = useState(browserEnabled());
  const [error, setError] = useState<Msg | null>(null);
  const [status, setStatus] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(false);
  // #95: the initial GET has its own flag, so a failed load clears aria-busy instead of leaving it on.
  const [loading, setLoading] = useState(true);
  const [perm, setPerm] = useState(browserPermission());
  const testRun = useRef(0); // #155: only the latest test attempt may change the message

  useEffect(() => {
    let live = true;
    api.getNotificationSettings(locale).then((s) => {
      if (!live) return;
      setSaved(s); setEmail(s.email ?? accountEmail ?? ""); setEmailOn(s.emailEnabled); setDays(s.daysBefore);
      setLoading(false);
    }, () => { if (live) { setError({ key: "api.NETWORK.detail" }); setLoading(false); } });
    return () => { live = false; };
    // load once when the dialog opens
  }, []);

  const fail = (e: unknown) => {
    if (e instanceof ApiProblem) setError({ text: e.problem.detail ?? e.problem.title });
    else if (e instanceof NetworkError) setError({ key: "api.NETWORK.detail" });
    else throw e;
  };

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (busy) return;
    const addr = email.trim();
    if ((emailOn || addr) && !EMAIL.test(addr)) { setError({ key: "notify.emailInvalid" }); document.getElementById("n-email")?.focus(); return; }
    if (days.length === 0) { setError({ key: "notify.daysRequired" }); return; }
    setBusy(true);
    setError(null);
    try {
      const s = await api.updateNotificationSettings(locale, { email: addr || null, emailEnabled: emailOn, daysBefore: [...days].sort((a, b) => a - b) });
      await setBrowserEnabled(browser);
      onSaved(s);
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  }

  async function test() {
    setStatus(null);
    setError(null);
    if (!saved?.email) { setError({ key: "notify.saveFirst" }); return; }
    try {
      const r = await api.sendTestNotification(locale);
      setStatus({ key: r.transport === "smtp" ? "notify.testSent" : "notify.testLogged", vars: { to: r.to } });
    } catch (e) { fail(e); }
  }

  /** Shows one notification on this device now, so the user can see that the browser and system allow it. */
  async function testBrowser() {
    setStatus(null);
    setError(null);
    const attempt = ++testRun.current;
    // #155: an error reported after the notification was created replaces the success message.
    const lateError = () => {
      if (testRun.current !== attempt) return;
      setStatus(null);
      setError({ key: "notify.browserTestFailed" });
    };
    const r = await sendTestNotification(t("push.testTitle"), t("push.testBody"), lateError);
    setPerm(browserPermission());
    if (testRun.current !== attempt) return;
    if (r === "sent") setStatus({ key: "notify.browserTestSent" });
    else setError({ key: TEST_ERROR[r] });
  }

  const text = (m: Msg) => ("key" in m ? t(m.key, m.vars) : m.text);
  const toggleDay = (d: ReminderDay) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={ref} className="modal narrow" role="dialog" aria-modal="true" aria-labelledby="nt" aria-describedby="ni" aria-busy={loading || busy}>
        {/* #183: role="dialog" is not allowed on <form>; the form sits inside the dialog. */}
        <form onSubmit={submit} noValidate>
        <h2 id="nt">{t("notify.title")}</h2>
        <p className="help" id="ni">{t("notify.intro")}</p>
        {loading && <p className="help" role="status">{t("notify.loading")}</p>}
        <div className="form-grid">
          <label className="check full">
            <input type="checkbox" checked={emailOn} onChange={(e) => setEmailOn(e.target.checked)} />
            <span>{t("notify.emailEnabled")}</span>
          </label>
          <div className="full">
            <label className="f" htmlFor="n-email">{t("notify.email")}</label>
            <input id="n-email" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" autoFocus />
          </div>
          <fieldset className="full days">
            <legend className="f">{t("notify.days")}</legend>
            {REMINDER_DAYS.map((d) => (
              <label className="check" key={d}>
                <input type="checkbox" checked={days.includes(d)} onChange={() => toggleDay(d)} />
                <span>{t(`notify.day${d}`)}</span>
              </label>
            ))}
          </fieldset>
          <div className="full">
            <label className="check">
              <input type="checkbox" checked={browser} disabled={perm === "unsupported" || perm === "denied"} onChange={(e) => setBrowser(e.target.checked)} />
              <span>{t("notify.browser")}</span>
            </label>
            <p className="help">{perm === "unsupported" ? t("notify.browserUnsupported") : perm === "denied" ? t("notify.browserBlocked") : t("notify.browserHint")}</p>
            {perm !== "unsupported" && perm !== "denied" && (
              <button type="button" className="btn ghost small" onClick={() => void testBrowser()}>{t("notify.browserTest")}</button>
            )}
          </div>
          <div className="full">
            <button type="button" className="btn ghost small" onClick={() => void test()}>{t("notify.test")}</button>
          </div>
          {status && <p className="full ok-text" role="status">{text(status)}</p>}
          {error && <div className="err-text full" role="alert">{text(error)}</div>}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>{t("action.cancel")}</button>
          <button type="submit" className="btn primary" disabled={busy || !saved}>{t("action.save")}</button>
        </div>
        </form>
      </div>
    </div>
  );
}
