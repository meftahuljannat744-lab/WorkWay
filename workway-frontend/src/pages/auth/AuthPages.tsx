// Screens 01–05: Log in, Sign up, Verify email (OTP), Forgot password, Reset password.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { LuArrowLeft, LuCircle, LuCircleCheck, LuEye, LuEyeOff, LuInfo, LuKeyRound, LuLock, LuMail, LuMailCheck } from "react-icons/lu";
import { authApi } from "../../api/services";
import { ApiError, errorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { AuthShell } from "../../components/layout/Shells";
import { homeFor } from "../../components/layout/Guards";
import { Button, Checkbox, Field, Input, Notice } from "../../components/ui";
import { GoogleSignIn } from "./GoogleSignIn";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function PasswordInput(props: { id: string; value: string; onChange: (v: string) => void; autoComplete: string; invalid?: boolean; autoFocus?: boolean; withIcon?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <Input
      id={props.id}
      type={show ? "text" : "password"}
      icon={props.withIcon ? LuLock : undefined}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      autoComplete={props.autoComplete}
      invalid={props.invalid}
      autoFocus={props.autoFocus}
      placeholder="••••••••"
      required
      trail={
        <button type="button" className="input-trail clickable" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
          {show ? <LuEye style={{ width: 18, height: 18, color: "var(--mute)" }} /> : <LuEyeOff style={{ width: 18, height: 18, color: "var(--mute)" }} />}
        </button>
      }
    />
  );
}

const IconHead = ({ icon: Icon, gap }: { icon: any; gap: number }) => (
  <span className="auth-icon" style={{ marginBottom: gap }}>
    <Icon />
  </span>
);

// ======================= 01 Log in =======================
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") || "");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const info = (location.state as any)?.message as string | undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!EMAIL_RE.test(email.trim())) return setError("Please enter a valid email address.");
    if (!password) return setError("Please enter your password.");
    setBusy(true);
    try {
      const user = await login(email.trim(), password, remember);
      navigate(homeFor(user, (location.state as any)?.from), { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
        navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`, { state: { message: "Please verify your email first. Enter the code we sent you, or resend it." } });
        return;
      }
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell top={223} topLink={<>Don't have an account? <Link to="/signup">Sign up</Link></>}>
      <h1 className="auth-title">Log in</h1>
      <p className="auth-sub" style={{ marginTop: 8 }}>Welcome back! Enter your details to continue.</p>
      <form onSubmit={submit} noValidate>
        {info && <div style={{ marginTop: 20 }}><Notice kind="ok" compact>{info}</Notice></div>}
        {error && <div style={{ marginTop: 20 }}><Notice kind="error" compact>{error}</Notice></div>}
        <Field label="Email address" htmlFor="email" className="mt-field" >
          <Input id="email" type="email" icon={LuMail} placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus required />
        </Field>
        <div style={{ position: "relative", marginTop: 15 }}>
          <Link to="/forgot-password" className="t-13 w-600" style={{ position: "absolute", right: 0, top: 0, lineHeight: "16px" }}>Forgot password?</Link>
          <Field label="Password" htmlFor="password">
            <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" withIcon />
          </Field>
        </div>
        <div style={{ marginTop: 21 }}>
          <Checkbox label="Remember me" checked={remember} onChange={setRemember} />
        </div>
        <Button type="submit" size="lg" block loading={busy} style={{ marginTop: 22 }}>Log in</Button>
      </form>
      <GoogleSignIn onError={setError} />
      <p className="auth-foot" style={{ marginTop: 27 }}>New to WorkWay? <Link to="/signup">Create an account</Link></p>
      <p className="row gap-6 t-12 c-mute" style={{ marginTop: 45 }}><LuInfo style={{ width: 14, height: 14 }} />Admins use this same page to log in.</p>
    </AuthShell>
  );
}

// ======================= 02 Sign up =======================
export function SignupPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = "Enter your full name.";
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    if (password.length < 8 || !/\d/.test(password)) next.password = "At least 8 characters, with a number";
    if (!agree) next.agree = "Please agree to the Terms and Privacy Policy.";
    setErrors(next);
    setError(null);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await authApi.register(fullName.trim(), email.trim().toLowerCase(), password);
      navigate(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`, { state: { message: "Account created. We sent a 6-digit code to your email." } });
    } catch (err) {
      // 503 means the account was created but the email could not be sent.
      if (err instanceof ApiError && err.status === 503) {
        navigate(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`, { state: { message: err.message } });
        return;
      }
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell top={173} topLink={<>Already have an account? <Link to="/login">Log in</Link></>}>
      <h1 className="auth-title">Create your account</h1>
      <p className="auth-sub" style={{ marginTop: 8 }}>It takes a minute. We'll verify your email next.</p>
      <form onSubmit={submit} noValidate>
        {error && <div style={{ marginTop: 20 }}><Notice kind="error" compact>{error}</Notice></div>}
        <Field label="Full name" required htmlFor="name" className="mt-field" error={errors.fullName}>
          <Input id="name" placeholder="Enter your full name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" invalid={!!errors.fullName} autoFocus />
        </Field>
        <Field label="Email address" required htmlFor="email" className="mt-15" error={errors.email}>
          <Input id="email" type="email" icon={LuMail} placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" invalid={!!errors.email} />
        </Field>
        <Field label="Password" required htmlFor="password" className="mt-15" help="At least 8 characters, with a number" error={errors.password}>
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!errors.password} />
        </Field>
        <div style={{ marginTop: 18 }}>
          <Checkbox label={<span className="t-13">I agree to the Terms and Privacy Policy</span>} checked={agree} onChange={setAgree} />
          {errors.agree && <div className="field-help is-error">{errors.agree}</div>}
        </div>
        <Button type="submit" size="lg" block loading={busy} style={{ marginTop: 24 }}>Create account</Button>
      </form>
      <p className="auth-foot" style={{ marginTop: 27 }}>Already have an account? <Link to="/login">Log in</Link></p>
    </AuthShell>
  );
}

// ======================= 03 Verify email (OTP) =======================
const RESEND_SECONDS = 45;

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>((location.state as any)?.message || null);
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const setDigit = (i: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) {
      // pasted code
      const next = clean.slice(0, 6).split("");
      setDigits([...next, ...Array(6 - next.length).fill("")]);
      boxes.current[Math.min(next.length, 5)]?.focus();
      return;
    }
    setDigits((d) => d.map((v, j) => (j === i ? clean : v)));
    if (clean && i < 5) boxes.current[i + 1]?.focus();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const otp = digits.join("");
    setError(null);
    if (!email) return setError("Email is missing. Go back and sign up again.");
    if (otp.length !== 6) return setError("Enter the 6-digit code.");
    setBusy(true);
    try {
      const res = await authApi.verifyEmail(email, otp);
      navigate(`/login?email=${encodeURIComponent(email)}`, { replace: true, state: { message: res.message } });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    setInfo(null);
    try {
      const res = await authApi.resendOtp(email);
      setInfo(res.message);
      setSeconds(RESEND_SECONDS);
      setDigits(Array(6).fill(""));
      boxes.current[0]?.focus();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const mmss = `0:${String(seconds).padStart(2, "0")}`;

  return (
    <AuthShell top={210}>
      <IconHead icon={LuMailCheck} gap={27} />
      <h1 className="auth-title">Verify your email</h1>
      <p className="auth-sub" style={{ marginTop: 8 }}>We sent a 6-digit code to</p>
      <p className="auth-sub2">{email || "your email address"}</p>
      <form onSubmit={submit}>
        <div className="otp-row">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { boxes.current[i] = el; }}
              className="otp-box"
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Digit ${i + 1}`}
              value={d}
              maxLength={6}
              autoFocus={i === 0}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
              }}
            />
          ))}
        </div>
        {error && <div style={{ marginTop: 16 }}><Notice kind="error" compact>{error}</Notice></div>}
        <Button type="submit" size="lg" block loading={busy} style={{ marginTop: 30 }}>Verify email</Button>
      </form>
      <p className="t-14 c-txt3" style={{ marginTop: 19 }}>
        Didn't get the code?{" "}
        <button type="button" className="link-btn" style={{ fontSize: 14 }} onClick={resend} disabled={seconds > 0 || !email}>Resend OTP</button>
        {seconds > 0 && <span className="c-mute"> in {mmss}</span>}
      </p>
      <div style={{ marginTop: 27 }}>
        {info ? <Notice kind="teal" compact>{info}</Notice> : <Notice kind="teal" compact>Your account is activated right after verification.</Notice>}
      </div>
      <p style={{ marginTop: 26 }}><Link to="/signup" className="t-13 w-600">Wrong email? Change it</Link></p>
    </AuthShell>
  );
}

