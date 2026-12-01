import { createClient } from "@supabase/supabase-js";

// One Supabase client for the whole app. It stores the session in
// localStorage and refreshes the access token on its own before it expires.
//
// The publishable key is safe to ship to the browser: it only identifies the
// project. What a user can read or write is decided by Row Level Security in
// the database, using the user's own token.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isAuthConfigured = Boolean(url && key);

if (!isAuthConfigured) {
  console.warn(
    "Supabase isn't configured (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY). " +
      "The app runs without accounts."
  );
}

export const supabase = isAuthConfigured
  ? createClient(url, key, {
      auth: {
        persistSession: true, // keep the user signed in across refreshes
        autoRefreshToken: true, // renew the access token before it expires
        detectSessionInUrl: true, // finish sign-in when returning from the confirmation email
      },
    })
  : null;
