import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "@/auth/authContext";

const COPY = {
  signin: {
    title: "Sign in",
    subtitle: "Welcome back. Sign in to see your trips on any device.",
    submit: "Sign in",
    busy: "Signing in…",
    switchText: "No account yet?",
    switchLink: "Create one",
    switchTo: "/signup",
  },
  signup: {
    title: "Create your account",
    subtitle: "Save your trips and open them from any device.",
    submit: "Create account",
    busy: "Creating account…",
    switchText: "Already have an account?",
    switchLink: "Sign in",
    switchTo: "/login",
  },
};

// Sign in and sign up share one form; `mode` picks the texts and the action.
export default function AuthPage({ mode }) {
  const t = COPY[mode];
  const { user, loading, configured, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // Where to go after signing in: the page that sent us here, or home.
  const from = location.state?.from?.pathname ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState(""); // email the confirmation link went to

  // Already signed in: nothing to do here.
  if (!loading && user) return <Navigate to={from} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) return setError("Please fill in your email and password.");
    if (mode === "signup" && password.length < 6) return setError("Password must be at least 6 characters.");

    setBusy(true);
    const result = mode === "signin" ? await signIn(cleanEmail, password) : await signUp(cleanEmail, password);
    setBusy(false);

    if (result.error) return setError(result.error);
    if (result.needsConfirmation) return setSentTo(cleanEmail);
    navigate(from, { replace: true });
  };

  if (sentTo) {
    return (
      <main className="page auth-page">
        <div className="auth-card">
          <div className="state-icon" aria-hidden="true">📬</div>
          <h1>Check your email</h1>
          <p className="auth-sub">
            We sent a confirmation link to <strong>{sentTo}</strong>. Click it to finish creating your account.
          </p>
          <p className="auth-switch">
            Already confirmed? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="page auth-page">
      <div className="auth-card">
        <h1>{t.title}</h1>
        <p className="auth-sub">{t.subtitle}</p>

        {!configured && (
          <p className="form-error" role="alert">
            Accounts aren't set up on this site yet (missing Supabase settings).
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              // Lets password managers offer to save a new password on sign-up
              // and fill the saved one on sign-in.
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {mode === "signup" && <small className="field-hint">At least 6 characters.</small>}
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" className="btn btn-primary auth-submit" disabled={busy || !configured}>
            {busy ? t.busy : t.submit}
          </button>
        </form>

        <p className="auth-switch">
          {t.switchText} <Link to={t.switchTo} state={location.state}>{t.switchLink}</Link>
        </p>
      </div>
    </main>
  );
}
