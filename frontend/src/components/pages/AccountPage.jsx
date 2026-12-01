import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/auth/authContext";
import { apiFetch } from "@/services/api";

// Account page. Besides the user's details it asks our own server "who am I?"
// (GET /me). That round trip proves the whole chain works:
// browser session -> Bearer token -> Express middleware -> Supabase verifies it.
export default function AccountPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [server, setServer] = useState({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    apiFetch("/me")
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (cancelled) return;
        setServer(res.ok ? { status: "ok", user: body.user } : { status: "error", code: res.status, message: body.message });
      })
      .catch(() => !cancelled && setServer({ status: "error", message: "Can't reach the server." }));
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <main className="page">
      <header className="trip-page-head">
        <div>
          <h1>Your account</h1>
          <p className="trip-page-dates">{user.email}</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={handleSignOut}>
          Sign out
        </button>
      </header>

      <section className="stat-grid account-grid" aria-label="Account details">
        <div className="stat-card">
          <span className="stat-label">Member since</span>
          <strong className="stat-text">
            {new Date(user.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
          </strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Email</span>
          <strong className="stat-text">{user.email_confirmed_at ? "Confirmed" : "Not confirmed"}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Server check</span>
          {server.status === "loading" && <strong className="stat-text muted">Checking…</strong>}
          {server.status === "ok" && (
            <>
              <strong className="stat-text">Verified</strong>
              <span className="stat-sub">The server recognised {server.user?.email}</span>
            </>
          )}
          {server.status === "error" && (
            <>
              <strong className="stat-text over">Not verified</strong>
              <span className="stat-sub">
                {server.code ? `${server.code}: ` : ""}
                {server.message ?? "The server didn't accept the session."}
              </span>
            </>
          )}
        </div>
      </section>

      <p className="account-note">
        Your trips are still saved in this browser. Saving them to your account (so they show up on every
        device) is the next step.
      </p>
    </main>
  );
}
