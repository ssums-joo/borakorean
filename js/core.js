const STORAGE_KEY = 'borakorean_state_v4';
const SHEET_CACHE_KEY = 'borakorean_sheet_cache_v1';
const SRS_INTERVALS = [0, 1, 3, 7];
const MAX_FREEZE = 3;

let audioCtx = null;
let activeAudioEl = null;
let bestKoVoice = null;
const audioCache = new Map();
let shareUsePhotoBg = true;
let activeShareTheme = 'palace';
let activeSharePhotoIdx = 0;
let activeSharePhotoObj = null;
let discoverPhotoTheme = 'palace';
let activeRecognition = null;
let activeListeningIdx = -1;
let isRpTransitioning = false;
let quizAnswered = false;
let lastWordSwipeTime = 0;
let lastGallerySwipeTime = 0;
let sheetConfig = { enabled: false, lessonsCsvUrl: '', wordsCsvUrl: '' };
let lastSheetSyncInfo = '';

// 지원 언어 및 메타데이터 (4개 국어 지연 로딩)
const SUPPORTED_LANGS = ['en', 'es', 'vi', 'id'];
const LANG_META = {
  en: { code: 'EN', flag: '🇺🇸', name: 'English' },
  es: { code: 'ES', flag: '🇪🇸', name: 'Español' },
  vi: { code: 'VI', flag: '🇻🇳', name: 'Tiếng Việt' },
  id: { code: 'ID', flag: '🇮🇩', name: 'Bahasa Indonesia' }
};

// 외부 JSON에서 로드되는 데이터 저장소
const i18n = { en: {}, es: {}, vi: {}, id: {} };
const lessonsData = {};
const loadedLessonPacks = { en: true, es: true };
let DEFAULT_CULTURE_CARDS = {};
let CORE_WORDS = [];
let PHOTO_HOTSPOTS = [];
let CURATED_KOREA_PHOTOS = {};
let TRACK_LANDMARKS = {};
let tourApiPhotos = {};

const PHOTO_THEMES = {
  palace: { label: { en: '🏯 Palaces', es: '🏯 Palacios', vi: '🏯 Cung điện', id: '🏯 Istana' } },
  heritage: { label: { en: '🏘️ Heritage', es: '🏘️ Patrimonio', vi: '🏘️ Di sản', id: '🏘️ Warisan' } },
  cafe: { label: { en: '☕ Cafes', es: '☕ Cafés', vi: '☕ Cà phê', id: '☕ Kafe' } },
  food: { label: { en: '🍜 Food', es: '🍜 Comida', vi: '🍜 Ẩm thực', id: '🍜 Kuliner' } },
  street: { label: { en: '🌃 Streets', es: '🌃 Calles', vi: '🌃 Đường phố', id: '🌃 Jalanan' } },
  region: { label: { en: '🌊 Regions', es: '🌊 Regiones', vi: '🌊 Địa phương', id: '🌊 Daerah' } },
  conv: { label: { en: '🏪 Daily & Mart', es: '🏪 Tiendas', vi: '🏪 Cửa hàng', id: '🏪 Minimarket' } }
};

const TRACK_THEME_MAP = {
  cafe: 'cafe', streetfood: 'food', travel: 'street', shopping: 'street',
  friends: 'region', basic: 'palace', airport: 'conv', unit2_meal: 'food',
  unit3_seongsu: 'cafe', drama: 'street', kpop: 'conv', culture: 'palace', culture2: 'heritage'
};

const GOAL_PRESETS = {
  travel: { cat: 'cafe', lessonId: 'cafe-1', badge: { en: '✈️ Travel', es: '✈️ Viaje', vi: '✈️ Du lịch', id: '✈️ Wisata' } },
  kpop: { cat: 'kpop', lessonId: 'kp-1', badge: { en: '🎤 K-Pop', es: '🎤 K-Pop', vi: '🎤 K-Pop', id: '🎤 K-Pop' } },
  kdrama: { cat: 'drama', lessonId: 'dr-1', badge: { en: '🎬 K-Drama', es: '🎬 K-Drama', vi: '🎬 K-Drama', id: '🎬 K-Drama' } },
  basic: { cat: 'basic', lessonId: 'basic-1', badge: { en: '🌱 Basics', es: '🌱 Básicos', vi: '🌱 Cơ bản', id: '🌱 Dasar' } }
};

/* ============================================================
 * 공통 유틸리티
 * ============================================================ */
