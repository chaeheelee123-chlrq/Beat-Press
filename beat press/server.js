import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  checkSupabase,
  refreshAuth,
  signInWithEmail,
  signOutAuth,
  signUpWithEmail,
  listGameSessions,
  saveGameSession,
  supabaseConfigured,
  userFromAccessToken,
  validateAccount
} from "./supabase.js";

const gameRoot = path.dirname(fileURLToPath(import.meta.url));
loadEnv(path.join(gameRoot, "..", ".env"));
const publicFiles = new Set([
  "index.html",
  "i18n.js",
  "catalog.js",
  "auth.js",
  "audio/stamp-hit.wav"
]);

const port = Number(process.env.PORT) || 5176;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".wav": "audio/wav"
};

function loadEnv(file) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    return;
  }
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const name = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[name] === undefined) process.env[name] = value;
  }
}

function sendJson(res, status, body, cookies = []) {
  if (cookies.length) res.setHeader("Set-Cookie", cookies);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(body));
}

function readCookies(req) {
  const cookies = {};
  for (const part of (req.headers.cookie || "").split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    cookies[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  }
  return cookies;
}

function cookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearCookie(name) {
  return cookie(name, "", 0);
}

function sessionCookies(session) {
  return [
    cookie("bp_access", session.access_token, session.expires_in || 3600),
    cookie("bp_refresh", session.refresh_token, 60 * 60 * 24 * 30)
  ];
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 4000) {
        reject(new Error("too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(new Error("bad json"));
      }
    });
    req.on("error", reject);
  });
}

async function accountBody(req) {
  const body = await readJson(req);
  return {
    email: String(body.email || "").trim(),
    password: String(body.password || "")
  };
}

async function handleAuth(req, res, url) {
  if (url.pathname === "/api/auth/session") {
    if (req.method !== "GET") {
      sendJson(res, 405, { ok: false, error: "GET only" });
      return;
    }
    const cookies = readCookies(req);
    if (cookies.bp_access) {
      const user = await userFromAccessToken(cookies.bp_access);
      if (user) {
        sendJson(res, 200, { ok: true, email: user.email });
        return;
      }
    }
    if (cookies.bp_refresh) {
      const refreshed = await refreshAuth(cookies.bp_refresh);
      if (refreshed.ok) {
        sendJson(res, 200, { ok: true, email: refreshed.email }, sessionCookies(refreshed.session));
        return;
      }
    }
    sendJson(res, 200, { ok: true, email: null });
    return;
  }

  if (url.pathname === "/api/auth/logout") {
    if (req.method !== "POST") {
      sendJson(res, 405, { ok: false, error: "POST only" });
      return;
    }
    const cookies = readCookies(req);
    await signOutAuth(cookies.bp_access);
    sendJson(res, 200, { ok: true, email: null }, [clearCookie("bp_access"), clearCookie("bp_refresh")]);
    return;
  }

  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, error: "POST only" });
    return;
  }
  const account = await accountBody(req);
  const problem = validateAccount(account.email, account.password);
  if (problem) {
    sendJson(res, 400, { ok: false, code: problem, error: problem });
    return;
  }
  const result = url.pathname === "/api/auth/signup"
    ? await signUpWithEmail(account.email, account.password)
    : await signInWithEmail(account.email, account.password);
  if (!result.ok) {
    sendJson(res, 401, { ok: false, code: result.code || result.error, error: result.error });
    return;
  }
  if (result.needsVerification) {
    sendJson(res, 200, {
      ok: true,
      needsVerification: true,
      email: result.email,
      code: "verify_email",
      message: "가입 메일을 보냈습니다. 메일의 인증 링크를 누른 뒤 로그인해 주세요."
    });
    return;
  }
  sendJson(res, 200, { ok: true, email: result.email }, sessionCookies(result.session));
}

async function currentAccess(req) {
  const cookies = readCookies(req);
  if (cookies.bp_access && await userFromAccessToken(cookies.bp_access)) {
    return { token: cookies.bp_access, cookies: [] };
  }
  if (cookies.bp_refresh) {
    const refreshed = await refreshAuth(cookies.bp_refresh);
    if (refreshed.ok && refreshed.session?.access_token) {
      return { token: refreshed.session.access_token, cookies: sessionCookies(refreshed.session) };
    }
  }
  return null;
}

