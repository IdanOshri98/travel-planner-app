// Run with: npm test
// These tests don't need the internet or a real Supabase project.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";

// auth.js reads its settings when it's first imported, so set them first.
// Port 9 on localhost refuses connections: it stands in for "Supabase is down".
process.env.SUPABASE_URL = "http://127.0.0.1:9";
process.env.SUPABASE_PUBLISHABLE_KEY = "test-key";

const { default: app } = await import("../src/app.js");

let server;
let base;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve); // port 0 = any free port
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test("GET /me without a token returns 401", async () => {
  const res = await fetch(`${base}/me`);
  assert.equal(res.status, 401);
  assert.match((await res.json()).message, /sign in/i);
});

test("GET /me with a non-Bearer Authorization header returns 401", async () => {
  const res = await fetch(`${base}/me`, { headers: { Authorization: "Basic dXNlcjpwYXNz" } });
  assert.equal(res.status, 401);
});

test("GET /me returns 503 (not 401) when Supabase can't be reached", async () => {
  const res = await fetch(`${base}/me`, { headers: { Authorization: "Bearer some.jwt.token" } });
  assert.equal(res.status, 503);
});

test("public routes still work without a token", async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
});