// ======================= 04 Forgot password =======================
export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!EMAIL_RE.test(email.trim())) return setError("Please enter a valid email address.");
    setBusy(true);
    try {
      await authApi.forgotPassword(email.trim());
      navigate(`/reset-password?email=${encodeURIComponent(email.trim().toLowerCase())}`, {
        state: { message: "If an account exists for this email, we've sent a reset code. It expires in 30 minutes." }
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell top={250} topLink={<>Remembered it? <Link to="/login">Log in</Link></>}>
      <IconHead icon={LuKeyRound} gap={27} />
      <h1 className="auth-title">Forgot your password?</h1>
      <p className="auth-sub" style={{ marginTop: 8 }}>Enter your email and we'll send you a reset code.</p>
      <form onSubmit={submit} noValidate>
        {error && <div style={{ marginTop: 20 }}><Notice kind="error" compact>{error}</Notice></div>}
        <Field label="Email address" htmlFor="email" className="mt-29">
          <Input id="email" type="email" icon={LuMail} placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus />
        </Field>
        <Button type="submit" size="lg" block loading={busy} style={{ marginTop: 26 }}>Send reset code</Button>
      </form>
      <p style={{ marginTop: 27 }}>
        <Link to="/login" className="row gap-8 t-14 w-500 c-txt2"><LuArrowLeft style={{ width: 16, height: 16, color: "var(--txt3)" }} />Back to log in</Link>
      </p>
    </AuthShell>
  );
}

// ======================= 05 Reset password =======================
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const token = params.get("token");
  const [email, setEmail] = useState(params.get("email") || "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const info = (location.state as any)?.message as string | undefined;

  const rules = [
    ["At least 8 characters", password.length >= 8],
    ["Contains a number", /\d/.test(password)],
    ["Passwords match", password.length > 0 && password === confirm]
  ] as const;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token && !EMAIL_RE.test(email.trim())) return setError("Enter the email address you used.");
    if (!token && !/^\d{6}$/.test(code.replace(/\s/g, ""))) return setError("Enter the 6-digit reset code from the email.");
    if (!rules.every(([, ok]) => ok)) return setError("Check the password rules below.");
    setBusy(true);
    try {
      const res = token
        ? await authApi.resetWithToken(token, password)
        : await authApi.resetWithCode(email.trim(), code.replace(/\s/g, ""), password);
      navigate(`/login${email ? `?email=${encodeURIComponent(email.trim())}` : ""}`, { replace: true, state: { message: res.message } });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell top={150}>
      <IconHead icon={LuLock} gap={27} />
      <h1 className="auth-title">Set a new password</h1>
      <p className="auth-sub" style={{ marginTop: 8 }}>{token ? "Choose a new password for your account." : "Enter the code we emailed you and a new password."}</p>
      <form onSubmit={submit} noValidate>
        {info && <div style={{ marginTop: 20 }}><Notice kind="ok" compact>{info}</Notice></div>}
        {error && <div style={{ marginTop: 20 }}><Notice kind="error" compact>{error}</Notice></div>}
        {!token && !params.get("email") && (
          <Field label="Email address" htmlFor="email" className="mt-field">
            <Input id="email" type="email" icon={LuMail} placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
        )}
        {!token && (
          <Field label="Reset code" htmlFor="code" className={params.get("email") ? "mt-29" : "mt-15"}>
            <Input id="code" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={7} autoFocus />
          </Field>
        )}
        <Field label="New password" htmlFor="password" className={token ? "mt-29" : "mt-15"}>
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm" className="mt-15">
          <PasswordInput id="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </Field>
        <ul className="rules">
          {rules.map(([label, ok]) => (
            <li key={label} className={ok ? "ok" : ""}>
              {ok ? <LuCircleCheck /> : <LuCircle />}
              {label}
            </li>
          ))}
        </ul>
        <Button type="submit" size="lg" block loading={busy} style={{ marginTop: 24 }}>Reset password</Button>
      </form>
      <p style={{ marginTop: 21 }}><Link to="/login" className="t-14 w-600">Back to log in</Link></p>
    </AuthShell>
  );
}