function detectBrowserLang() {
  try {
    const navLang = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    if (navLang.startsWith('vi')) return 'vi';
    if (navLang.startsWith('id') || navLang.startsWith('in')) return 'id';
    if (navLang.startsWith('es')) return 'es';
  } catch (e) {}
  return 'en';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsStr(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysStr(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysBetween(a, b) {
  return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
}

function hashString(str) {
  let h = 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
  return Math.abs(h);
}

function getDict() {
  return i18n[state.lang] && Object.keys(i18n[state.lang]).length ? i18n[state.lang] : (i18n.en || {});
}

function getAllLessonsFlat() {
  const all = [];
  Object.entries(lessonsData).forEach(([cat, data]) => {
    (data.lessons || []).forEach(l => all.push({ ...l, category: cat }));
  });
  return all;
}

function findLessonById(id) {
  for (const [cat, data] of Object.entries(lessonsData)) {
    const found = (data.lessons || []).find(l => l.id === id);
    if (found) return { lesson: found, category: cat };
  }
  return null;
}

function findWordById(id) {
  return CORE_WORDS.find(w => w.word_id === id) || null;
}

/* ============================================================
 * 상태 관리 (localStorage)
 * ============================================================ */
function defaultState() {
  return {
    lang: detectBrowserLang(), showRoman: true, largeText: false, soundOn: true,
    onboardingDone: false, goal: null,
    category: 'cafe', levelFilter: 'all',
    xp: 0, dailyXp: 0, streak: 0, lastActiveDate: null, freezes: 1,
    weeklyLog: {}, potdClaimDate: null, lastLessonId: 'cafe-1',
    completedLessons: [], quizPassed: {}, mistakes: {}, wordbook: [],
    roleplayDone: {}, hotspotDone: {}, wordCardIdx: 0, wordTodayDate: getTodayStr(), wordTodaySeen: [],
    speakingXpDate: getTodayStr(), speakingXpIds: []
  };
}

function migrateLegacyState(rawObj) {
  if (!rawObj || typeof rawObj !== 'object') return defaultState();
  const merged = { ...defaultState(), ...rawObj };
  if (Array.isArray(rawObj.completed)) {
    merged.completedLessons = Array.from(new Set([...(Array.isArray(merged.completedLessons) ? merged.completedLessons : []), ...rawObj.completed]));
    delete merged.completed;
  }
  if (typeof rawObj.streakFreeze === 'number' && rawObj.freezes === undefined) {
    merged.freezes = Math.max(0, Math.min(MAX_FREEZE, rawObj.streakFreeze));
    delete merged.streakFreeze;
  }
  merged.xp = Math.max(0, Number(merged.xp) || 0);
  merged.dailyXp = Math.max(0, Number(merged.dailyXp) || 0);
  merged.streak = Math.max(0, Number(merged.streak) || 0);
  merged.freezes = Math.max(0, Math.min(MAX_FREEZE, Number(merged.freezes) || 0));
  merged.completedLessons = Array.isArray(merged.completedLessons) ? merged.completedLessons : [];
  merged.quizPassed = (rawObj.quizPassed && typeof rawObj.quizPassed === 'object' && !Array.isArray(rawObj.quizPassed)) ? rawObj.quizPassed : {};
  merged.mistakes = (rawObj.mistakes && typeof rawObj.mistakes === 'object' && !Array.isArray(rawObj.mistakes)) ? rawObj.mistakes : {};
  merged.weeklyLog = (rawObj.weeklyLog && typeof rawObj.weeklyLog === 'object' && !Array.isArray(rawObj.weeklyLog)) ? rawObj.weeklyLog : {};
  merged.roleplayDone = (rawObj.roleplayDone && typeof rawObj.roleplayDone === 'object' && !Array.isArray(rawObj.roleplayDone)) ? rawObj.roleplayDone : {};
  merged.hotspotDone = (rawObj.hotspotDone && typeof rawObj.hotspotDone === 'object' && !Array.isArray(rawObj.hotspotDone)) ? rawObj.hotspotDone : {};
  merged.wordbook = Array.isArray(rawObj.wordbook) ? rawObj.wordbook : [];
  merged.wordTodaySeen = Array.isArray(rawObj.wordTodaySeen) ? rawObj.wordTodaySeen : [];
  merged.speakingXpIds = Array.isArray(rawObj.speakingXpIds) ? rawObj.speakingXpIds : [];
  merged.speakingXpDate = typeof rawObj.speakingXpDate === 'string' ? rawObj.speakingXpDate : getTodayStr();
  merged.lang = SUPPORTED_LANGS.includes(rawObj.lang) ? rawObj.lang : detectBrowserLang();
  merged.category = typeof rawObj.category === 'string' ? rawObj.category : 'cafe';
  return merged;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const migrated = migrateLegacyState(JSON.parse(raw));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch (e) {
    return defaultState();
  }
}

let state = loadState();
let wordbookFilter = 'all', wordCatFilter = 'All', wordCardFlipped = false;
let activeQuizLesson = null, activeQuizMode = 'meaning', activeQuizSpeechStyle = 'polite';
let buildTokenPool = [], selectedBuildIndices = [], listenReplayCount = 0, listenHintRevealed = false;
let pendingImportData = null, studioMode = 'speak', studioListenRate = 1;
let isPlayingAll = false, playAllTimer = null, buildByChar = false, traceModeOn = true;
let activeLookupWord = null, currentTab = 'learn', currentLearnSubTab = 'lessons';
let activeCultureCards = [], activeCultureIdx = 0;
const revealedSrsIds = new Set();

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}

/* ============================================================
 * SFX, 토스트, 폭죽, 스트릭 & XP
 * ============================================================ */
function playSfx(type) {
  if (state && state.soundOn === false) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    if (type === 'ok') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(523.25, now); osc.frequency.setValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.08, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now); osc.stop(now + 0.25);
    } else if (type === 'err') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(220, now); osc.frequency.setValueAtTime(180, now + 0.1);
      gain.gain.setValueAtTime(0.07, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now); osc.stop(now + 0.24);
    } else if (type === 'nav') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(420, now); osc.frequency.exponentialRampToValueAtTime(580, now + 0.08);
      gain.gain.setValueAtTime(0.045, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now); osc.stop(now + 0.11);
    } else {
      osc.type = 'sine'; osc.frequency.setValueAtTime(560, now); osc.frequency.exponentialRampToValueAtTime(400, now + 0.045);
      gain.gain.setValueAtTime(0.035, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now); osc.stop(now + 0.06);
    }
  } catch (e) {}
}

function initGlobalSfx() {
  try {
    document.addEventListener('click', e => {
      const target = e.target.closest('button, [onclick]');
      if (!target || target.disabled) return;
      const onClickAttr = target.getAttribute('onclick') || '';
      if (/speak|playLessonById|playAudioOrTts|togglePlayAllTrack|startSpeechMatch|completeSpeakingSelfCheck|applyHangulPreset|claimPotdBonus|addBuildToken|answerQuizChoice|answerToneQuiz|checkBuildAnswer|pickRoleplayOption|gradeSrsItem|selectHotspotPin|answerHotspotQuiz/.test(onClickAttr)) return;
      if (target.classList.contains('nav-btn') || target.classList.contains('pc-cat-btn') || /openQuiz|openRoleplay|openLegalModal|goHome/.test(onClickAttr)) playSfx('nav');
      else playSfx('tap');
    });
    document.getElementById('mobile-cat-select')?.addEventListener('change', () => playSfx('nav'));
  } catch (e) {}
}

/* ============================================================
 * 접근성(A11y): ESC 키로 최상단 모달 닫기 + Tab 포커스 트랩
 * ============================================================ */
const MODAL_STACK_CONFIG = [
  { id: 'lang-modal', close: () => closeLanguageModal() },
  { id: 'word-lookup-modal', close: () => typeof closeWordLookup === 'function' && closeWordLookup() },
  { id: 'culture-story-modal', close: () => typeof closeCultureStory === 'function' && closeCultureStory() },
  { id: 'legal-modal', close: () => typeof closeLegalModal === 'function' && closeLegalModal() },
  { id: 'reset-modal', close: () => typeof closeResetConfirm === 'function' && closeResetConfirm() },
  { id: 'confirm-modal', close: () => typeof cancelImportBackup === 'function' && cancelImportBackup() },
  { id: 'share-modal', close: () => typeof closeShareCard === 'function' && closeShareCard() },
  { id: 'hotspot-modal', close: () => typeof closeHotspotModal === 'function' && closeHotspotModal() },
  { id: 'roleplay-modal', close: () => typeof closeRoleplay === 'function' && closeRoleplay() },
  { id: 'quiz-modal', close: () => typeof closeQuiz === 'function' && closeQuiz() },
  { id: 'onboarding-modal', close: () => skipOnboarding() }
];

