const LANG_KEY = "beat-press-lang";
const copy = {
  ko: {
    langGroup: "언어",
    heroKo: "박자에 맞춰, 키를 누르세요.",
    heroLead1: "글자가 기준선에 닿으면 해당 영문 키를 누르세요.",
    heroLead2: "박자에 맞춰 콤보를 이어가세요.",
    start: "시작하기 →",
    step1: "① 글자 확인",
    step2: "② 박자에 맞춰 입력",
    step3: "③ 점수 확인",
    demoLabel: "글자 카드가 레일을 지나 프레스에 눌리는 장면",
    records: "최근 기록",
    setupTitle: "플레이 설정",
    backHome: "← 처음으로",
    modeTitle: "01 · 플레이 모드",
    modeWord: "단어 반복",
    modeWordDesc: "같은 단어로 12라운드",
    modeRandom: "랜덤 단어",
    modeRandomDesc: "4글자 단어로 12라운드",
    modeLetters: "키보드 연습",
    modeLettersDesc: "선택한 범위에서 4글자씩 12라운드",
    wordLabel: "연습 단어 · 영문 2–16자",
    rowLabel: "연습 범위",
    rowHome: "홈 로우 · A S D F G H J K L",
    rowTop: "윗행 · Q W E R T Y U I O P",
    rowBottom: "아랫행 · Z X C V B N M",
    rowAll: "전체 알파벳",
    soundTitle: "02 · 난이도 및 사운드",
    levelEasy: "낮음",
    levelNormal: "보통",
    levelHard: "높음",
    descEasy: "기본 입력 간격은 1박이며, 단어마다 짧은 연타 구간이 한 번 포함됩니다.",
    descNormal: "두 글자씩 이어지는 짧은 연타가 반복됩니다.",
    descHard: "세 글자 연타가 반복되며, 판정 구간이 더 좁습니다.",
    volume: "배경음악 볼륨",
    sfx: "입력·라운드 효과음",
    previewMusic: "배경음악 미리 듣기",
    previewStop: "미리 듣기 정지",
    previewFail: "음악 재생에 실패했습니다. 다시 눌러 주세요.",
    bpmNote: "오리지널 일렉트로 펑크 · 목표 100 BPM\n난이도가 높을수록 짧은 연타 구간이 늘어납니다. 단어 사이에는 별도의 휴식 구간이 없습니다.\n음원의 실제 템포는 표시된 목표 BPM과 다소 차이가 있을 수 있습니다.",
    catalogLabel: "무료 음원 검색",
    catalogMood: "Upbeat 분류의 경쾌한 곡만 무작위로 보여 줍니다.",
    catalogPlaceholder: "제목, 아티스트",
    search: "검색",
    shuffle: "다른 곡",
    loadingTracks: "곡을 불러오는 중",
    licenseBefore: "검색 음원은 ",
    licenseAfter: " 라이선스를 따릅니다. 적용한 곡이 플레이 배경음악이 됩니다.",
    setupHint: "화면 키보드 또는 실제 키보드의 영문 키로 입력할 수 있습니다.\n4박 카운트 후 시작합니다. 이후 글자가 연속으로 이어집니다.",
    playStart: "플레이 시작 →",
    wordError: "연습 단어는 영문 알파벳 2–16자로 입력해 주세요.",
    quit: "플레이 종료",
    pressLabel: "리듬 입력 기계",
    wait: "대기",
    robotLabel: "안내 로봇",
    feedbackIdle: "입력 대기",
    roundInput: "현재 라운드 입력",
    letters: "글자",
    shipping: "완료 {clear} · 미완료 {miss}",
    resultLead: "이번 플레이의 점수와 콤보입니다.",
    again: "다시 시작",
    toSetup: "플레이 설정으로",
    keyboard: "키보드",
    playHint: "글자가 기준선에 닿을 때 해당 영문 키를 누르세요. 화면 키보드로도 입력할 수 있습니다. · Esc: 종료",
    score: "점수",
    combo: "콤보",
    accuracy: "입력 성공률",
    bestCombo: "최대 콤보",
    readyCount: "{n}",
    hitPrompt: "start",
    clear: "완료",
    missed: "미완료",
    noMusic: "음악 없이 진행합니다. 설정에서 다시 재생할 수 있습니다.",
    resultDone: "플레이 완료",
    resultStop: "플레이를 중단했습니다.",
    resultDoneText: "12라운드를 마쳤습니다.",
    resultStopText: "중간 종료입니다. 입력한 글자 기준의 기록입니다.",
    wrong: "오입력",
    email: "이메일",
    password: "비밀번호",
    login: "로그인",
    signup: "회원가입",
    logout: "로그아웃",
    checking: "확인 중",
    loggedOut: "로그아웃했습니다.",
    saving: "기록 저장 중",
    saveLogin: "로그인하면 이 기록이 저장됩니다.",
    saved: "기록을 저장했습니다.",
    recordsLoading: "기록을 불러오는 중",
    recordsEmpty: "아직 저장된 기록이 없습니다.",
    recordDone: "완료",
    recordStop: "중단",
    recordDetail: "성공률 {accuracy}% · 콤보 {combo}",
    searchEmpty: "검색어를 입력해 주세요.",
    searching: "검색 중",
    noResults: "검색 결과가 없습니다.",
    trackCount: "{n}곡",
    untitled: "제목 없음",
    play: "재생",
    stop: "정지",
    noAudio: "재생 없음",
    playFailed: "이 곡을 재생하지 못했습니다.",
    analyze: "적용",
    analyzing: "박자를 읽고 적용하는 중",
    analyzeFailed: "이 곡을 적용하지 못했습니다.",
    applied: "적용됨",
    tempoRead: "적용됨 · 추정 {bpm} BPM · 첫 박 {time}초",
    tempoHalf: "절반",
    tempoDouble: "두 배",
    tempoClear: "기본 음원",
    email_format: "이메일 형식을 확인해 주세요.",
    password_short: "비밀번호는 6자 이상으로 입력해 주세요.",
    password_long: "비밀번호가 너무 깁니다.",
    bad_login: "이메일 또는 비밀번호가 올바르지 않습니다.",
    confirm_email: "이메일 인증을 먼저 완료해 주세요. 받은 메일의 링크를 눌러 주세요.",
    already_registered: "이미 가입된 이메일입니다. 로그인해 주세요.",
    rate_limit: "요청이 많습니다. 잠시 후 다시 시도해 주세요.",
    auth_failed: "인증에 실패했습니다. 입력 내용을 확인해 주세요.",
    auth_config: "인증 설정을 확인해 주세요.",
    auth_down: "인증 서버에 연결하지 못했습니다.",
    verify_email: "가입 메일을 보냈습니다. 메일의 인증 링크를 누른 뒤 로그인해 주세요.",
    login_required: "로그인이 필요합니다.",
    practice_word: "연습 단어를 확인해 주세요.",
    letter_row: "연습 범위를 확인해 주세요.",
    record_invalid: "기록 값을 확인해 주세요.",
    save_failed: "기록을 저장하지 못했습니다.",
    load_failed: "기록을 불러오지 못했습니다.",
    search_query: "검색어를 확인해 주세요.",
    music_down: "음악을 가져오지 못했습니다. 잠시 후 다시 검색해 주세요."
  },
  en: {
    langGroup: "Language",
    heroKo: "박자에 맞춰, 키를 누르세요.",
    heroLead1: "Hit the matching key when a letter reaches the line.",
    heroLead2: "Keep the combo on the beat.",
    start: "Start →",
    step1: "① Check the letter",
    step2: "② Hit on the beat",
    step3: "③ See your score",
    demoLabel: "Letter cards travel the rail and meet the press",
    records: "Recent rounds",
    setupTitle: "Setup",
    backHome: "← Home",
    modeTitle: "01 · Mode",
    modeWord: "Repeat word",
    modeWordDesc: "Same word, 12 rounds",
    modeRandom: "Random words",
    modeRandomDesc: "4-letter words, 12 rounds",
    modeLetters: "Key practice",
    modeLettersDesc: "4 letters from the row, 12 rounds",
    wordLabel: "Practice word · 2–16 letters",
    rowLabel: "Key row",
    rowHome: "Home row · A S D F G H J K L",
    rowTop: "Top row · Q W E R T Y U I O P",
    rowBottom: "Bottom row · Z X C V B N M",
    rowAll: "All letters",
    soundTitle: "02 · Level and sound",
    levelEasy: "Easy",
    levelNormal: "Normal",
    levelHard: "Hard",
    descEasy: "One beat per key, with one short burst in each word.",
    descNormal: "Short two-key bursts repeat.",
    descHard: "Three-key bursts repeat, with a tighter window.",
    volume: "Music volume",
    sfx: "Hit and round sounds",
    previewMusic: "Preview music",
    previewStop: "Stop preview",
    previewFail: "Could not play music. Try again.",
    bpmNote: "Original electro punk · 100 BPM target\nHigher levels add more short bursts. Words run straight through.\nThe track tempo may differ slightly from 100 BPM.",
    catalogLabel: "Find music",
    catalogMood: "Random picks come from the Upbeat category.",
    catalogPlaceholder: "Title, artist",
    search: "Search",
    shuffle: "More tracks",
    loadingTracks: "Loading tracks",
    licenseBefore: "Tracks use the ",
    licenseAfter: " license. The track you apply becomes the round's music.",
    setupHint: "Use the on-screen keys or your keyboard.\nA 4-beat count leads in, then the letters run on.",
    playStart: "Play →",
    wordError: "Use 2–16 English letters.",
    quit: "Quit",
    pressLabel: "Beat machine",
    wait: "Ready",
    robotLabel: "Guide robot",
    feedbackIdle: "Wait",
    roundInput: "This round",
    letters: "keys",
    shipping: "Clear {clear} · Missed {miss}",
    resultLead: "Score and combo for this round.",
    again: "Play again",
    toSetup: "Back to setup",
    keyboard: "Keyboard",
    playHint: "Hit the matching key when a letter reaches the line. You can use the on-screen keys. · Esc: quit",
    score: "Score",
    combo: "Combo",
    accuracy: "Accuracy",
    bestCombo: "Best combo",
    readyCount: "{n}",
    hitPrompt: "start",
    clear: "Clear",
    missed: "Missed",
    noMusic: "No music. You can start it from setup.",
    resultDone: "Play complete",
    resultStop: "Round stopped",
    resultDoneText: "12 rounds finished.",
    resultStopText: "Stopped early. The score uses the keys you played.",
    wrong: "Wrong",
    email: "Email",
    password: "Password",
    login: "Log in",
    signup: "Sign up",
    logout: "Log out",
    checking: "Checking",
    loggedOut: "Logged out.",
    saving: "Saving",
    saveLogin: "Log in to save this round.",
    saved: "Round saved.",
    recordsLoading: "Loading records",
    recordsEmpty: "No saved rounds yet.",
    recordDone: "Done",
    recordStop: "Stopped",
    recordDetail: "Accuracy {accuracy}% · Combo {combo}",
    searchEmpty: "Enter a search.",
    searching: "Searching",
    noResults: "No tracks found.",
    trackCount: "{n} tracks",
    untitled: "Untitled",
    play: "Play",
    stop: "Stop",
    noAudio: "No audio",
    playFailed: "Could not play this track.",
    analyze: "Use",
    analyzing: "Reading the tempo and applying it",
    analyzeFailed: "Could not apply this track.",
    applied: "Applied",
    tempoRead: "Applied · estimate {bpm} BPM · first beat {time}s",
    tempoHalf: "Half",
    tempoDouble: "Double",
    tempoClear: "Original track",
    email_format: "Check the email format.",
    password_short: "Use at least 6 characters.",
    password_long: "Password is too long.",
    bad_login: "Email or password is incorrect.",
    confirm_email: "Confirm your email first.",
    already_registered: "That email is already registered. Log in.",
    rate_limit: "Too many attempts. Try again soon.",
    auth_failed: "Check the email and password.",
    auth_config: "Sign-in is not ready.",
    auth_down: "Could not reach the sign-in server.",
    verify_email: "Check your email, then log in.",
    login_required: "Log in to continue.",
    practice_word: "Check the practice word.",
    letter_row: "Check the key row.",
    record_invalid: "Could not save this round.",
    save_failed: "Could not save this round.",
    load_failed: "Could not load records.",
    search_query: "Check the search.",
    music_down: "Could not load music. Try again."
  }
};

