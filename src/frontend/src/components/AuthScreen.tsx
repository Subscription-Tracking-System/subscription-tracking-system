import { markTourPending } from "./Tour";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiProblem, NetworkError, api } from "../api/client";
import { useI18n, type MessageKey } from "../i18n";
import { signIn, signOutReason } from "../lib/session";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";

type Mode = "login" | "register" | "forgot" | "reset";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Problem codes of /auth/* shown in the UI language (the code never changes with the locale). */
const ERRORS: Record<string, MessageKey> = {
  INVALID_CREDENTIALS: "auth.err.invalid",
  EMAIL_TAKEN: "auth.err.taken",
  TOO_MANY_ATTEMPTS: "auth.err.tooMany",
  INVALID_INPUT: "auth.err.input",
  INVALID_RESET_TOKEN: "auth.err.resetToken",
};

const TITLE: Record<Mode, MessageKey> = { login: "auth.login", register: "auth.register", forgot: "auth.forgotTitle", reset: "auth.resetTitle" };
const INTRO: Record<Mode, MessageKey> = { login: "auth.loginIntro", register: "auth.registerIntro", forgot: "auth.forgotIntro", reset: "auth.resetIntro" };
const BUTTON: Record<Mode, MessageKey> = { login: "auth.loginButton", register: "auth.registerButton", forgot: "auth.forgotButton", reset: "auth.resetButton" };

/** The token of a reset link (APP_URL/?reset=<token>, contract v0.7.0). Only reads: safe to call twice. */
const readResetToken = (): string | null => new URLSearchParams(window.location.search).get("reset");

/**
 * Takes the token out of the address bar, so it does not stay in the history or leak through the Referer
 * header. Runs in an effect, never in a state initializer: React StrictMode calls initializers twice in
 * development, and the second call would find no token (#140).
 */
function dropResetFromUrl() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("reset")) return;
  url.searchParams.delete("reset");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