function getTopOpenModal() {
  for (const item of MODAL_STACK_CONFIG) {
    const el = document.getElementById(item.id);
    if (el && !el.classList.contains('hidden')) return { el, close: item.close };
  }
  return null;
}

function initModalAccessibility() {
  MODAL_STACK_CONFIG.forEach(({ id }) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'dialog');
    if (!el.hasAttribute('aria-modal')) el.setAttribute('aria-modal', 'true');
  });

  document.addEventListener('keydown', e => {
    const top = getTopOpenModal();
    if (!top) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      top.close();
      return;
    }

    if (e.key === 'Tab') {
      const focusables = Array.from(
        top.el.querySelectorAll('button:not([disabled]):not(.hidden), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter(node => node.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !top.el.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last || !top.el.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  });
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2400);
}

function triggerConfetti() {
  const colors = ['#7c3aed', '#a78bfa', '#f59e0b', '#10b981', '#ec4899'];
  for (let i = 0; i < 24; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 3100);
  }
}

function checkDateAndStreak(silent = false) {
  const today = getTodayStr();
  let changed = false;
  if (state.wordTodayDate !== today) { state.wordTodayDate = today; state.wordTodaySeen = []; changed = true; }
  if (state.speakingXpDate !== today) { state.speakingXpDate = today; state.speakingXpIds = []; changed = true; }
  if (state.lastActiveDate && state.lastActiveDate !== today) {
    const diff = daysBetween(state.lastActiveDate, today);
    if (diff === 2 && state.freezes > 0) {
      state.freezes -= 1; state.lastActiveDate = addDaysStr(-1); changed = true;
      if (!silent) showToast('❄️ Streak Freeze saved your streak!');
    } else if (diff >= 2 && state.streak > 0) { state.streak = 0; changed = true; }
    if (state.dailyXp !== 0) { state.dailyXp = 0; changed = true; }
  }
  if (changed) { saveState(); renderStats(); renderWeeklyStamps(); renderPotd(); }
}

function awardXp(amount) {
  checkDateAndStreak(true);
  const today = getTodayStr();
  if (state.lastActiveDate !== today) {
    const diff = state.lastActiveDate ? daysBetween(state.lastActiveDate, today) : 999;
    state.streak = (diff === 1) ? (state.streak + 1) : 1;
    state.dailyXp = 0; state.lastActiveDate = today;
  }
  const prevDaily = state.dailyXp;
  state.xp += amount; state.dailyXp += amount;
  state.weeklyLog[today] = (state.weeklyLog[today] || 0) + amount;
  if (prevDaily < 50 && state.dailyXp >= 50) {
    if (state.freezes < MAX_FREEZE) state.freezes += 1;
    triggerConfetti(); showToast('🎉 Daily Goal Complete! +1 ❄️ Freeze');
  }
  saveState(); renderStats(); renderWeeklyStamps(); renderBadges();
}

/* ============================================================
 * 오디오 엔진 (audio_url 우선 + 최적 한국어 TTS 폴백)
 * ============================================================ */
function initBestKoreanVoice() {
  if (!('speechSynthesis' in window)) return;
  const pick = () => {
    const voices = window.speechSynthesis.getVoices() || [];
    const koVoices = voices.filter(v => (v.lang || '').toLowerCase().startsWith('ko'));
    if (!koVoices.length) return;
    const preferred = ['Google 한국의', 'SunHi', 'Yuna', 'Sora', 'InJoon', 'Heami'];
    bestKoVoice = koVoices.find(v => preferred.some(p => (v.name || '').includes(p))) || koVoices[0];
    updateAudioEngineStatus();
  };
  pick();
  window.speechSynthesis.onvoiceschanged = pick;
}

function updateAudioEngineStatus() {
  const vEl = document.getElementById('audio-voice-name');
  const hdEl = document.getElementById('audio-hd-count');
  if (vEl) vEl.textContent = bestKoVoice ? `🎙️ Voice: ${bestKoVoice.name}` : '🎙️ Voice: Auto (ko-KR)';
  if (hdEl) {
    const all = getAllLessonsFlat();
    const hdCount = all.filter(l => l.audio_url).length + CORE_WORDS.filter(w => w.audio_url).length;
    const vidCount = all.filter(l => l.video_id).length;
    const cardCount = all.filter(l => Array.isArray(l.culture_cards) && l.culture_cards.length > 0).length;
    hdEl.textContent = `HD: ${hdCount} · 🎬 ${vidCount} · 🃏 ${cardCount}`;
  }
  ensureSheetSyncButton();
}

function stopAudioPlayback() {
  if (activeAudioEl) {
    try { activeAudioEl.onended = null; activeAudioEl.onerror = null; activeAudioEl.pause(); activeAudioEl.currentTime = 0; } catch (e) {}
    activeAudioEl = null;
  }
  if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
}

function speakText(text, rate = 1, onEndCb = null) {
  if (!('speechSynthesis' in window)) { showToast('Speech synthesis not supported.'); if (onEndCb) onEndCb(); return; }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR'; u.rate = rate;
    if (bestKoVoice) u.voice = bestKoVoice;
    if (onEndCb) { u.onend = () => onEndCb(); u.onerror = () => onEndCb(); }
    window.speechSynthesis.speak(u);
  } catch (e) { if (onEndCb) onEndCb(); }
}

function playAudioOrTts(audioUrl, fallbackText, rate = 1, onEndCb = null) {
  stopAudioPlayback();
  const url = String(audioUrl || '').trim();
  if (!url) { speakText(fallbackText, rate, onEndCb); return; }
  try {
    let audio = audioCache.get(url);
    if (!audio) { audio = new Audio(url); audio.preload = 'auto'; audioCache.set(url, audio); }
    audio.currentTime = 0;
    audio.playbackRate = Math.max(0.5, Math.min(2, Number(rate) || 1));
    activeAudioEl = audio;
    audio.onended = () => { activeAudioEl = null; if (onEndCb) onEndCb(); };
    audio.onerror = () => { activeAudioEl = null; speakText(fallbackText, rate, onEndCb); };
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(() => { activeAudioEl = null; speakText(fallbackText, rate, onEndCb); });
  } catch (e) { speakText(fallbackText, rate, onEndCb); }
}

