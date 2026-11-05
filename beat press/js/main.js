const $ = (id) => document.getElementById(id);

const MODES = {
  repeat: {
    name: "반복 단어",
    blurb: "PRESS 를 세 번 찍어요.",
    words: ["PRESS", "PRESS", "PRESS"]
  },
  chain: {
    name: "단어 이어쓰기",
    blurb: "LABEL, PRESS, SHIP 을 이어서 찍어요.",
    words: ["LABEL", "PRESS", "SHIP"]
  },
  check: {
    name: "활자 점검",
    blurb: "고른 줄의 알파벳을 순서대로 찍어요.",
    words: null
  }
};

const ROWS = {
  top: "QWERTYUIOP",
  home: "ASDFJKL;",
  bottom: "ZXCVBNM"
};

const SPEED = { easy: 1500, medium: 1050, hard: 760 };
const POINTS = { perfect: 100, good: 50 };

const state = {
  mode: "repeat",
  difficulty: "easy",
  row: "home",
  muted: false,
  music: 0.4,
  press: 0.8,
  running: false,
  paused: false,
  words: [],
  wordIndex: 0,
  index: 0,
  note: null,
  score: 0,
  combo: 0,
  maxCombo: 0,
  counts: { perfect: 0, good: 0, miss: 0 },
  raf: 0,
  moodTimer: 0,
  judgeTimer: 0,
  shipTimer: 0
};

let audioCtx;

function show(id) {
  document.body.dataset.screen = id;
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.hidden = screen.id !== id;
  });
}

function pad(n) {
  return String(n).padStart(6, "0");
}

function currentWord() {
  return state.words[state.wordIndex] || "";
}