/** Sign-in, sign-up (contract v0.6.0) and forgot password (v0.7.0). Shown whenever there is no session. */
export function AuthScreen({ onLeaveReset }: { onLeaveReset?: () => void } = {}) {
  const { t, locale } = useI18n();
  const [resetToken] = useState(readResetToken);
  const [mode, setMode] = useState<Mode>(resetToken ? "reset" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [expired] = useState(() => signOutReason() === "expired");
  const emailRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => { document.title = `${t(TITLE[mode])} · ${t("app.name")}`; }, [t, mode]);
  useEffect(dropResetFromUrl, []);

  const switchMode = (m: Mode) => {
    // Only going back to sign-in leaves the reset flow (a signed-in browser then returns to its workspace).
    // "Request a new link" stays here, so the e-mail form shows even when a session is active (#141).
    if (m === "login") onLeaveReset?.();
    setMode(m);
    setError(null);
    setSentTo(null);
    setPassword("");
    setConfirm("");
    // The form changes under the user: move focus to its new title so a screen reader announces it.
    window.setTimeout(() => titleRef.current?.focus(), 0);
  };

  const fail = (e: unknown) => {
    setBusy(false);
    if (e instanceof ApiProblem) setError(ERRORS[e.problem.code] ?? "auth.err.generic");
    else if (e instanceof NetworkError) setError("api.NETWORK.detail");
    else throw e;
  };

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (busy) return;
    const addr = email.trim();
    if (mode !== "reset" && !EMAIL.test(addr)) { setError("auth.err.email"); emailRef.current?.focus(); return; }
    if (mode !== "forgot" && (password.length < 8 || password.length > 128)) { setError("auth.err.password"); document.getElementById("a-password")?.focus(); return; }
    if (mode === "reset" && confirm !== password) { setError("auth.err.mismatch"); document.getElementById("a-confirm")?.focus(); return; }
    setBusy(true);
    setError(null);
    try {
      if (mode === "forgot") {
        await api.requestPasswordReset(locale, addr);
        setBusy(false);
        setSentTo(addr);
        return;
      }
      const r = mode === "reset"
        ? await api.resetPassword(locale, resetToken ?? "", password)
        : await (mode === "login" ? api.login : api.register)(locale, { email: addr, password });
      if (mode === "register") markTourPending();
      if (mode === "reset") onLeaveReset?.();
      signIn({ token: r.token, email: r.user.email });
    } catch (e) {
      fail(e);
    }
  }

  const pwLabel = mode === "reset" ? "auth.newPassword" : "auth.password";
  return (
    <main className="auth-page">
      <div className="auth-top"><LangSwitch /></div>
      <form className="card auth-card" onSubmit={submit} noValidate aria-labelledby="auth-title" aria-busy={busy}>
        <div className="brand auth-brand"><span className="logo" aria-hidden="true"><Logo /></span><span className="brand-name">{t("app.name")}</span></div>
        <h1 id="auth-title" ref={titleRef} tabIndex={-1}>{t(TITLE[mode])}</h1>
        <p className="help">{t(INTRO[mode])}</p>
        {expired && !error && mode === "login" && <p className="notice" role="status">{t("auth.expired")}</p>}
        {sentTo ? (
          <>
            <p className="notice" role="status">{t("auth.forgotSent", { email: sentTo })}</p>
            <button type="button" className="btn primary full auth-back" onClick={() => switchMode("login")}>{t("auth.backToLogin")}</button>
          </>
        ) : (
          <div className="form-grid">
            {mode !== "reset" && (
              <div className="full">
                <label className="f" htmlFor="a-email">{t("auth.email")}</label>
                <input id="a-email" ref={emailRef} className="input" type="email" autoComplete="email" inputMode="email" autoFocus
                  value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={error === "auth.err.email" || undefined} />
              </div>
            )}
            {mode !== "forgot" && (
              <div className="full">
                <label className="f" htmlFor="a-password">{t(pwLabel)}</label>
                <div className="pw-row">
                  <input id="a-password" className="input" type={show ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"}
                    autoFocus={mode === "reset"} value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="a-password-help"
                    aria-invalid={error === "auth.err.password" || undefined} />
                  <button type="button" className="btn ghost small" onClick={() => setShow((s) => !s)} aria-pressed={show}>{t(show ? "auth.hide" : "auth.show")}</button>
                </div>
                <p className="help" id="a-password-help">{t("auth.passwordHint")}</p>
                {mode === "login" && (
                  <button type="button" className="link-btn auth-forgot" onClick={() => { switchMode("forgot"); }}>{t("auth.forgot")}</button>
                )}
              </div>
            )}
            {mode === "reset" && (
              <div className="full">
                <label className="f" htmlFor="a-confirm">{t("auth.confirmPassword")}</label>
                <input id="a-confirm" className="input" type={show ? "text" : "password"} autoComplete="new-password"
                  value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={error === "auth.err.mismatch" || undefined} />
              </div>
            )}
            {error && (
              <div className="err-text full" role="alert">
                {t(error)}
                {error === "auth.err.resetToken" && (
                  <> <button type="button" className="link-btn" onClick={() => switchMode("forgot")}>{t("auth.requestNew")}</button></>
                )}
              </div>
            )}
            <button type="submit" className="btn primary full" disabled={busy}>{t(BUTTON[mode])}</button>
          </div>
        )}
        {mode === "login" || mode === "register" ? (
          <p className="auth-switch">
            {t(mode === "login" ? "auth.noAccount" : "auth.haveAccount")}{" "}
            <button type="button" className="link-btn" onClick={() => switchMode(mode === "login" ? "register" : "login")}>
              {t(mode === "login" ? "auth.toRegister" : "auth.toLogin")}
            </button>
          </p>
        ) : !sentTo && (
          <p className="auth-switch">
            <button type="button" className="link-btn" onClick={() => switchMode("login")}>{t("auth.backToLogin")}</button>
          </p>
        )}
      </form>
    </main>
  );
}
