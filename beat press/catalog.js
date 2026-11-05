const catalogAudio = document.getElementById("catalogAudio");
let catalogRequest = 0;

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
    button.textContent = playing ? "정지" : "재생";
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
  document.getElementById("previewMusic").textContent = "배경음악 미리 듣기";
  if (catalogAudio.dataset.track !== track.id) {
    catalogAudio.src = url;
    catalogAudio.dataset.track = track.id;
  }
  catalogAudio.volume = Number(document.getElementById("volume").value) / 100;
  catalogAudio.hidden = false;
  try {
    await catalogAudio.play();
  } catch {
    document.getElementById("catalogStatus").textContent = "이 곡을 재생하지 못했습니다.";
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
    title.textContent = typeof track.title === "string" && track.title ? track.title : "제목 없음";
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
      button.textContent = "재생 없음";
      button.disabled = true;
    } else {
      button.dataset.catalogId = track.id;
      button.textContent = "재생";
      button.onclick = () => toggleCatalog(track);
    }
    item.append(text, button);
    list.append(item);
  }
  markCatalogButtons();
}

async function searchCatalog() {
  const query = document.getElementById("catalogQuery").value.trim();
  const status = document.getElementById("catalogStatus");
  const button = document.getElementById("catalogSearch");
  if (!query) {
    status.textContent = "검색어를 입력해 주세요.";
    document.getElementById("catalogResults").replaceChildren();
    return;
  }
  const request = ++catalogRequest;
  button.disabled = true;
  status.textContent = "검색 중";
  document.getElementById("catalogResults").replaceChildren();
  try {
    const response = await fetch(`/api/music/search?query=${encodeURIComponent(query)}&limit=8`);
    const body = await response.json();
    if (request !== catalogRequest) return;
    if (!response.ok || !body || body.ok !== true || !Array.isArray(body.data)) {
      status.textContent = "음악을 가져오지 못했습니다. 잠시 후 다시 검색해 주세요.";
      return;
    }
    if (!body.data.length) {
      status.textContent = "검색 결과가 없습니다.";
      return;
    }
    status.textContent = `${body.data.length}곡`;
    renderCatalog(body.data);
  } catch {
    if (request !== catalogRequest) return;
    status.textContent = "음악을 가져오지 못했습니다. 잠시 후 다시 검색해 주세요.";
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
  document.getElementById("catalogStatus").textContent = "이 곡을 재생하지 못했습니다.";
  markCatalogButtons();
});
