import { createClient } from "@supabase/supabase-js";

export function supabaseUrl() {
  return process.env.SUPABASE_URL || "";
}

export function supabasePublishableKey() {
  return process.env.SUPABASE_PUBLISHABLE_KEY || "";
}

export function supabaseConfigured() {
  return Boolean(supabaseUrl() && supabasePublishableKey());
}

export function createSupabase() {
  const url = supabaseUrl();
  const key = supabasePublishableKey();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

function authMessage(error) {
  const message = String(error?.message || "");
  if (/invalid login credentials/i.test(message)) return "bad_login";
  if (/email not confirmed/i.test(message)) return "confirm_email";
  if (/already registered/i.test(message)) return "already_registered";
  if (/at least 6/i.test(message)) return "password_short";
  if (/rate limit/i.test(message)) return "rate_limit";
  return "auth_failed";
}

export function validateAccount(email, password) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "email_format";
  if (password.length < 6) return "password_short";
  if (password.length > 72) return "password_long";
  return "";
}

function sessionResult(data, error) {
  if (error || !data) {
    const code = authMessage(error);
    return { ok: false, code, error: code };
  }
  const email = data.user?.email || data.session?.user?.email || "";
  if (!data.session) {
    const identities = data.user?.identities;
    if (Array.isArray(identities) && identities.length === 0) {
      return { ok: false, code: "already_registered", error: "already_registered" };
    }
    return { ok: true, needsVerification: true, email };
  }
  return { ok: true, needsVerification: false, email, session: data.session };
}

export async function signUpWithEmail(email, password) {
  const client = createSupabase();
  if (!client) return { ok: false, code: "auth_config", error: "auth_config" };
  const { data, error } = await client.auth.signUp({ email, password });
  return sessionResult(data, error);
}

export async function signInWithEmail(email, password) {
  const client = createSupabase();
  if (!client) return { ok: false, code: "auth_config", error: "auth_config" };
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  return sessionResult(data, error);
}

export async function userFromAccessToken(token) {
  const client = createSupabase();
  if (!client || !token) return null;
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user?.id || !data.user.email) return null;
  return { id: data.user.id, email: data.user.email };
}

export async function refreshAuth(refreshToken) {
  const client = createSupabase();
  if (!client || !refreshToken) return { ok: false };
  const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) return { ok: false };
  return { ok: true, email: data.user?.email || data.session.user?.email || "", session: data.session };
}

export async function signOutAuth(accessToken) {
  if (!accessToken || !supabaseConfigured()) return;
  await fetch(new URL("/auth/v1/logout", supabaseUrl()), {
    method: "POST",
    headers: {
      apikey: supabasePublishableKey(),
      Authorization: `Bearer ${accessToken}`
    }
  });
}

function wholeNumber(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

export async function saveGameSession(accessToken, input) {
  const user = await userFromAccessToken(accessToken);
  if (!user) return { ok: false, status: 401, code: "login_required", error: "login_required" };
  const mode = input.mode;
  const level = input.level;
  if (!["word", "random", "letters"].includes(mode) || !["easy", "normal", "hard"].includes(level)) {
    return { ok: false, status: 400, code: "record_invalid", error: "record_invalid" };
  }
  const orderWord = mode === "word" ? String(input.orderWord || "") : null;
  const letterRow = mode === "letters" ? String(input.letterRow || "") : null;
  if (mode === "word" && !/^[a-z]{2,16}$/.test(orderWord)) return { ok: false, status: 400, code: "practice_word", error: "practice_word" };
  if (mode === "letters" && !/^[a-z]{7,10}$/.test(letterRow)) return { ok: false, status: 400, code: "letter_row", error: "letter_row" };
  const counts = [input.perfect, input.great, input.wrong, input.miss, input.lettersProcessed, input.lettersTotal, input.maxCombo];
  if (!counts.every((value) => wholeNumber(value, 0, 100000))) return { ok: false, status: 400, code: "record_invalid", error: "record_invalid" };
  if (!wholeNumber(input.shipped, 0, 12) || !wholeNumber(input.rework, 0, 12)) return { ok: false, status: 400, code: "record_invalid", error: "record_invalid" };
  if (typeof input.completed !== "boolean") return { ok: false, status: 400, code: "record_invalid", error: "record_invalid" };
  if (input.lettersProcessed !== input.perfect + input.great + input.wrong + input.miss) return { ok: false, status: 400, code: "record_invalid", error: "record_invalid" };
  if (input.lettersTotal < input.lettersProcessed || input.maxCombo > input.lettersProcessed) return { ok: false, status: 400, code: "record_invalid", error: "record_invalid" };
  const hits = input.perfect + input.great;
  const response = await fetch(new URL("/rest/v1/sessions", supabaseUrl()), {
    method: "POST",
    headers: {
      apikey: supabasePublishableKey(),
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal"
    },
    body: JSON.stringify({
      user_id: user.id,
      mode,
      level,
      order_word: orderWord,
      letter_row: letterRow,
      completed: input.completed,
      score: input.perfect * 1000 + input.great * 600,
      accuracy: input.lettersProcessed ? Math.round(hits / input.lettersProcessed * 100) : 0,
      max_combo: input.maxCombo,
      perfect_count: input.perfect,
      great_count: input.great,
      wrong_count: input.wrong,
      miss_count: input.miss,
      letters_processed: input.lettersProcessed,
      letters_total: input.lettersTotal,
      shipped_count: input.shipped,
      rework_count: input.rework
    })
  });
  if (!response.ok) return { ok: false, status: 502, code: "save_failed", error: "save_failed" };
  return { ok: true, status: 201 };
}

function sessionCount(value, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > max) return null;
  return number;
}