function unlock() {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function envGain(value) {
  if (state.muted) return 0;
  return value;
}

function tone(freq, duration, type, volume) {
  if (!audioCtx || envGain(volume) <= 0) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(envGain(volume), audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playTick() {
  tone(180, 0.05, "square", state.music * 0.08);
}

function playPress(good) {
  tone(good ? 220 : 90, 0.08, "triangle", state.press * 0.2);
}

function playShip() {
  tone(523, 0.12, "triangle", state.press * 0.18);
  setTimeout(() => tone(784, 0.16, "triangle", state.press * 0.16), 120);
}

function setMood(mood) {
  const pick = $("pick");
  pick.dataset.mood = mood;
  pick.classList.toggle("is-happy", mood === "happy");
  clearTimeout(state.moodTimer);
  if (mood !== "idle") {
    state.moodTimer = setTimeout(() => {
      pick.dataset.mood = "idle";
      pick.classList.remove("is-happy");
    }, 700);
  }
}

function setJudge(label) {
  const judge = $("judge");
  judge.textContent = label;
  judge.className = `judge is-${label.toLowerCase()}`;
  clearTimeout(state.judgeTimer);
  state.judgeTimer = setTimeout(() => {
    judge.textContent = "";
    judge.className = "judge";
  }, 480);
}

function renderHud() {
  const word = currentWord();
  const glyphs = [...$("label").children];
  const shown = $("hud-word");
  shown.replaceChildren();
  [...word].forEach((char, index) => {
    const letter = document.createElement("span");
    letter.textContent = char;
    if (index < state.index) {
      letter.className = glyphs[index]?.classList.contains("is-miss") ? "bad" : "done";
    } else if (index === state.index) {
      letter.className = "current";
    }
    shown.append(letter);
  });
  const judged = state.counts.perfect + state.counts.good + state.counts.miss;
  $("hud-mode").textContent = MODES[state.mode].name;
  $("hud-score").textContent = pad(state.score);
  $("hud-combo").textContent = String(state.combo);
  $("hud-accuracy").textContent = judged
    ? `${Math.round(((state.counts.perfect + state.counts.good) / judged) * 100)}%`
    : "—";
  $("order-no").textContent = `${String(state.wordIndex + 1).padStart(2, "0")} / ${String(state.words.length).padStart(2, "0")}`;
}

function addGlyph(char, missed) {
  const glyph = document.createElement("span");
  glyph.className = missed ? "glyph is-miss" : "glyph";
  glyph.textContent = char;
  $("label").append(glyph);
}

function stamp() {
  const press = $("press");
  press.classList.remove("is-down");
  void press.offsetWidth;
  press.classList.add("is-down");
  setTimeout(() => press.classList.remove("is-down"), 160);
}

function clearNote() {
  $("lane").querySelectorAll(".note").forEach((note) => note.remove());
  state.note = null;
}

function spawn() {
  if (state.index >= currentWord().length) return;
  const letter = currentWord()[state.index];
  const el = document.createElement("span");
  el.className = "note";
  el.textContent = letter;
  $("lane").append(el);
  state.note = { letter, born: performance.now(), speed: SPEED[state.difficulty], el };
  playTick();
}

function placeNote(now) {
  if (!state.note) return 0;
  const progress = (now - state.note.born) / state.note.speed;
  const lane = $("lane").getBoundingClientRect();
  const line = $("hitline").getBoundingClientRect();
  const target = line.left + line.width / 2 - lane.left;
  const start = lane.width - 28;
  const amount = Math.min(Math.max(progress, 0), 1.22);
  const x = start + (target - start) * amount;
  state.note.el.style.transform = `translate(${Math.round(x)}px, -50%) translate(-50%, 0)`;
  state.note.el.classList.toggle("is-near", progress >= 0.82 && progress <= 1.18);
  return progress;
}

function finishWord() {
  clearNote();
  $("ship").hidden = false;
  playShip();
  setMood("happy");
  state.shipTimer = setTimeout(() => {
    $("ship").hidden = true;
    state.wordIndex += 1;
    state.index = 0;
    $("label").innerHTML = "";
    if (state.wordIndex >= state.words.length) {
      endRound();
      return;
    }
    renderHud();
    spawn();
  }, 900);
}

function resolve(kind) {
  const note = state.note;
  if (!note) return;
  state.counts[kind] += 1;
  if (kind === "perfect" || kind === "good") {
    state.score += POINTS[kind];
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    stamp();
    playPress(true);
    setMood("happy");
    setJudge(kind === "perfect" ? "PERFECT" : "GOOD");
    state.index += 1;
    addGlyph(note.letter, false);
  } else {
    state.combo = 0;
    playPress(false);
    setMood("angry");
    setJudge("MISS");
    addGlyph("·", true);
    state.index += 1;
  }
  note.el.remove();
  state.note = null;
  renderHud();
  if (state.index >= currentWord().length) finishWord();
  else spawn();
}

function frame(now) {
  if (!state.running || state.paused) return;
  if (!state.note && !$("ship").hidden) {
    state.raf = requestAnimationFrame(frame);
    return;
  }
  if (!state.note) spawn();
  const progress = placeNote(now);
  if (state.note && progress > 1.18) resolve("miss");
  state.raf = requestAnimationFrame(frame);
}

function loop() {
  cancelAnimationFrame(state.raf);
  state.raf = requestAnimationFrame(frame);
}

function wordsFor() {
  if (state.mode === "check") return [ROWS[state.row]];
  return MODES[state.mode].words.slice();
}

function startRound() {
  unlock();
  clearTimeout(state.shipTimer);
  state.words = wordsFor();
  state.wordIndex = 0;
  state.index = 0;
  state.score = 0;
  state.combo = 0;
  state.maxCombo = 0;
  state.counts = { perfect: 0, good: 0, miss: 0 };
  state.running = true;
  state.paused = false;
  $("paused").hidden = true;
  $("pause-btn").textContent = "일시정지";
  $("pause-btn").setAttribute("aria-pressed", "false");
  $("ship").hidden = true;
  $("judge").textContent = "";
  clearNote();
  setMood("idle");
  $("label").innerHTML = "";
  renderHud();
  show("screen-play");
  spawn();
  loop();
}

function stopRound() {
  state.running = false;
  state.paused = false;
  cancelAnimationFrame(state.raf);
  clearTimeout(state.shipTimer);
  clearNote();
}

function endRound() {
  stopRound();
  const total = state.counts.perfect + state.counts.good + state.counts.miss;
  const accuracy = total ? Math.round(((state.counts.perfect + state.counts.good) / total) * 100) : 0;
  $("results-title").textContent = MODES[state.mode].name;
  $("results-score").textContent = pad(state.score);
  $("results-accuracy").textContent = `${accuracy}%`;
  $("results-combo").textContent = String(state.maxCombo);
  $("results-perfect").textContent = String(state.counts.perfect);
  $("results-good").textContent = String(state.counts.good);
  $("results-miss").textContent = String(state.counts.miss);
  show("screen-results");
}

function preview() {
  const mode = MODES[state.mode];
  $("order-preview").textContent = state.mode === "check"
    ? `${ROWS[state.row]} 를 찍어요.`
    : mode.blurb;
  $("row-setup").hidden = state.mode !== "check";
}

function onKey(code) {
  if (!state.running || state.paused || !state.note) return;
  const key = code === "Semicolon" ? ";" : /^Key[A-Z]$/.test(code) ? code.slice(3) : "";
  if (!key) return;
  const progress = (performance.now() - state.note.born) / state.note.speed;
  if (progress < 0.72) return;
  if (key !== state.note.letter) {
    state.combo = 0;
    renderHud();
    setMood("angry");
    setJudge("WRONG");
    playPress(false);
    return;
  }
  const delta = Math.abs(progress - 1);
  if (delta <= 0.08) resolve("perfect");
  else if (delta <= 0.18) resolve("good");
}

function selectMode(mode) {
  state.mode = mode;
  document.querySelectorAll(".mode").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.mode === mode);
  });
  preview();
}

