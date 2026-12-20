"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useApi, type MfaEnrolment } from "../lib/api";
import { copy } from "../lib/copy";
import { BrandLogo } from "@buffrsandbox/ui";
import { Button, ErrorBanner, Field, LoadingState, Modal } from "./ui";

const t = copy.auth;

function CentredPanel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <main id="main-content" tabIndex={-1} className="auth-shell">
      <div className="auth-card">
        <BrandLogo height={44} />
        <h1 className="auth-title">{title}</h1>
        {description ? <p className="auth-desc">{description}</p> : null}
        <div className="auth-body">{children}</div>
      </div>
    </main>
  );
}

function SignInPanel() {
  const { signIn } = useApi();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError(t.signIn.required);
      return;
    }
    setBusy(true);
    setError(null);
    const code = await signIn(email.trim(), password);
    if (code) setError(t.signIn.errors[code] ?? t.signIn.errors.sign_in_failed);
    setBusy(false);
  }

  return (
    <CentredPanel title={t.signIn.title} description={t.signIn.description}>
      <form onSubmit={submit} noValidate className="form-stack">
        {error ? <ErrorBanner message={error} /> : null}
        <Field id="auth-email" label={t.signIn.email} required>
          <input id="auth-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="auth-password" label={t.signIn.password} required>
          <input id="auth-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Button type="submit" block disabled={busy}>
          {busy ? t.signIn.submitting : t.signIn.submit}
        </Button>
      </form>
    </CentredPanel>
  );
}

function CodeForm({ onVerify, busyLabel, label }: { onVerify: (code: string) => Promise<string | null>; busyLabel: string; label: string }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = await onVerify(code.replace(/\s/g, ""));
    if (err) setError(t.mfa.errors[err] ?? t.mfa.errors.invalid_code);
    setBusy(false);
  }

  return (
    <form onSubmit={submit} noValidate className="form-stack">
      {error ? <ErrorBanner message={error} /> : null}
      <Field id="auth-code" label={t.mfa.code} required>
        <input id="auth-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
      <Button type="submit" block disabled={busy || code.replace(/\s/g, "").length < 6}>
        {busy ? busyLabel : label}
      </Button>
    </form>
  );
}

function MfaPanel({ enrolled }: { enrolled: boolean }) {
  const { enrollMfa, verifyMfa, signOut } = useApi();
  const [enrolment, setEnrolment] = useState<MfaEnrolment | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setError(null);
    const r = await enrollMfa();
    if (typeof r === "string") setError(t.mfa.errors[r] ?? t.mfa.errors.mfa_enrol_failed);
    else setEnrolment(r);
  }

  return (
    <CentredPanel title={t.mfa.title} description={enrolled || enrolment ? (enrolment ? t.mfa.enrolIntro : t.mfa.verifyIntro) : t.mfa.enrolIntro}>
      {error ? <ErrorBanner message={error} /> : null}
      {!enrolled && !enrolment ? <Button onClick={start}>{t.mfa.startEnrol}</Button> : null}
      {enrolment ? (
        <p>
          <strong>{t.mfa.setupKey}:</strong> <code className="evidence-hash">{enrolment.secret}</code>
        </p>
      ) : null}
      {enrolled || enrolment ? <CodeForm onVerify={verifyMfa} busyLabel={t.mfa.verifying} label={t.mfa.verify} /> : null}
      <p>
        <Button variant="ghost" onClick={() => void signOut()}>
          {t.account.signOut}
        </Button>
      </p>
    </CentredPanel>
  );
}

function StepUpModal() {
  const { stepUp } = useApi();
  return (
    <Modal open={stepUp.open} title={t.stepUp.title} onClose={stepUp.cancel}>
      <p>{t.stepUp.body}</p>
      <CodeForm onVerify={stepUp.verify} busyLabel={t.mfa.verifying} label={t.mfa.verify} />
    </Modal>
  );
}

/** Real sessions: nothing in the console renders until the gateway confirms who is signed in and, for privileged roles, that MFA is verified. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { mode, auth } = useApi();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (attempt > 0) window.location.reload();
  }, [attempt]);

  if (mode === "demo") return <>{children}</>;
  switch (auth.status) {
    case "loading":
      return (
        <CentredPanel title={t.checking}>
          <LoadingState label={t.checking} />
        </CentredPanel>
      );
    case "unavailable":
      return (
        <CentredPanel title={t.unavailableTitle} description={t.unavailableBody}>
          <Button onClick={() => setAttempt((n) => n + 1)}>{t.retry}</Button>
        </CentredPanel>
      );
    case "anonymous":
      return <SignInPanel />;
    case "mfa":
      return <MfaPanel enrolled={auth.enrolled} />;
    default:
      return (
        <>
          {children}
          <StepUpModal />
        </>
      );
  }
}
