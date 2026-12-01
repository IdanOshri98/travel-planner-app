import { createClient } from "@supabase/supabase-js";

// Authentication middleware.
//
// The browser signs in with Supabase and sends its access token (a JWT) as
//   Authorization: Bearer <token>
// Here we check that token with Supabase before any protected route runs.
//
// Two things end up on the request:
//   req.user      who is calling (id, email, ...)
//   req.supabase  a Supabase client that acts AS that user. Database queries
//                 made through it carry the user's token, so Row Level
//                 Security (RLS) decides what they may read or write.
//                 That's why we never use the service_role key here: it
//                 bypasses RLS, and then the database protects nothing.

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;

const clientOptions = {
  auth: {
    // A server has no browser storage, and each request brings its own
    // token, so the client must not try to save or refresh a session.
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

// Used only to verify tokens. It doesn't belong to any user.
const verifier = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY, clientOptions) : null;

if (!verifier) {
  console.warn("Auth is not configured: set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Protected routes will return 500.");
}

// "Bearer abc.def.ghi" -> "abc.def.ghi" (or null if the header is missing or malformed)
function getBearerToken(req) {
  const header = req.get("authorization");
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

function userClient(token) {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    ...clientOptions,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

// Checks the token with Supabase. Returns { user } or { status, message }.
async function verifyToken(token) {
  // getUser(token) asks the Supabase Auth server, so it also rejects tokens
  // of users that were deleted or signed out everywhere, not only bad
  // signatures and expired tokens.
  const { data, error } = await verifier.auth.getUser(token);

  if (data?.user) return { user: data.user };

  // Supabase itself unreachable (network) or failing (5xx): that's our
  // problem, not the user's, so say 503 instead of "you're not signed in".
  if (error && (!error.status || error.status >= 500)) {
    console.error("Supabase auth check failed:", error.message);
    return { status: 503, message: "Can't verify your session right now. Please try again." };
  }
  return { status: 401, message: "Your session is invalid or has expired. Please sign in again." };
}

// For routes that need a signed-in user: no valid token -> 401, route never runs.
export async function requireAuth(req, res, next) {
  if (!verifier) {
    return res.status(500).json({ message: "Auth is not configured on the server." });
  }

  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ message: "Sign in required." });
  }

  try {
    const result = await verifyToken(token);
    if (!result.user) return res.status(result.status).json({ message: result.message });

    req.user = result.user;
    req.supabase = userClient(token);
    next();
  } catch (err) {
    next(err); // unexpected bug -> errorHandler -> 500
  }
}

// For routes that work for everyone but can do more for signed-in users
// (e.g. the AI chat later). A bad or missing token just means "anonymous";
// only a broken Supabase connection is reported.
export async function optionalAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!verifier || !token) return next();

  try {
    const result = await verifyToken(token);
    if (result.user) {
      req.user = result.user;
      req.supabase = userClient(token);
    }
    next();
  } catch (err) {
    next(err);
  }
}
