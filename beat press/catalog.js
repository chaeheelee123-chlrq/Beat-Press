const catalogAudio = document.getElementById("catalogAudio");
let catalogRequest = 0;
let catalogTracks = [];
let catalogStatusKey = "";
let catalogStatusCount = 0;
let tempoJob = 0;
let tempoPick = null;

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
    const actions = document.createElement("div");
    actions.className = "catalog-actions";
    const button = document.createElement("button");
    button.className = "secondary";
    button.type = "button";
    const file = catalogFile(track);
    if (!file || typeof track.id !== "string") {
      button.textContent = t("noAudio");
      button.disabled = true;
      actions.append(button);
    } else {
      button.dataset.catalogId = track.id;
      button.textContent = t("play");
      button.onclick = () => toggleCatalog(track);
      const analyze = document.createElement("button");
      analyze.className = "secondary";
      analyze.type = "button";
      analyze.dataset.applyId = track.id;
      analyze.textContent = tempoPick && tempoPick.id === track.id ? t("applied") : t("analyze");
      analyze.onclick = () => analyzeTrack(track);
      actions.append(button, analyze);
    }
    item.append(text, actions);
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

function paintTempo() {
  const status = document.getElementById("tempoStatus");
  const fix = document.getElementById("tempoFix");
  if (!tempoPick) {
    status.textContent = "";
    fix.hidden = true;
    document.querySelectorAll("[data-apply-id]").forEach((button) => {
      button.textContent = t("analyze");
    });
    return;
  }
  status.textContent = t("tempoRead", {
    bpm: Math.round(tempoPick.base * tempoPick.factor),
    time: tempoPick.downbeat.toFixed(2)
  });
  fix.hidden = false;
  document.querySelectorAll("[data-apply-id]").forEach((button) => {
    button.textContent = button.dataset.applyId === tempoPick.id ? t("applied") : t("analyze");
  });
}

function shiftTempo(factor) {
  if (!tempoPick) return;
  const next = tempoPick.factor * factor;
  const bpm = Math.round(tempoPick.base * next);
  if (bpm < 40 || bpm > 240) return;
  tempoPick.factor = next;
  tempoPick.bpm = bpm;
  window.catalogTempo = tempoPick;
  paintTempo();
}

function estimateTempo(audio) {
  const rate = audio.sampleRate;
  const channels = audio.numberOfChannels;
  const envRate = 200;
  const hop = Math.max(1, Math.round(rate / envRate));
  const skip = Math.min(Math.floor(rate * 12), Math.floor(audio.length * 0.25));
  const span = Math.min(audio.length - skip, Math.floor(rate * 40));
  if (span < rate * 8) throw new Error("short");
  const frames = Math.floor(span / hop);
  const env = new Float32Array(frames);
  const data = [];
  for (let c = 0; c < channels; c++) data.push(audio.getChannelData(c));
  for (let i = 0; i < frames; i++) {
    const from = skip + i * hop;
    let sum = 0;
    for (let c = 0; c < channels; c++) {
      const channel = data[c];
      for (let j = 0; j < hop; j++) sum += Math.abs(channel[from + j]);
    }
    env[i] = sum;
  }
  const flux = new Float32Array(frames);
  for (let i = 1; i < frames; i++) {
    const rise = env[i] - env[i - 1];
    flux[i] = rise > 0 ? rise : 0;
  }
  const lagMin = Math.round(envRate * 60 / 180);
  const lagMax = Math.round(envRate * 60 / 70);
  let bestLag = lagMin;
  let best = -1;
  for (let lag = lagMin; lag <= lagMax; lag++) {
    let corr = 0;
    const last = frames - lag;
    for (let i = 0; i < last; i++) corr += flux[i] * flux[i + lag];
    if (corr > best) {
      best = corr;
      bestLag = lag;
    }
  }
  const bpm = Math.round(envRate * 60 / bestLag);
  let bestOff = 0;
  let bestScore = -1;
  for (let off = 0; off < bestLag; off++) {
    let score = 0;
    let count = 0;
    for (let i = off; i < frames; i += bestLag) {
      score += flux[i];
      count++;
    }
    if (count && score / count > bestScore) {
      bestScore = score / count;
      bestOff = off;
    }
  }
  const beat = 60 / bpm;
  const downbeat = ((skip / rate) + bestOff / envRate) % beat;
  return { bpm, downbeat };
}

async function analyzeTrack(track) {
  const url = catalogFile(track);
  if (!url || typeof track.id !== "string") return;
  const job = ++tempoJob;
  tempoPick = null;
  window.catalogTempo = null;
  paintTempo();
  document.getElementById("tempoStatus").textContent = t("analyzing");
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("tempo");
    const raw = await response.arrayBuffer();
    const context = new AudioContext();
    try {
      await context.resume();
      const audio = await context.decodeAudioData(raw.slice(0));
      const estimate = estimateTempo(audio);
      if (job !== tempoJob) return;
      tempoPick = {
        id: track.id,
        title: typeof track.title === "string" ? track.title : "",
        url,
        base: estimate.bpm,
        factor: 1,
        bpm: estimate.bpm,
        downbeat: estimate.downbeat
      };
      window.catalogTempo = tempoPick;
      paintTempo();
    } finally {
      await context.close();
    }
  } catch {
    if (job !== tempoJob) return;
    tempoPick = null;
    window.catalogTempo = null;
    document.getElementById("tempoStatus").textContent = t("analyzeFailed");
    document.getElementById("tempoFix").hidden = true;
  }
}

async function loadRandom() {
  const request = ++catalogRequest;
  const button = document.getElementById("catalogShuffle");
  button.disabled = true;
  document.getElementById("catalogQuery").value = "";
  setCatalogStatus("loadingTracks");
  document.getElementById("catalogResults").replaceChildren();
  try {
    const response = await fetch("/api/music/random");
    const body = await response.json();
    if (request !== catalogRequest) return;
    if (!response.ok || !body || body.ok !== true || !Array.isArray(body.data)) {
      setCatalogStatus(body && body.code ? body.code : "music_down");
      return;
    }
    const tracks = body.data.filter((track) => track.is_premium !== true).slice(0, 8);
    if (!tracks.length) {
      catalogTracks = [];
      setCatalogStatus("noResults");
      return;
    }
    catalogTracks = tracks;
    setCatalogStatus("trackCount", tracks.length);
    renderCatalog(tracks);
  } catch {
    if (request !== catalogRequest) return;
    setCatalogStatus("music_down");
  } finally {
    if (request === catalogRequest) button.disabled = false;
  }
}

document.getElementById("catalogSearch").onclick = searchCatalog;
document.getElementById("catalogShuffle").onclick = loadRandom;
function clearTempo() {
  tempoJob++;
  tempoPick = null;
  window.catalogTempo = null;
  paintTempo();
  if (typeof restoreBgm === "function") restoreBgm();
}

document.getElementById("tempoHalf").onclick = () => shiftTempo(0.5);
document.getElementById("tempoDouble").onclick = () => shiftTempo(2);
document.getElementById("tempoClear").onclick = clearTempo;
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
  paintTempo();
  if (catalogTracks.length) renderCatalog(catalogTracks);
});
loadRandom();