function publicSession(row) {
  const mode = row?.mode;
  const level = row?.level;
  if (!["word", "random", "letters"].includes(mode) || !["easy", "normal", "hard"].includes(level)) return null;
  if (typeof row.completed !== "boolean") return null;
  const score = sessionCount(row.score, 100000000);
  const accuracy = sessionCount(row.accuracy, 100);
  const maxCombo = sessionCount(row.max_combo, 100000);
  const playedAt = Date.parse(row.played_at);
  if (score === null || accuracy === null || maxCombo === null || !Number.isFinite(playedAt)) return null;
  const orderWord = row.order_word == null ? null : String(row.order_word);
  const letterRow = row.letter_row == null ? null : String(row.letter_row);
  if (orderWord !== null && !/^[a-z]{2,16}$/.test(orderWord)) return null;
  if (letterRow !== null && !/^[a-z]{7,10}$/.test(letterRow)) return null;
  return {
    mode,
    level,
    orderWord,
    letterRow,
    completed: row.completed,
    score,
    accuracy,
    maxCombo,
    playedAt: new Date(playedAt).toISOString()
  };
}

export async function listGameSessions(accessToken) {
  const user = await userFromAccessToken(accessToken);
  if (!user || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)) {
    return { ok: false, status: 401, code: "login_required", error: "login_required" };
  }
  const url = new URL("/rest/v1/sessions", supabaseUrl());
  url.searchParams.set("select", "mode,level,order_word,letter_row,completed,score,accuracy,max_combo,played_at");
  url.searchParams.set("user_id", `eq.${user.id}`);
  url.searchParams.set("order", "played_at.desc");
  url.searchParams.set("limit", "10");
  const response = await fetch(url, {
    headers: {
      apikey: supabasePublishableKey(),
      Authorization: `Bearer ${accessToken}`
    }
  });
  if (response.status === 401) return { ok: false, status: 401, code: "login_required", error: "login_required" };
  if (!response.ok) return { ok: false, status: 502, code: "load_failed", error: "load_failed" };
  const rows = await response.json();
  if (!Array.isArray(rows)) return { ok: false, status: 502, code: "load_failed", error: "load_failed" };
  return { ok: true, status: 200, sessions: rows.map(publicSession).filter(Boolean) };
}

export async function checkSupabase() {
  if (!supabaseConfigured() || !createSupabase()) {
    return { ok: false, configured: false, reachable: false };
  }
  try {
    const response = await fetch(new URL("/auth/v1/settings", supabaseUrl()), {
      headers: {
        apikey: supabasePublishableKey(),
        Authorization: `Bearer ${supabasePublishableKey()}`
      }
    });
    return { ok: response.ok, configured: true, reachable: response.ok };
  } catch {
    return { ok: false, configured: true, reachable: false };
  }
}
