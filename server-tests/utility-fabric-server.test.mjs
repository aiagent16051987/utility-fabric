import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {createUtilityFabricServer} from "../server/utility-fabric-server.mjs";

const TOKEN = "a".repeat(32);

async function fixture(t, options = {}) {
  const distDir = await mkdtemp(path.join(os.tmpdir(), "utility-fabric-dist-"));
  await writeFile(path.join(distDir, "index.html"), "<!doctype html><title>Utility Fabric</title>");
  t.after(() => rm(distDir, { recursive: true, force: true }));
  const calls = [];
  const fetchImpl = options.fetchImpl ?? (async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify({ uid: "pi-user-uid", username: "pioneer" }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  });
  const server = createUtilityFabricServer({ distDir, fetchImpl, maxRequestsPerMinute: options.maxRequestsPerMinute ?? 30 });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  return { base: "http://127.0.0.1:" + address.port, calls };
}

test("serves the frontend and a non-sensitive health response", async t => {
  const { base } = await fixture(t);
  const health = await fetch(base + "/healthz");
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, service: "utility-fabric", auth: "pi-platform-verified" });
  const page = await fetch(base + "/");
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Utility Fabric/);
  assert.equal(page.headers.get("x-content-type-options"), "nosniff");
});

test("verifies Pi SDK access tokens with the official Pi /me endpoint", async t => {
  const { base, calls } = await fixture(t);
  const response = await fetch(base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: TOKEN })
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { verified: true, uid: "pi-user-uid", username: "pioneer" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.minepi.com/v2/me");
  assert.equal(calls[0].init.headers.Authorization, "Bearer " + TOKEN);
  assert.equal(calls[0].init.redirect, "error");
});

test("does not echo or persist the access token in its response", async t => {
  const { base } = await fixture(t);
  const response = await fetch(base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: TOKEN })
  });
  const text = await response.text();
  assert.equal(text.includes(TOKEN), false);
  assert.equal(text.includes("accessToken"), false);
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("rejects invalid tokens before calling Pi Platform", async t => {
  const { base, calls } = await fixture(t);
  const response = await fetch(base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: "short" })
  });
  assert.equal(response.status, 400);
  assert.equal(calls.length, 0);
});

test("maps rejected Pi credentials to a generic 401 response", async t => {
  const { base } = await fixture(t, {
    fetchImpl: async () => new Response(JSON.stringify({ error: "private upstream detail" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    })
  });
  const response = await fetch(base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: TOKEN })
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { verified: false, error: "Pi Platform rejected this access token." });
});

test("fails closed when Pi Platform is unavailable or returns incomplete identity", async t => {
  const unavailable = await fixture(t, { fetchImpl: async () => new Response("{}", { status: 503 }) });
  const response = await fetch(unavailable.base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: TOKEN })
  });
  assert.equal(response.status, 502);

  const incomplete = await fixture(t, {
    fetchImpl: async () => new Response(JSON.stringify({ uid: "pi-user-uid" }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    })
  });
  const response2 = await fetch(incomplete.base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: TOKEN })
  });
  assert.equal(response2.status, 502);
});

test("rejects incorrect content type, malformed JSON and oversized bodies", async t => {
  const { base } = await fixture(t);
  const wrongType = await fetch(base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "{}"
  });
  assert.equal(wrongType.status, 415);
  const malformed = await fetch(base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{"
  });
  assert.equal(malformed.status, 400);
  const oversized = await fetch(base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: TOKEN, padding: "x".repeat(9000) })
  });
  assert.equal(oversized.status, 413);
});

test("rate limits repeated authentication attempts", async t => {
  const { base } = await fixture(t, { maxRequestsPerMinute: 1 });
  const request = () => fetch(base + "/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken: TOKEN })
  });
  assert.equal((await request()).status, 200);
  assert.equal((await request()).status, 429);
});