function playLessonAudio(lesson, rate = 1, onEndCb = null, useCasual = false) {
  if (!lesson) { if (onEndCb) onEndCb(); return; }
  const url = (useCasual && lesson.casual_audio_url) ? lesson.casual_audio_url : lesson.audio_url;
  const txt = (useCasual && lesson.casual) ? lesson.casual : lesson.korean;
  playAudioOrTts(url, txt, rate, onEndCb);
}

function playLessonById(id, rate = 1) {
  const found = findLessonById(id);
  if (found && found.lesson) playLessonAudio(found.lesson, rate);
}

/* ============================================================
 * 구글시트 실시간 CSV 파서 & 동기화 엔진
 * ============================================================ */
function parseCsvText(csvText) {
  const text = String(csvText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cell = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i += 1; }
        else inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      if (row.some(c => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some(c => c !== '')) rows.push(row);
  if (rows.length < 2) return [];

  const headers = rows[0].map(h => h.toLowerCase().replace(/\s+/g, '_'));
  return rows.slice(1).map(cols => {
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] !== undefined ? cols[idx] : '';
    });
    return obj;
  });
}

function pickCol(row, keys) {
  for (const k of keys) {
    if (row[k] !== undefined && String(row[k]).trim() !== '') {
      return String(row[k]).trim();
    }
  }
  return '';
}

function isSheetRowActive(row) {
  const raw = pickCol(row, ['active', 'enabled', '활성', '사용']).toLowerCase();
  if (!raw) return true;
  return !['false', '0', 'no', 'n', 'off', '비활성', '숨김'].includes(raw);
}

function mergeLessonsFromCsv(csvText) {
  const rows = parseCsvText(csvText);
  let count = 0;
  rows.forEach((r, idx) => {
    const korean = pickCol(r, ['korean', 'ko', '한국어', '문장']);
    if (!korean) return;
    const cat = pickCol(r, ['category', 'track', '카테고리', '트랙']) || 'cafe';
    const id = pickCol(r, ['id', 'lesson_id', '레슨id']) || `sheet_${cat}_${idx + 1}`;
    if (!isSheetRowActive(r)) {
      if (lessonsData[cat] && Array.isArray(lessonsData[cat].lessons)) {
        lessonsData[cat].lessons = lessonsData[cat].lessons.filter(l => l.id !== id);
      }
      return;
    }
    const level = Math.max(1, Math.min(3, Number(pickCol(r, ['level', 'lv', '레벨'])) || 1));
    const tone = pickCol(r, ['tone', '말투']) || '존댓말';
    const emotion = pickCol(r, ['emotion', '감정']);
    const icon = pickCol(r, ['icon', '아이콘']) || 'fa-star';
    const roman = pickCol(r, ['roman', 'romanization', '발음']);
    const en = pickCol(r, ['meaning_en', 'en', '영어', '뜻_영어']);
    const es = pickCol(r, ['meaning_es', 'es', '스페인어', '뜻_스페인어']);
    const vi = pickCol(r, ['meaning_vi', 'vi', '베트남어', '뜻_베트남어']);
    const idMean = pickCol(r, ['meaning_id', 'id_meaning', '인도네시아어', '뜻_인도네시아어']);
    const grammar = pickCol(r, ['grammar', 'grammar_en', '문법']);
    const grammarVi = pickCol(r, ['grammar_vi', '문법_베트남어']);
    const grammarId = pickCol(r, ['grammar_id', '문법_인도네시아어']);
    const noteEn = pickCol(r, ['culture_note_en', 'culture_note', '문화노트']);
    const noteEs = pickCol(r, ['culture_note_es', '문화노트_스페인어']);
    const noteVi = pickCol(r, ['culture_note_vi', '문화노트_베트남어']);
    const noteId = pickCol(r, ['culture_note_id', '문화노트_인도네시아어']);
    const casual = pickCol(r, ['casual', '반말']);
    const casualRoman = pickCol(r, ['casual_roman', '반말발음']);
    const audioUrl = pickCol(r, ['audio_url', '오디오']);
    const casualAudioUrl = pickCol(r, ['casual_audio_url']);
    const videoId = pickCol(r, ['video_id', '유튜브']);
    const startSec = Number(pickCol(r, ['start_sec'])) || 0;
    const endSec = Number(pickCol(r, ['end_sec'])) || 0;
    const imageUrl = pickCol(r, ['image_url', 'image', '이미지', '이미지url']);
    const cardsRaw = pickCol(r, ['culture_cards_json']);
    let parsedCards = null;
    if (cardsRaw) {
      try { const p = JSON.parse(cardsRaw); if (Array.isArray(p)) parsedCards = p; } catch (e) {}
    }

    if (!lessonsData[cat]) {
      lessonsData[cat] = {
        badge: { en: cat.toUpperCase(), es: cat.toUpperCase() },
        title: { en: cat, es: cat },
        goal: { en: 'Synced from Google Sheets', es: 'Sincronizado desde Google Sheets' },
        lessons: []
      };
    }

    const existing = lessonsData[cat].lessons.find(l => l.id === id);
    if (existing) {
      const koreanChanged = existing.korean !== korean;
      existing.level = level;
      existing.tone = tone;
      if (emotion) existing.emotion = emotion;
      if (icon) existing.icon = icon;
      existing.korean = korean;
      if (roman) existing.roman = roman;
      else if (koreanChanged) existing.roman = '';
      if (en) existing.meaning.en = en;
      if (es) existing.meaning.es = es;
      if (vi) existing.meaning.vi = vi;
      else if (koreanChanged) delete existing.meaning.vi;
      if (idMean) existing.meaning.id = idMean;
      else if (koreanChanged) delete existing.meaning.id;
      if (grammar) existing.grammar = grammar;
      else if (koreanChanged) existing.grammar = '';
      if (grammarVi) existing.grammar_vi = grammarVi;
      else if (koreanChanged) delete existing.grammar_vi;
      if (grammarId) existing.grammar_id = grammarId;
      else if (koreanChanged) delete existing.grammar_id;
      if (noteEn) existing.culture_note_en = noteEn;
      else if (koreanChanged) existing.culture_note_en = '';
      if (noteEs) existing.culture_note_es = noteEs;
      else if (koreanChanged) existing.culture_note_es = '';
      if (noteVi) existing.culture_note_vi = noteVi;
      else if (koreanChanged) delete existing.culture_note_vi;
      if (noteId) existing.culture_note_id = noteId;
      else if (koreanChanged) delete existing.culture_note_id;
      if (casual) existing.casual = casual;
      else if (koreanChanged) delete existing.casual;
      if (casualRoman) existing.casualRoman = casualRoman;
      else if (koreanChanged) delete existing.casualRoman;
      if (audioUrl) existing.audio_url = audioUrl;
      else if (koreanChanged) existing.audio_url = '';
      if (casualAudioUrl) existing.casual_audio_url = casualAudioUrl;
      else if (koreanChanged) existing.casual_audio_url = '';
      if (videoId) { existing.video_id = videoId; existing.start_sec = startSec; existing.end_sec = endSec; }
      else if (koreanChanged) { existing.video_id = ''; existing.start_sec = 0; existing.end_sec = 0; }
      if (imageUrl) existing.image_url = imageUrl;
      else if (koreanChanged) delete existing.image_url;
      if (parsedCards) existing.culture_cards = parsedCards;
      else if (koreanChanged) existing.culture_cards = [];
    } else {
      lessonsData[cat].lessons.push({
        id, level, tone, icon, korean, roman,
        ...(emotion ? { emotion } : {}),
        meaning: { en: en || korean, es: es || en || korean, ...(vi ? { vi } : {}), ...(idMean ? { id: idMean } : {}) },
        grammar,
        ...(grammarVi ? { grammar_vi: grammarVi } : {}),
        ...(grammarId ? { grammar_id: grammarId } : {}),
        culture_note_en: noteEn,
        culture_note_es: noteEs || noteEn,
        ...(noteVi ? { culture_note_vi: noteVi } : {}),
        ...(noteId ? { culture_note_id: noteId } : {}),
        audio_url: audioUrl,
        casual_audio_url: casualAudioUrl,
        video_id: videoId,
        start_sec: startSec,
        end_sec: endSec,
        ...(imageUrl ? { image_url: imageUrl } : {}),
        culture_cards: parsedCards || DEFAULT_CULTURE_CARDS[id] || [],
        ...(casual ? { casual, casualRoman } : {})
      });
    }
    count += 1;
  });
  return count;
}