$("start-btn").addEventListener("click", () => {
  unlock();
  preview();
  show("screen-select");
});

$("select-back").addEventListener("click", () => show("screen-title"));
$("play-btn").addEventListener("click", startRound);
$("retry-btn").addEventListener("click", startRound);
$("results-back").addEventListener("click", () => {
  preview();
  show("screen-select");
});

document.querySelectorAll(".mode").forEach((button) => {
  button.addEventListener("click", () => selectMode(button.dataset.mode));
});

$("difficulty").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  state.difficulty = button.dataset.difficulty;
  $("difficulty").querySelectorAll("button").forEach((item) => {
    item.classList.toggle("is-on", item === button);
  });
});

$("rows").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  state.row = button.dataset.row;
  $("rows").querySelectorAll("button").forEach((item) => {
    item.classList.toggle("is-on", item === button);
  });
  preview();
});

$("pause-btn").addEventListener("click", () => {
  if (!state.running) return;
  state.paused = !state.paused;
  $("paused").hidden = !state.paused;
  $("pause-btn").textContent = state.paused ? "계속" : "일시정지";
  $("pause-btn").setAttribute("aria-pressed", state.paused ? "true" : "false");
  if (state.paused) {
    state.pausedAt = performance.now();
    cancelAnimationFrame(state.raf);
  } else {
    if (state.note) state.note.born += performance.now() - state.pausedAt;
    loop();
  }
});

$("quit-btn").addEventListener("click", () => {
  stopRound();
  show("screen-select");
  preview();
});

$("mute-btn").addEventListener("click", () => {
  unlock();
  state.muted = !state.muted;
  $("mute-btn").textContent = state.muted ? "소리 꺼짐" : "소리 켜짐";
  $("mute-btn").setAttribute("aria-pressed", state.muted ? "true" : "false");
});

$("music-volume").addEventListener("input", (event) => {
  unlock();
  state.music = Number(event.target.value) / 100;
});

$("press-volume").addEventListener("input", (event) => {
  unlock();
  state.press = Number(event.target.value) / 100;
});

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.code === "Escape" && state.running) {
    $("pause-btn").click();
    return;
  }
  if (/^Key[A-Z]$/.test(event.code) || event.code === "Semicolon") {
    event.preventDefault();
    onKey(event.code);
  }
});

preview();
