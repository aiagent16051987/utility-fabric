import {createReadStream} from "node:fs";
import {stat} from "node:fs/promises";
import {createServer} from "node:http";
import path from "node:path";
import {fileURLToPath} from "node:url";

const PI_ME_URL = "https://api.minepi.com/v2/me";
const MAX_BODY_BYTES = 8192;
const TOKEN_PATTERN = /^[A-Za-z0-9._~+\/-]{20,4096}={0,2}$/;
const MIME = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".woff2", "font/woff2"],
  [".txt", "text/plain; charset=utf-8"]
]);

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer"
  });
  res.end(JSON.stringify(payload));
}

async function readJson(req) {
  const contentType = String(req.headers["content-type"] ?? "");
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    throw Object.assign(new Error("Content-Type must be application/json."), { status: 415 });
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw Object.assign(new Error("Request body too large."), { status: 413 });
    }
    chunks.push(chunk);
  }
  let value;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("Invalid JSON body."), { status: 400 });
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw Object.assign(new Error("JSON body must be an object."), { status: 400 });
  }
  return value;
}

async function serveStatic(req, res, root, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    sendJson(res, 400, { error: "Invalid URL path." });
    return;
  }
  const target = path.resolve(root, "." + decoded);
  if (target !== root && !target.startsWith(root + path.sep)) {
    sendJson(res, 403, { error: "Path is not allowed." });
    return;
  }
  let file = target;
  let info;
  try {
    info = await stat(file);
    if (info.isDirectory()) {
      file = path.join(file, "index.html");
      info = await stat(file);
    }
  } catch {
    if (path.extname(decoded)) {
      sendJson(res, 404, { error: "Not found." });
      return;
    }
    file = path.join(root, "index.html");
    try {
      info = await stat(file);
    } catch {
      sendJson(res, 503, { error: "Frontend build is unavailable." });
      return;
    }
  }
  if (!info.isFile()) {
    sendJson(res, 404, { error: "Not found." });
    return;
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME.get(ext) ?? "application/octet-stream",
    "Content-Length": info.size,
    "Cache-Control": path.basename(file) === "index.html" ? "no-store" : "public, max-age=3600",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(file).on("error", () => {
    if (!res.headersSent) sendJson(res, 500, { error: "Could not read frontend asset." });
    else res.destroy();
  }).pipe(res);
}

export function createUtilityFabricServer({
  distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist"),
  fetchImpl = fetch,
  maxRequestsPerMinute = 30
} = {}) {
  const root = path.resolve(distDir);
  const rate = new Map();

  return createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

    let url;
    try {
      url = new URL(req.url ?? "/", "http://utility-fabric.local");
    } catch {
      sendJson(res, 400, { error: "Invalid request URL." });
      return;
    }

    if (req.method === "GET" && url.pathname === "/healthz") {
      sendJson(res, 200, { ok: true, service: "utility-fabric", auth: "pi-platform-verified" });
      return;
    }

    if (url.pathname === "/api/auth/verify") {
      if (req.method !== "POST") {
        sendJson(res, 405, { error: "Method not allowed." });
        return;
      }
      const now = Date.now();
      const ip = String(req.socket.remoteAddress ?? "unknown");
      const window = rate.get(ip) ?? { start: now, count: 0 };
      if (now - window.start >= 60_000) {
        window.start = now;
        window.count = 0;
      }
      window.count += 1;
      rate.set(ip, window);
      if (rate.size > 2000) {
        for (const [key, value] of rate) {
          if (now - value.start >= 60_000) rate.delete(key);
          if (rate.size <= 1500) break;
        }
      }
      if (window.count > maxRequestsPerMinute) {
        sendJson(res, 429, { error: "Too many authentication attempts. Try again shortly." });
        return;
      }
      try {
        const body = await readJson(req);
        const token = body.accessToken;
        if (typeof token !== "string" || !TOKEN_PATTERN.test(token)) {
          throw Object.assign(new Error("A valid Pi access token is required."), { status: 400 });
        }
        const response = await fetchImpl(PI_ME_URL, {
          method: "GET",
          headers: { Authorization: "Bearer " + token, Accept: "application/json" },
          credentials: "omit",
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(10_000)
        });
        const identity = await response.json().catch(() => null);
        if (response.status === 401 || response.status === 403) {
          sendJson(res, 401, { verified: false, error: "Pi Platform rejected this access token." });
          return;
        }
        if (!response.ok) {
          sendJson(res, 502, { verified: false, error: "Pi Platform identity verification is temporarily unavailable." });
          return;
        }
        if (!identity || typeof identity.uid !== "string" || !identity.uid.trim() ||
            typeof identity.username !== "string" || !identity.username.trim()) {
          sendJson(res, 502, { verified: false, error: "Pi Platform returned an incomplete identity." });
          return;
        }
        sendJson(res, 200, {
          verified: true,
          uid: identity.uid,
          username: identity.username
        });
      } catch (error) {
        sendJson(res, Number.isInteger(error?.status) ? error.status : 502, {
          verified: false,
          error: error instanceof Error ? error.message : "Identity verification failed."
        });
      }
      return;
    }

    await serveStatic(req, res, root, url.pathname);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const port = Number(process.env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid TCP port.");
  }
  const server = createUtilityFabricServer();
  server.listen(port, "0.0.0.0", () => {
    process.stdout.write("Utility Fabric listening on port " + port + "\n");
  });
}