function mergeWordsFromCsv(csvText) {
  const rows = parseCsvText(csvText);
  let count = 0;
  rows.forEach((r, idx) => {
    const ko = pickCol(r, ['korean', 'ko', '한국어', '단어']);
    if (!ko) return;
    const rawWordId = pickCol(r, ['word_id', 'id', '단어id']) || `sw_${idx + 1}`;
    const roman = pickCol(r, ['roman', 'romanization', '발음']);
    const en = pickCol(r, ['meaning_en', 'en', '영어', '뜻_영어']);
    const es = pickCol(r, ['meaning_es', 'es', '스페인어', '뜻_스페인어']);
    const vi = pickCol(r, ['meaning_vi', 'vi', '베트남어', '뜻_베트남어']);
    const idMean = pickCol(r, ['meaning_id', 'id_meaning', '인도네시아어', '뜻_인도네시아어']);
    const cat = pickCol(r, ['category', 'cat', '카테고리']) || 'Basics';
    const audioUrl = pickCol(r, ['audio_url', '오디오']);

    //Match safely by (word_id + korean) first, then (korean + meaning_en) to protect homonyms and avoid ID collisions
    let existing = CORE_WORDS.find(w => w.word_id === rawWordId && w.ko === ko);
    if (!existing) {
      const sameKo = CORE_WORDS.filter(w => w.ko === ko);
      if (sameKo.length === 1 && (!en || !sameKo[0].en || sameKo[0].en.toLowerCase() === en.toLowerCase())) {
        existing = sameKo[0];
      } else if (sameKo.length > 1 && en) {
        existing = sameKo.find(w => String(w.en || '').toLowerCase() === en.toLowerCase()) || null;
      }
    }

    if (!isSheetRowActive(r)) {
      if (existing) {
        CORE_WORDS = CORE_WORDS.filter(w => w !== existing);
      }
      return;
    }

    if (existing) {
      if (roman) existing.roman = roman;
      if (en) existing.en = en;
      if (es) existing.es = es;
      if (vi) existing.vi = vi;
      if (idMean) existing.id = idMean;
      if (cat) existing.cat = cat;
      if (audioUrl) existing.audio_url = audioUrl;
    } else {
      const safeWordId = CORE_WORDS.some(w => w.word_id === rawWordId) ? `${rawWordId}_${idx + 1}` : rawWordId;
      CORE_WORDS.push({
        word_id: safeWordId, ko, roman,
        en: en || ko, es: es || en || ko,
        vi: vi || '', id: idMean || '',
        cat, audio_url: audioUrl
      });
    }
    count += 1;
  });
  return count;
}

async function syncFromGoogleSheets(isManual = false) {
  const lessonsUrl = String(sheetConfig?.lessonsCsvUrl || '').trim();
  const wordsUrl = String(sheetConfig?.wordsCsvUrl || '').trim();
  if (!sheetConfig?.enabled || (!lessonsUrl && !wordsUrl)) {
    if (isManual) showToast('⚙️ data/sheet-config.json에 구글시트 CSV 주소를 먼저 입력해 주세요.');
    return { synced: false, lessons: 0, words: 0 };
  }

  let lCsv = '', wCsv = '';
  let fromCache = false;
  try {
    const [lRes, wRes] = await Promise.all([
      lessonsUrl ? fetch(lessonsUrl, { cache: 'no-store' }) : Promise.resolve(null),
      wordsUrl ? fetch(wordsUrl, { cache: 'no-store' }) : Promise.resolve(null)
    ]);
    if (lRes && lRes.ok) lCsv = await lRes.text();
    if (wRes && wRes.ok) wCsv = await wRes.text();
    if (lCsv || wCsv) {
      try {
        localStorage.setItem(SHEET_CACHE_KEY, JSON.stringify({ lessonsCsv: lCsv, wordsCsv: wCsv, savedAt: new Date().toISOString() }));
      } catch (e) {}
    }
  } catch (e) {
    try {
      const cached = JSON.parse(localStorage.getItem(SHEET_CACHE_KEY) || 'null');
      if (cached) {
        lCsv = cached.lessonsCsv || '';
        wCsv = cached.wordsCsv || '';
        fromCache = true;
      }
    } catch (err) {}
  }

  const lCount = lCsv ? mergeLessonsFromCsv(lCsv) : 0;
  const wCount = wCsv ? mergeWordsFromCsv(wCsv) : 0;
  if (lCount > 0 || wCount > 0) {
    lastSheetSyncInfo = `Sheet ${fromCache ? '(Offline Cache)' : 'Live'}: ${lCount}L · ${wCount}W`;
    if (isManual) {
      applyLanguage();
      showToast(`✅ 구글시트 동기화 완료! (레슨 ${lCount}개 · 단어 ${wCount}개)`);
    }
    return { synced: true, lessons: lCount, words: wCount };
  }
  if (isManual) showToast('⚠️ 시트 데이터를 불러오지 못했습니다. 웹에 게시(CSV) 주소를 확인해 주세요.');
  return { synced: false, lessons: 0, words: 0 };
}

