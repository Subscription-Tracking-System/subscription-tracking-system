import { markTourPending } from "./Tour";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiProblem, NetworkError, api } from "../api/client";
import { useI18n, type MessageKey } from "../i18n";
import { signIn, signOutReason } from "../lib/session";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";

type Mode = "login" | "register";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Problem codes of /auth/* shown in the UI language (the code never changes with the locale). */
const ERRORS: Record<string, MessageKey> = {
  INVALID_CREDENTIALS: "auth.err.invalid",
  EMAIL_TAKEN: "auth.err.taken",
  TOO_MANY_ATTEMPTS: "auth.err.tooMany",
  INVALID_INPUT: "auth.err.input",
};

/** Sign-in and sign-up (contract v0.6.0). Shown whenever there is no session. */
export function AuthScreen() {
  const { t, locale } = useI18n();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [expired] = useState(() => signOutReason() === "expired");
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => { document.title = `${t(mode === "login" ? "auth.login" : "auth.register")} · ${t("app.name")}`; }, [t, mode]);

  const switchMode = (m: Mode) => { setMode(m); setError(null); };

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (busy) return;
    const addr = email.trim();
    if (!EMAIL.test(addr)) { setError("auth.err.email"); emailRef.current?.focus(); return; }
    if (password.length < 8 || password.length > 128) { setError("auth.err.password"); document.getElementById("a-password")?.focus(); return; }
    setBusy(true);
    setError(null);
    try {
      const r = await (mode === "login" ? api.login : api.register)(locale, { email: addr, password });
      if (mode === "register") markTourPending();
      signIn({ token: r.token, email: r.user.email });
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiProblem) setError(ERRORS[e.problem.code] ?? "auth.err.generic");
      else if (e instanceof NetworkError) setError("api.NETWORK.detail");
      else throw e;
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-top"><LangSwitch /></div>
      <form className="card auth-card" onSubmit={submit} noValidate aria-labelledby="auth-title" aria-busy={busy}>
        <div className="brand auth-brand"><span className="logo" aria-hidden="true"><Logo /></span><span className="brand-name">{t("app.name")}</span></div>
        <h1 id="auth-title">{t(mode === "login" ? "auth.login" : "auth.register")}</h1>
        <p className="help">{t(mode === "login" ? "auth.loginIntro" : "auth.registerIntro")}</p>
        {expired && !error && <p className="notice" role="status">{t("auth.expired")}</p>}
        <div className="form-grid">
          <div className="full">
            <label className="f" htmlFor="a-email">{t("auth.email")}</label>
            <input id="a-email" ref={emailRef} className="input" type="email" autoComplete="email" inputMode="email" autoFocus
              value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={error === "auth.err.email" || undefined} />
          </div>
          <div className="full">
            <label className="f" htmlFor="a-password">{t("auth.password")}</label>
            <div className="pw-row">
              <input id="a-password" className="input" type={show ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="a-password-help" aria-invalid={error === "auth.err.password" || undefined} />
              <button type="button" className="btn ghost small" onClick={() => setShow((s) => !s)} aria-pressed={show}>{t(show ? "auth.hide" : "auth.show")}</button>
            </div>
            <p className="help" id="a-password-help">{t("auth.passwordHint")}</p>
          </div>
          {error && <div className="err-text full" role="alert">{t(error)}</div>}
          <button type="submit" className="btn primary full" disabled={busy}>{t(mode === "login" ? "auth.loginButton" : "auth.registerButton")}</button>
        </div>
        <p className="auth-switch">
          {t(mode === "login" ? "auth.noAccount" : "auth.haveAccount")}{" "}
          <button type="button" className="link-btn" onClick={() => switchMode(mode === "login" ? "register" : "login")}>
            {t(mode === "login" ? "auth.toRegister" : "auth.toLogin")}
          </button>
        </p>
      </form>
    </main>
  );
}