let lang = "ko";
const langRefreshers = [];

function t(key, vars) {
  const table = copy[lang] || copy.ko;
  let text = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : copy.ko[key];
  if (typeof text !== "string") return key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}

function onLang(fn) {
  langRefreshers.push(fn);
}

function readLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === "en" || saved === "ko" ? saved : "ko";
  } catch {
    return "ko";
  }
}

function fillText(el, key) {
  const value = t(key);
  if (!value.includes("\n")) {
    el.textContent = value;
    return;
  }
  el.replaceChildren();
  value.split("\n").forEach((line, index) => {
    if (index) el.append(document.createElement("br"));
    el.append(document.createTextNode(line));
  });
}

function apiText(body, fallbackKey) {
  if (body && typeof body.code === "string" && Object.prototype.hasOwnProperty.call(copy.ko, body.code)) return t(body.code);
  if (body && typeof body.error === "string" && body.error) return body.error;
  return t(fallbackKey);
}

function applyLanguage() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => fillText(el, el.dataset.i18n));
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  const heroKo = document.querySelector(".hero-ko");
  if (heroKo) heroKo.hidden = lang !== "ko";
  document.querySelectorAll(".lang [data-lang]").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.lang === lang ? "true" : "false");
  });
  for (const fn of langRefreshers) fn();
}

function setLang(next) {
  lang = next === "en" ? "en" : "ko";
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {}
  applyLanguage();
}

lang = readLang();
try {
  if (localStorage.getItem(LANG_KEY) !== lang) localStorage.setItem(LANG_KEY, lang);
} catch {}
document.addEventListener("DOMContentLoaded", () => {
  const group = document.querySelector(".lang");
  if (group) {
    group.addEventListener("click", (event) => {
      const button = event.target.closest("[data-lang]");
      if (button) setLang(button.dataset.lang);
    });
    group.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const buttons = [...group.querySelectorAll("[data-lang]")];
      const index = buttons.indexOf(document.activeElement);
      if (index < 0) return;
      event.preventDefault();
      const next = event.key === "ArrowRight" ? (index + 1) % buttons.length : (index - 1 + buttons.length) % buttons.length;
      buttons[next].focus();
      setLang(buttons[next].dataset.lang);
    });
  }
  applyLanguage();
});
