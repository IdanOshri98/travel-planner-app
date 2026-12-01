import { useEffect, useMemo, useState } from "react";
import { supabase, isAuthConfigured } from "@/lib/supabase";
import { AuthContext } from "./authContext";

// Supabase's error messages are written for developers. Map the common ones
// to something a traveller can act on; fall back to the original otherwise.
function friendlyError(error) {
  const msg = error?.message ?? "";
  if (/invalid login credentials/i.test(msg)) return "Wrong email or password.";
  if (/email not confirmed/i.test(msg)) return "Please confirm your email first. Check your inbox for the link.";
  if (/user already registered/i.test(msg)) return "There's already an account with this email. Try signing in.";
  if (/password should be at least/i.test(msg)) return "Password must be at least 6 characters.";
  if (/rate limit|too many/i.test(msg)) return "Too many attempts. Please wait a minute and try again.";
  if (/failed to fetch|network/i.test(msg)) return "Can't reach the sign-in service. Check your connection.";
  return msg || "Something went wrong. Please try again.";
}

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  // true until we know whether there's a saved session, so protected pages
  // don't flash "please sign in" for a user who is actually signed in.
  const [loading, setLoading] = useState(isAuthConfigured);

  useEffect(() => {
    if (!supabase) return;

    // 1. Restore the session saved in localStorage (survives a page refresh).
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    // 2. Stay in sync: fires on sign-in, sign-out, token refresh, and when
    //    another tab signs in or out.
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo(() => {
    const notConfigured = { error: "Accounts aren't set up on this site yet." };

    return {
      session,
      user: session?.user ?? null,
      loading,
      configured: isAuthConfigured,

      async signIn(email, password) {
        if (!supabase) return notConfigured;
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return { error: error ? friendlyError(error) : null };
      },

      // If "Confirm email" is on in Supabase, sign-up returns no session:
      // the user must click the link in the email first. We report that back
      // so the page can say "check your inbox" instead of pretending it worked.
      async signUp(email, password) {
        if (!supabase) return notConfigured;
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) return { error: friendlyError(error) };
        // With email confirmation on, Supabase doesn't error for an email that
        // already has an account (so attackers can't probe which emails exist).
        // It returns a user with no identities instead.
        if (data.user && data.user.identities?.length === 0) {
          return { error: "There's already an account with this email. Try signing in." };
        }
        return { error: null, needsConfirmation: !data.session };
      },

      async signOut() {
        if (!supabase) return;
        await supabase.auth.signOut();
      },
    };
  }, [session, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
