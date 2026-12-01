import { API_BASE } from "@/config";
import { supabase } from "@/lib/supabase";

// The access token of the signed-in user, or null.
// getSession() reads it from storage and refreshes it first if it expired,
// so we never send a stale token.
export async function getAccessToken() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

// Drop-in replacement for fetch() for calls to our own server.
// - prepends API_BASE, so callers pass only the path ("/trips")
// - adds "Authorization: Bearer <token>" when the user is signed in
// It returns the normal Response, so existing code keeps checking res.ok.
export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers);
  const token = await getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  return fetch(`${API_BASE}${path}`, { ...options, headers });
}
