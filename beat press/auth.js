const accountForm = document.getElementById("accountForm");
const accountStatus = document.getElementById("accountStatus");
const accountUser = document.getElementById("accountUser");
const accountEmailText = document.getElementById("accountEmailText");
const accountPassword = document.getElementById("accountPassword");

let accountKey = "";

function paintAccount() {
  accountStatus.textContent = accountKey ? t(accountKey) : "";
}

function showAccount(email) {
  accountForm.hidden = true;
  accountUser.hidden = false;
  accountEmailText.textContent = email;
  accountKey = "";
  paintAccount();
  accountPassword.value = "";
  loadRecords();
}

function showAccountForm(key) {
  accountForm.hidden = false;
  accountUser.hidden = true;
  accountPassword.value = "";
  accountKey = key || "";
  paintAccount();
  clearRecords();
}

async function sendAccount(path) {
  const email = document.getElementById("accountEmail").value.trim();
  const password = accountPassword.value;
  accountKey = "checking";
  paintAccount();
  try {
    const response = await fetch(path, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const body = await response.json();
    accountPassword.value = "";
    if (!response.ok || body.ok === false) {
      accountKey = body.code || "auth_failed";
      paintAccount();
      if (!body.code) accountStatus.textContent = apiText(body, "auth_failed");
      return;
    }
    if (body.needsVerification) {
      showAccountForm(body.code || "verify_email");
      return;
    }
    showAccount(body.email);
  } catch {
    accountPassword.value = "";
    accountKey = "auth_down";
    paintAccount();
  }
}

accountForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendAccount("/api/auth/login");
});
document.getElementById("accountSignup").addEventListener("click", () => sendAccount("/api/auth/signup"));
document.getElementById("accountLogout").addEventListener("click", async () => {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
  } catch {}
  showAccountForm("loggedOut");
});

fetch("/api/auth/session", { credentials: "same-origin" })
  .then((response) => response.json())
  .then((body) => {
    if (body.email) showAccount(body.email);
  })
  .catch(() => {});

let saveKey = "";

function paintSave() {
  const status = document.getElementById("saveStatus");
  if (status && saveKey) status.textContent = t(saveKey);
}

async function saveSession(record) {
  const status = document.getElementById("saveStatus");
  if (!status) return;
  saveKey = "saving";
  paintSave();
  try {
    const response = await fetch("/api/sessions", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record)
    });
    const body = await response.json();
    if (response.status === 401) {
      saveKey = "saveLogin";
      paintSave();
      return;
    }
    if (response.ok && body.ok) {
      saveKey = "saved";
      paintSave();
      loadRecords();
      return;
    }
    saveKey = body.code || "save_failed";
    paintSave();
  } catch {
    saveKey = "save_failed";
    paintSave();
  }
}

const levelKeys = { easy: "levelEasy", normal: "levelNormal", hard: "levelHard" };
const modeKeys = { word: "modeWord", random: "modeRandom", letters: "modeLetters" };
let recordsRequest = 0;
let recordsKey = "";
let recordsRows = [];
let recordsOpen = false;

function recordViews() {
  return ["records", "setupRecords"].flatMap((id) => {
    const root = document.getElementById(id);
    const status = document.getElementById(`${id}Status`);
    const list = document.getElementById(`${id}List`);
    return root && status && list ? [{ root, status, list }] : [];
  });
}

function clearRecords() {
  recordsRequest += 1;
  recordsOpen = false;
  recordsKey = "";
  recordsRows = [];
  for (const view of recordViews()) {
    view.root.hidden = true;
    view.status.textContent = "";
    view.list.replaceChildren();
  }
}

function recordTitle(row) {
  if (row.mode === "word" && row.orderWord) return row.orderWord.toUpperCase();
  if (row.mode === "letters" && row.letterRow) return row.letterRow.toUpperCase();
  return t(modeKeys[row.mode]);
}

function recordItem(row) {
  const item = document.createElement("article");
  item.className = "record";
  const text = document.createElement("div");
  const title = document.createElement("b");
  title.textContent = recordTitle(row);
  const meta = document.createElement("small");
  const played = new Date(row.playedAt);
  const time = Number.isNaN(played.getTime()) ? "" : played.toLocaleString(lang === "en" ? "en-US" : "ko-KR", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
  meta.textContent = [t(modeKeys[row.mode]), t(levelKeys[row.level]), t(row.completed ? "recordDone" : "recordStop"), time].join(" · ");
  text.append(title, meta);
  const score = document.createElement("div");
  score.className = "score";
  const points = document.createElement("b");
  points.textContent = row.score.toLocaleString(lang === "en" ? "en-US" : "ko-KR");
  const detail = document.createElement("span");
  detail.textContent = t("recordDetail", { accuracy: row.accuracy, combo: row.maxCombo });
  score.append(points, detail);
  item.append(text, score);
  return item;
}

function showRecords(key, rows) {
  recordsKey = key;
  recordsRows = rows;
  recordsOpen = true;
  const message = key ? t(key) : "";
  for (const view of recordViews()) {
    view.root.hidden = false;
    view.status.textContent = message;
    view.list.replaceChildren(...rows.map(recordItem));
  }
}

function visibleRecord(row) {
  return modeKeys[row?.mode] && levelKeys[row?.level] && Number.isInteger(row.score) && Number.isInteger(row.accuracy) && Number.isInteger(row.maxCombo) && typeof row.completed === "boolean";
}

async function loadRecords() {
  const request = ++recordsRequest;
  showRecords("recordsLoading", []);
  try {
    const response = await fetch("/api/sessions", { credentials: "same-origin", cache: "no-store" });
    const body = await response.json();
    if (request !== recordsRequest) return;
    if (response.status === 401) {
      clearRecords();
      return;
    }
    const sessions = Array.isArray(body.sessions) ? body.sessions.filter(visibleRecord) : null;
    if (!response.ok || body.ok !== true || !sessions) {
      showRecords(body.code || "load_failed", []);
      return;
    }
    showRecords(sessions.length ? "" : "recordsEmpty", sessions);
  } catch {
    if (request !== recordsRequest) return;
    showRecords("load_failed", []);
  }
}

onLang(() => {
  paintAccount();
  paintSave();
  if (recordsOpen) showRecords(recordsKey, recordsRows);
});

