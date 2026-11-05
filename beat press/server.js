import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { geminiConfigured } from "./gemini.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
loadEnv(path.join(root, ".env"));

const port = Number(process.env.PORT) || 5176;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2"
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
    if (eq === -1) {
      if (!process.env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = trimmed;
      continue;
    }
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

function isSecret(file) {
  const base = path.basename(file).toLowerCase();
  return base === ".env" || base.startsWith(".env.") || base === "gemini.js";
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(body));
}

async function searchMusic(req, res, url) {
  if (req.method !== "GET") {
    sendJson(res, 405, { ok: false, error: "GET only" });
    return;
  }
  const query = url.searchParams.get("query")?.trim() ?? "";
  if (!query || query.length > 80) {
    sendJson(res, 400, { ok: false, error: "검색어를 확인해 주세요." });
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
    sendJson(res, 502, { ok: false, error: "음악 검색 서버에 연결하지 못했습니다." });
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/api/music/search") {
    searchMusic(req, res, url);
    return;
  }
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith("/")) pathname += "index.html";
  const file = path.resolve(root, `.${pathname}`);
  if (!file.startsWith(root) || isSecret(file)) {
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

server.listen(port, () => {
  console.log(`Beat Press http://localhost:${port}/beat%20press/`);
  console.log(geminiConfigured() ? "Gemini API: loaded" : "Gemini API: missing");
});
