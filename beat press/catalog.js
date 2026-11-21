const catalogAudio = document.getElementById("catalogAudio");
let catalogRequest = 0;
let catalogTracks = [];
let catalogStatusKey = "";
let catalogStatusCount = 0;

function paintCatalogStatus() {
  const status = document.getElementById("catalogStatus");
  if (!status || !catalogStatusKey) return;
  status.textContent = catalogStatusKey === "trackCount" ? t("trackCount", { n: catalogStatusCount }) : t(catalogStatusKey);
}

function setCatalogStatus(key, count) {
  catalogStatusKey = key;
  catalogStatusCount = count || 0;
  paintCatalogStatus();
}

function pauseCatalog() {
  catalogAudio.pause();
}

function artistNames(track) {
  if (!Array.isArray(track.artists)) return "";
  return track.artists
    .filter((item) => Array.isArray(item) && item[1] && typeof item[1].name === "string")
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map((item) => item[1].name)
    .join(", ");
}

function catalogFile(track) {
  const value = track.files && typeof track.files.mp3 === "string" ? track.files.mp3 : "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !url.hostname.endsWith("freetouse.com")) return "";
    return url.href;
  } catch {
    return "";
  }
}

function clock(seconds) {
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) return "";
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function markCatalogButtons() {
  document.querySelectorAll("[data-catalog-id]").forEach((button) => {
    const playing = catalogAudio.dataset.track === button.dataset.catalogId && !catalogAudio.paused;
    button.textContent = playing ? t("stop") : t("play");
  });
}

async function toggleCatalog(track) {
  const url = catalogFile(track);
  if (!url) return;
  if (catalogAudio.dataset.track === track.id && !catalogAudio.paused) {
    catalogAudio.pause();
    return;
  }
  const bgm = document.getElementById("bgm");
  bgm.pause();
  bgm.currentTime = 0;
  document.getElementById("previewMusic").textContent = t("previewMusic");
  if (catalogAudio.dataset.track !== track.id) {
    catalogAudio.src = url;
    catalogAudio.dataset.track = track.id;
  }
  catalogAudio.volume = Number(document.getElementById("volume").value) / 100;
  catalogAudio.hidden = false;
  try {
    await catalogAudio.play();
  } catch {
    catalogStatusKey = "playFailed";
    document.getElementById("catalogStatus").textContent = t("playFailed");
  }
  markCatalogButtons();
}

function renderCatalog(tracks) {
  const list = document.getElementById("catalogResults");
  list.replaceChildren();
  for (const track of tracks) {
    const item = document.createElement("div");
    item.className = "catalog-item";
    const text = document.createElement("div");
    const title = document.createElement("b");
    title.textContent = typeof track.title === "string" && track.title ? track.title : t("untitled");
    text.append(title);
    const meta = document.createElement("small");
    const parts = [artistNames(track), typeof track.genre === "string" ? track.genre : "", clock(track.duration)].filter(Boolean);
    meta.textContent = parts.join(" · ");
    text.append(meta);
    const button = document.createElement("button");
    button.className = "secondary";
    button.type = "button";
    const file = catalogFile(track);
    if (!file || typeof track.id !== "string") {
      button.textContent = t("noAudio");
      button.disabled = true;
    } else {
      button.dataset.catalogId = track.id;
      button.textContent = t("play");
      button.onclick = () => toggleCatalog(track);
    }
    item.append(text, button);
    list.append(item);
  }
  markCatalogButtons();
}

async function searchCatalog() {
  const query = document.getElementById("catalogQuery").value.trim();
  const button = document.getElementById("catalogSearch");
  if (!query) {
    setCatalogStatus("searchEmpty");
    document.getElementById("catalogResults").replaceChildren();
    catalogTracks = [];
    return;
  }
  const request = ++catalogRequest;
  button.disabled = true;
  setCatalogStatus("searching");
  document.getElementById("catalogResults").replaceChildren();
  try {
    const response = await fetch(`/api/music/search?query=${encodeURIComponent(query)}&limit=8`);
    const body = await response.json();
    if (request !== catalogRequest) return;
    if (!response.ok || !body || body.ok !== true || !Array.isArray(body.data)) {
      setCatalogStatus(body && body.code ? body.code : "music_down");
      return;
    }
    if (!body.data.length) {
      catalogTracks = [];
      setCatalogStatus("noResults");
      return;
    }
    catalogTracks = body.data;
    setCatalogStatus("trackCount", body.data.length);
    renderCatalog(body.data);
  } catch {
    if (request !== catalogRequest) return;
    setCatalogStatus("music_down");
  } finally {
    if (request === catalogRequest) button.disabled = false;
  }
}

document.getElementById("catalogSearch").onclick = searchCatalog;
document.getElementById("catalogQuery").addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  searchCatalog();
});
document.getElementById("volume").addEventListener("input", () => {
  catalogAudio.volume = Number(document.getElementById("volume").value) / 100;
});
catalogAudio.addEventListener("pause", markCatalogButtons);
catalogAudio.addEventListener("play", markCatalogButtons);
catalogAudio.addEventListener("error", () => {
  catalogStatusKey = "playFailed";
  document.getElementById("catalogStatus").textContent = t("playFailed");
  markCatalogButtons();
});
onLang(() => {
  paintCatalogStatus();
  markCatalogButtons();
  if (catalogTracks.length) renderCatalog(catalogTracks);
});