async function handleSessionList(req, res) {
  const access = await currentAccess(req);
  if (!access) {
    sendJson(res, 401, { ok: false, code: "login_required", error: "login_required" });
    return;
  }
  const result = await listGameSessions(access.token);
  sendJson(res, result.status, {
    ok: result.ok,
    code: result.ok ? undefined : result.code,
    error: result.ok ? undefined : result.error,
    sessions: result.sessions
  }, access.cookies);
}

async function handleSessionSave(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, error: "POST only" });
    return;
  }
  const access = await currentAccess(req);
  if (!access) {
    sendJson(res, 401, { ok: false, code: "login_required", error: "login_required" });
    return;
  }
  const record = await readJson(req);
  const result = await saveGameSession(access.token, record);
  sendJson(res, result.status, { ok: result.ok, code: result.code, error: result.error }, access.cookies);
}

async function randomMusic(req, res) {
  if (req.method !== "GET") {
    sendJson(res, 405, { ok: false, error: "GET only" });
    return;
  }
  const upstream = new URL("https://api.freetouse.com/v3/music/categories/8a9ec7d9-4a38-ad1c-4d45-0421efb81c9d/tracks");
  upstream.searchParams.set("order", "random");
  upstream.searchParams.set("limit", "12");
  try {
    const response = await fetch(upstream);
    const body = await response.text();
    res.writeHead(response.ok ? 200 : response.status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(body);
  } catch {
    sendJson(res, 502, { ok: false, code: "music_down", error: "music_down" });
  }
}

async function searchMusic(req, res, url) {
  if (req.method !== "GET") {
    sendJson(res, 405, { ok: false, error: "GET only" });
    return;
  }
  const query = url.searchParams.get("query")?.trim() ?? "";
  if (!query || query.length > 80) {
    sendJson(res, 400, { ok: false, code: "search_query", error: "search_query" });
    return;
  }
  const limit = Math.min(8, Math.max(1, Number(url.searchParams.get("limit")) || 8));
  const offset = Math.min(200, Math.max(0, Number(url.searchParams.get("offset")) || 0));
  const upstream = new URL("https://api.freetouse.com/v3/music/tracks/search");
  upstream.searchParams.set("query", query);
  upstream.searchParams.set("limit", String(limit));
  upstream.searchParams.set("offset", String(offset));
  try {
    const response = await fetch(upstream);
    const body = await response.text();
    res.writeHead(response.ok ? 200 : response.status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(body);
  } catch {
    sendJson(res, 502, { ok: false, code: "music_down", error: "music_down" });
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/api/music/search") {
    searchMusic(req, res, url);
    return;
  }
  if (url.pathname === "/api/music/random") {
    randomMusic(req, res);
    return;
  }
  if (url.pathname === "/api/supabase/health") {
    if (req.method !== "GET") {
      sendJson(res, 405, { ok: false, error: "GET only" });
      return;
    }
    checkSupabase().then((result) => sendJson(res, result.ok ? 200 : 503, result));
    return;
  }
  if (url.pathname === "/api/sessions") {
    const task = req.method === "GET" ? handleSessionList(req, res) : handleSessionSave(req, res);
    task.catch(() => {
      if (!res.headersSent) sendJson(res, 500, { ok: false, code: "load_failed", error: "load_failed" });
    });
    return;
  }
  if (url.pathname.startsWith("/api/auth/")) {
    handleAuth(req, res, url).catch(() => {
      if (!res.headersSent) sendJson(res, 500, { ok: false, code: "auth_failed", error: "auth_failed" });
    });
    return;
  }
  const file = requestedFile(url.pathname);
  if (!file) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(data);
  });
});

function requestedFile(pathname) {
  if (pathname === "/") pathname = "/index.html";
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const normalized = path.posix.normalize(decoded);
  if (!normalized.startsWith("/") || normalized.includes("\0")) return null;
  const relative = normalized.slice(1);
  if (!publicFiles.has(relative)) return null;
  const file = path.resolve(gameRoot, relative);
  const fromRoot = path.relative(gameRoot, file);
  if (fromRoot.startsWith("..") || path.isAbsolute(fromRoot)) return null;
  return file;
}

server.listen(port, () => {
  console.log(`Beat Press http://localhost:${port}/`);
  console.log(supabaseConfigured() ? "Supabase: configured" : "Supabase: missing");
});