function ensureSheetSyncButton() {
  const statusBox = document.getElementById('audio-engine-status');
  if (!statusBox || document.getElementById('sheet-sync-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'sheet-sync-bar';
  bar.className = 'flex items-center justify-between gap-2 pt-1';
  bar.innerHTML = `
    <span id="sheet-sync-status" class="text-[10px] font-bold text-slate-500 truncate">📊 Google Sheets: ${sheetConfig?.enabled ? 'Connected' : 'Ready'}</span>
    <button type="button" onclick="syncFromGoogleSheets(true)" class="px-2.5 py-1 rounded-lg bg-bora-600 hover:bg-bora-700 text-white text-[10px] font-extrabold shrink-0 transition-colors">
      <i class="fa-solid fa-rotate mr-1"></i>Sync Sheet
    </button>`;
  statusBox.insertAdjacentElement('afterend', bar);
}

/* ============================================================
 * 내비게이션, 온보딩, 다국어(4개 국어)
 * ============================================================ */
function goHome() {
  stopPlayAll(); stopSpeechMatch(); stopAudioPlayback();
  ['lang-modal', 'hotspot-modal', 'culture-story-modal', 'word-lookup-modal', 'legal-modal', 'reset-modal', 'confirm-modal', 'share-modal', 'roleplay-modal', 'quiz-modal'].forEach(id => {
    document.getElementById(id)?.classList.add('hidden');
  });
  const vFrame = document.getElementById('quiz-video-frame');
  if (vFrame) vFrame.src = '';
  activeQuizLesson = null;
  switchTab('learn');
  document.getElementById('main-scroll-area')?.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchTab(tabName) {
  if (tabName !== 'speak') { stopPlayAll(); stopSpeechMatch(); }
  currentTab = tabName;
  ['learn', 'hangul', 'wordbook', 'speak', 'profile'].forEach(t => {
    document.getElementById(`tab-${t}`)?.classList.toggle('hidden', t !== tabName);
  });
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('text-bora-600', active);
    btn.classList.toggle('text-slate-400', !active);
  });
  if (tabName === 'hangul') requestAnimationFrame(() => resizeCanvas());
  if (tabName === 'wordbook') { renderWordCatChips(); renderWordCard(); renderWordbook(); }
  if (tabName === 'speak') renderSpeakingList();
  if (tabName === 'profile') { renderBadges(); updateAudioEngineStatus(); }
}

function switchLearnSubTab(sub) {
  currentLearnSubTab = sub;
  const isLessons = sub === 'lessons';
  document.getElementById('learn-panel-lessons')?.classList.toggle('hidden', !isLessons);
  document.getElementById('learn-panel-practice')?.classList.toggle('hidden', isLessons);
  const btnL = document.getElementById('learn-sub-lessons');
  const btnP = document.getElementById('learn-sub-practice');
  if (btnL) btnL.className = isLessons ? 'flex-1 py-2 rounded-xl text-xs font-extrabold bg-bora-600 text-white transition-all' : 'flex-1 py-2 rounded-xl text-xs font-extrabold text-slate-500 transition-all';
  if (btnP) btnP.className = !isLessons ? 'relative flex-1 py-2 rounded-xl text-xs font-extrabold bg-bora-600 text-white transition-all' : 'relative flex-1 py-2 rounded-xl text-xs font-extrabold text-slate-500 transition-all';
  if (!isLessons) { renderPhotoHotspotList(); renderDiscoverKoreaGallery(); renderPotd(); renderTodayReview(); }
}

function updatePracticeNotifyDot() {
  const dot = document.getElementById('practice-notify-dot');
  if (!dot) return;
  const hasMistakes = Object.values(state.mistakes || {}).some(n => n > 0);
  const potdUnclaimed = state.potdClaimDate !== getTodayStr();
  dot.classList.toggle('hidden', !(hasMistakes || potdUnclaimed));
}

function toggleLearningFlowAccordion() {
  const body = document.getElementById('learning-flow-body');
  const chev = document.getElementById('learning-flow-chevron');
  if (!body) return;
  const isHidden = body.classList.toggle('hidden');
  if (chev) chev.style.transform = isHidden ? 'rotate(0deg)' : 'rotate(180deg)';
}

function openOnboardingModal() {
  const streetPool = getPhotosForTheme('street');
  const cheonggye = streetPool.find(p => /청계천|Cheonggyecheon/i.test(p.title || '')) || getPhotosForTheme('palace')[0];
  const imgEl = document.getElementById('onb-palace-img');
  const locEl = document.getElementById('onb-palace-loc');
  if (imgEl && cheonggye?.url) { imgEl.src = cheonggye.url; imgEl.alt = cheonggye.title || 'Cheonggyecheon Stream, Seoul'; imgEl.classList.remove('hidden'); }
  if (locEl && cheonggye?.title) locEl.innerHTML = `<i class="fa-solid fa-location-dot text-bora-200"></i>${escapeHtml(cheonggye.title)}`;
  document.getElementById('onboarding-modal')?.classList.remove('hidden');
}

function skipOnboarding() {
  state.onboardingDone = true; saveState();
  document.getElementById('onboarding-modal')?.classList.add('hidden');
}

function selectOnboardingGoal(goalKey) {
  const preset = GOAL_PRESETS[goalKey] || GOAL_PRESETS.travel;
  state.onboardingDone = true; state.goal = goalKey;
  state.category = preset.cat; state.lastLessonId = preset.lessonId;
  saveState();
  document.getElementById('onboarding-modal')?.classList.add('hidden');
  switchLessonCategory(preset.cat, true);
  renderContinueCard();
  showToast(`🎯 ${preset.badge[state.lang] || preset.badge.en} track ready!`);
}

function openLanguageModal() {
  document.querySelectorAll('.lang-opt-btn').forEach(btn => {
    const active = btn.dataset.langOpt === state.lang;
    btn.className = active
      ? 'lang-opt-btn w-full p-3 rounded-2xl border-2 border-bora-600 bg-bora-50 flex items-center justify-between text-left transition-all'
      : 'lang-opt-btn w-full p-3 rounded-2xl border border-bora-100 bg-white hover:bg-bora-50 flex items-center justify-between text-left transition-all';
  });
  document.getElementById('lang-modal')?.classList.remove('hidden');
}

function closeLanguageModal() {
  document.getElementById('lang-modal')?.classList.add('hidden');
}

async function loadLocale(lang) {
  if (!SUPPORTED_LANGS.includes(lang)) return;
  if (i18n[lang] && Object.keys(i18n[lang]).length > 0) return;
  try {
    const res = await fetch(`./locales/${lang}.json`, { cache: 'no-cache' });
    if (res.ok) i18n[lang] = await res.json();
  } catch (e) {
    console.warn('언어팩 로드 실패:', lang, e);
  }
}

async function loadLessonPack(lang) {
  if (!SUPPORTED_LANGS.includes(lang) || loadedLessonPacks[lang]) return;
  try {
    const res = await fetch(`./data/lessons-${lang}.json`, { cache: 'no-cache' });
    if (!res.ok) return;
    const pack = await res.json();
    if (pack && pack.tracks) {
      Object.entries(pack.tracks).forEach(([cat, t]) => {
        if (lessonsData[cat] && t) {
          if (t.badge) lessonsData[cat].badge[lang] = t.badge;
          if (t.title) lessonsData[cat].title[lang] = t.title;
          if (t.goal) lessonsData[cat].goal[lang] = t.goal;
        }
      });
    }
    if (pack && pack.lessons) {
      Object.values(lessonsData).forEach(catObj => {
        (catObj.lessons || []).forEach(l => {
          const tr = pack.lessons[l.id];
          if (!tr) return;
          if (tr.meaning && !l.meaning[lang]) l.meaning[lang] = tr.meaning;
          if (tr.grammar && !l[`grammar_${lang}`]) l[`grammar_${lang}`] = tr.grammar;
          if (tr.culture_note && !l[`culture_note_${lang}`]) l[`culture_note_${lang}`] = tr.culture_note;
        });
      });
    }
    loadedLessonPacks[lang] = true;
  } catch (e) {
    console.warn('레슨 번역팩 로드 실패:', lang, e);
  }
}

async function setLanguage(lang) {
  if (!SUPPORTED_LANGS.includes(lang)) return;
  await Promise.all([loadLocale(lang), loadLessonPack(lang)]);
  state.lang = lang;
  saveState();
  closeLanguageModal();
  applyLanguage();
  const meta = LANG_META[lang];
  if (meta) showToast(`${meta.flag} ${meta.name}`);
}

function toggleLanguageQuick() { openLanguageModal(); }

function toggleRomanization() {
  state.showRoman = !state.showRoman; saveState();
  renderRomanToggle(); renderLessons(); renderWordCard(); renderWordbook(); renderSpeakingList();
  if (activeQuizLesson) updateQuizHeaderTextOnly();
}

function renderTextSizeUI() {
  document.documentElement.classList.toggle('large-text', !!state.largeText);
  const mobBtn = document.getElementById('mob-textsize-btn');
  const pcBtn = document.getElementById('pc-textsize-btn');
  if (mobBtn) mobBtn.className = state.largeText ? 'px-1.5 py-1 rounded-lg bg-bora-600 text-white text-[10px] font-extrabold' : 'px-1.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[10px] font-extrabold';
  if (pcBtn) pcBtn.className = state.largeText ? 'px-2.5 py-2 rounded-xl text-xs font-bold border border-bora-600 bg-bora-600 text-white' : 'px-2.5 py-2 rounded-xl text-xs font-bold border border-bora-200 bg-white text-slate-700';
}

function toggleTextSize() { state.largeText = !state.largeText; saveState(); renderTextSizeUI(); }

function renderRomanToggle() {
  const pc = document.getElementById('pc-roman-btn');
  const mob = document.getElementById('mob-roman-btn');
  if (pc) {
    pc.textContent = state.showRoman ? 'ABC: ON' : 'ABC: OFF';
    pc.className = state.showRoman ? 'px-2.5 py-2 rounded-xl text-xs font-bold border border-bora-200 bg-bora-100 text-bora-700' : 'px-2.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-400';
  }
  if (mob) mob.className = state.showRoman ? 'px-1.5 py-1 rounded-lg bg-bora-50 text-bora-700 text-[10px] font-extrabold border border-bora-100' : 'px-1.5 py-1 rounded-lg bg-slate-100 text-slate-400 text-[10px] font-extrabold';
}

function applyLanguage() {
  const dict = getDict();
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
  const meta = LANG_META[state.lang] || LANG_META.en;
  const mobLangBtn = document.getElementById('mob-lang-btn');
  if (mobLangBtn) mobLangBtn.textContent = meta.code;
  const pcLangLabel = document.getElementById('pc-lang-label');
  if (pcLangLabel) pcLangLabel.textContent = `${meta.flag} ${meta.name}`;

  const catLabels = dict.catLabels || i18n.en?.catLabels || {};
  document.querySelectorAll('[data-cat-label]').forEach(el => {
    const k = el.dataset.catLabel;
    if (catLabels[k]) el.textContent = catLabels[k];
  });

  const mobSel = document.getElementById('mobile-cat-select');
  if (mobSel && Object.keys(lessonsData).length) {
    mobSel.innerHTML = Object.keys(lessonsData).map(k => `<option value="${k}">${escapeHtml(catLabels[k] || lessonsData[k]?.title?.[state.lang] || lessonsData[k]?.title?.en || k)}</option>`).join('');
    mobSel.value = state.category;
  }

  const syncStatusEl = document.getElementById('sheet-sync-status');
  if (syncStatusEl) {
    syncStatusEl.textContent = lastSheetSyncInfo ? `📊 ${lastSheetSyncInfo}` : `📊 Google Sheets: ${sheetConfig?.enabled ? 'Connected' : 'Ready'}`;
  }

  renderRomanToggle(); renderTextSizeUI(); renderStats(); renderWeeklyStamps();
  renderPotd(); renderTodayReview(); renderContinueCard(); renderCategoryNav();
  renderLessons(); renderWordCatChips(); renderWordCard(); renderWordbook(); renderSpeakingList();
  renderBadges(); renderPhotoHotspotList(); renderDiscoverKoreaGallery(); updateSheetBadge(); updatePracticeNotifyDot();
  if (activeQuizLesson) {
    renderQuizCultureCards(activeQuizLesson);
    renderQuizStep();
  }
}

function renderStats() {
  document.getElementById('pc-streak').textContent = state.streak;
  document.getElementById('mob-streak').textContent = state.streak;
  document.getElementById('prof-streak').textContent = state.streak;
  document.getElementById('pc-xp').textContent = state.xp;
  document.getElementById('mob-xp').textContent = state.xp;
  document.getElementById('prof-xp').textContent = state.xp;
  document.getElementById('pc-daily').textContent = state.dailyXp;
  document.getElementById('daily-xp-text').textContent = state.dailyXp;
  document.getElementById('freeze-count').textContent = state.freezes;
  document.getElementById('daily-xp-bar').style.width = `${Math.min(100, (state.dailyXp / 50) * 100)}%`;
  document.getElementById('srs-tab-count').textContent = state.wordbook.length;
}

function renderWeeklyStamps() {
  const box = document.getElementById('weekly-stamps');
  if (!box) return;
  const dayMap = {
    en: ['S','M','T','W','T','F','S'],
    es: ['D','L','M','X','J','V','S'],
    vi: ['CN','T2','T3','T4','T5','T6','T7'],
    id: ['M','S','S','R','K','J','S']
  };
  const days = dayMap[state.lang] || dayMap.en;
  let html = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const xp = state.weeklyLog[key] || 0;
    const done = xp >= 50, active = xp > 0;
    html += `<div class="flex flex-col items-center gap-0.5 py-1 rounded-xl ${done ? 'bg-bora-600 text-white' : (active ? 'bg-bora-100 text-bora-700' : 'bg-slate-50 text-slate-400')}"><span class="text-[9px] font-bold">${days[d.getDay()]}</span><span class="text-[10px] font-black">${done ? '✓' : (active ? '•' : d.getDate())}</span></div>`;
  }
  box.innerHTML = html;
}

/* ============================================================
 * 외부 JSON 통합 로더 & 앱 초기화
 * ============================================================ */
async function loadAllExternalData() {
  if (location.protocol === 'file:') {
    document.getElementById('cors-warning-banner')?.classList.remove('hidden');
  }

  const fetchJson = async (url) => {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      console.warn('JSON 로드 실패:', url, e);
      return null;
    }
  };

  const [enJson, activeLangJson, lessonsJson, cultureCardsJson, wordsJson, photosJson, hotspotsJson, sheetCfgJson] = await Promise.all([
    fetchJson('./locales/en.json'),
    state.lang !== 'en' ? fetchJson(`./locales/${state.lang}.json`) : Promise.resolve(null),
    fetchJson('./data/lessons.json'),
    fetchJson('./data/culture-cards.json'),
    fetchJson('./data/words.json'),
    fetchJson('./data/photos.json'),
    fetchJson('./data/hotspots.json'),
    fetchJson('./data/sheet-config.json')
  ]);

  if (enJson) i18n.en = enJson;
  if (activeLangJson && state.lang !== 'en') i18n[state.lang] = activeLangJson;
  if (sheetCfgJson && typeof sheetCfgJson === 'object') sheetConfig = { ...sheetConfig, ...sheetCfgJson };

  if (lessonsJson && typeof lessonsJson === 'object' && lessonsJson.cultureCards && typeof lessonsJson.cultureCards === 'object') {
    DEFAULT_CULTURE_CARDS = { ...lessonsJson.cultureCards };
  }
  if (cultureCardsJson && typeof cultureCardsJson === 'object') {
    Object.entries(cultureCardsJson).forEach(([lessonId, cards]) => {
      if (Array.isArray(cards) && cards.length > 0) {
        DEFAULT_CULTURE_CARDS[lessonId] = cards;
      }
    });
  }

  if (lessonsJson && typeof lessonsJson === 'object') {
    if (lessonsJson.tracks && typeof lessonsJson.tracks === 'object') {
      Object.entries(lessonsJson.tracks).forEach(([cat, cfg]) => {
        lessonsData[cat] = {
          badge: { en: cfg.badge[0], es: cfg.badge[1] },
          title: { en: cfg.title[0], es: cfg.title[1] },
          goal: { en: cfg.goal[0], es: cfg.goal[1] },
          lessons: (cfg.rows || []).map(r => ({
            id: r[0], level: r[1], tone: r[2], icon: r[3], korean: r[4], roman: r[5],
            meaning: { en: r[6], es: r[7] }, grammar: r[8], culture_note_en: r[9], culture_note_es: r[10],
            audio_url: '', casual_audio_url: '', video_id: '', start_sec: 0, end_sec: 0,
            culture_cards: DEFAULT_CULTURE_CARDS[r[0]] || [],
            ...(r[11] ? { casual: r[11], casualRoman: r[12] } : {})
          }))
        };
      });
    } else {
      Object.entries(lessonsJson).forEach(([cat, cfg]) => {
        if (cat.startsWith('_') || !cfg || !Array.isArray(cfg.lessons)) return;
        lessonsData[cat] = cfg;
      });
    }
  }

  if (Array.isArray(wordsJson) && wordsJson.length > 0) CORE_WORDS = wordsJson;
  if (photosJson && typeof photosJson === 'object') {
    if (photosJson.curated) CURATED_KOREA_PHOTOS = photosJson.curated;
    if (photosJson.landmarks) TRACK_LANDMARKS = photosJson.landmarks;
  }
  if (Array.isArray(hotspotsJson) && hotspotsJson.length > 0) PHOTO_HOTSPOTS = hotspotsJson;

  if (state.lang !== 'en' && state.lang !== 'es') {
    await loadLessonPack(state.lang);
  }

  await syncFromGoogleSheets(false);

  if (!lessonsData[state.category]) {
    state.category = Object.keys(lessonsData)[0] || 'cafe';
  }
}

async function initApp() {
  initGlobalSfx();
  initModalAccessibility();
  initBestKoreanVoice();
  await loadAllExternalData();
  checkDateAndStreak(true);
  initDiscoverGallerySwipe();
  updateGallerySourceBadge();
  applyLanguage();
  renderHangulLab();
  if (!state.onboardingDone) {
    openOnboardingModal();
  }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

window.addEventListener('DOMContentLoaded', initApp);