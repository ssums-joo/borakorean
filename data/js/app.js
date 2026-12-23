// ============================================================================
// BoraKorean — App Logic (js/app.js)
// Loads content from ./data/content.json and initializes the learning PWA.
// ============================================================================

const GOOGLE_SHEET_LESSONS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR-lsqxVoULYBBM2Ek54DbUpTm6MTeGjUa8ZgojpPEqyhPFiug1P12gF8aXtd-48qoqLcG59OY-2FOu/pub?gid=414384265&single=true&output=csv';
const GOOGLE_SHEET_WORDS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR-lsqxVoULYBBM2Ek54DbUpTm6MTeGjUa8ZgojpPEqyhPFiug1P12gF8aXtd-48qoqLcG59OY-2FOu/pub?gid=1146356227&single=true&output=csv';
const STORAGE_KEY = 'borakorean_state_v4';
const SRS_INTERVALS = [0, 1, 3, 7];
const MAX_FREEZE = 3;

let audioCtx = null;
let shareUsePhotoBg = true;

// Content loaded dynamically from data/content.json
let TRACK_LANDMARKS = {};
let i18n = { en: {}, es: {} };
let catMenuLabels = {};
let lessonsData = {};
let CORE_WORDS = [];
let ROLEPLAYS = {};
let BASE_FORM_MAP = {};

const DEFAULT_STATE = {
  lang: 'en',
  showRoman: true,
  soundOn: true,
  largeText: false,
  category: 'cafe',
  levelFilter: 'all',
  xp: 0,
  dailyXp: 0,
  streak: 0,
  freezeCount: 1,
  lastStudyDate: '',
  studyDates: [],
  completed: [],
  lessonProgress: {},
  wordbook: [],
  wrongCounts: {},
  wbFilter: 'all',
  roleplayDoneMap: {},
  hangulUsed: false,
  potdClaimedDate: '',
  wordsSeenDate: '',
  wordsSeenToday: 0,
  wordsBonusClaimedDate: '',
  dailyGoalBonusDate: ''
};

let state = { ...DEFAULT_STATE };
let activeQuizLesson = null;
let activeQuizMode = 'meaning';
let quizSpeechStyle = 'polite';
let currentQuizCorrectAnswer = '';
let buildSelected = [];
let listenReplayCount = 0;
let activeRoleplay = null;
let rpStep = 0;
let pendingBackupData = null;
let wordCardIndex = 0;
let wordCardFlipped = false;
let selectedConsonantIdx = 0;
let selectedVowelIdx = 0;
let traceMode = true;
let listenRate = 1;
let playAllTimer = null;
let playAllIdx = 0;
let isPlayingAll = false;
let studioMode = 'speak';
let listenQuizScore = {};
let currentLookupWord = null;
let drawing = false;
let toastTimer = null;

// ----------------------------------------------------------------------------
// 1. Content Loader
// ----------------------------------------------------------------------------
async function loadAppContent() {
  try {
    const res = await fetch('./data/content.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    TRACK_LANDMARKS = data.TRACK_LANDMARKS || {};
    i18n = data.i18n || { en: {}, es: {} };
    catMenuLabels = data.catMenuLabels || {};
    lessonsData = data.lessonsData || {};
    CORE_WORDS = Array.isArray(data.CORE_WORDS) ? data.CORE_WORDS : [];
    ROLEPLAYS = data.ROLEPLAYS || {};
    BASE_FORM_MAP = data.BASE_FORM_MAP || {};
  } catch (err) {
    console.error('Failed to load data/content.json:', err);
    showToast('Failed to load content.json');
  }
}

// ----------------------------------------------------------------------------
// 2. Utility Functions
// ----------------------------------------------------------------------------
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

function daysBetween(dateStrA, dateStrB) {
  const a = new Date(dateStrA + 'T00:00:00');
  const b = new Date(dateStrB + 'T00:00:00');
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 2400);
}

function getAllLessonsFlat() {
  return Object.values(lessonsData).flatMap(c => (c && Array.isArray(c.lessons)) ? c.lessons : []);
}

function getTotalLessonCount() {
  return Object.values(lessonsData).reduce((sum, c) => sum + ((c && Array.isArray(c.lessons)) ? c.lessons.length : 0), 0);
}

function findLessonById(id) {
  for (const c of Object.values(lessonsData)) {
    const hit = (c.lessons || []).find(l => l.id === id);
    if (hit) return hit;
  }
  return null;
}

function findWordById(id) {
  return CORE_WORDS.find(w => w.word_id === id) || null;
}

function getLandmarkForLesson(lesson) {
  if (lesson && lesson.image_url) {
    return { url: lesson.image_url, loc: lesson.location || 'Korea' };
  }
  if (lesson) {
    for (const [cat, data] of Object.entries(lessonsData)) {
      if ((data.lessons || []).some(x => x.id === lesson.id)) {
        return TRACK_LANDMARKS[cat] || TRACK_LANDMARKS.basic || { url: '', loc: 'Seoul, Korea' };
      }
    }
  }
  return TRACK_LANDMARKS[state.category] || TRACK_LANDMARKS.basic || { url: '', loc: 'Seoul, Korea' };
}

// ----------------------------------------------------------------------------
// 3. State Management
// ----------------------------------------------------------------------------
function sanitizeState(raw) {
  const base = { ...DEFAULT_STATE };
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    lang: raw.lang === 'es' ? 'es' : 'en',
    showRoman: typeof raw.showRoman === 'boolean' ? raw.showRoman : true,
    soundOn: typeof raw.soundOn === 'boolean' ? raw.soundOn : true,
    largeText: Boolean(raw.largeText),
    category: lessonsData[raw.category] ? raw.category : (Object.keys(lessonsData)[0] || 'cafe'),
    levelFilter: ['all', 1, 2, 3].includes(raw.levelFilter) ? raw.levelFilter : 'all',
    xp: Number.isFinite(raw.xp) ? Math.max(0, Math.floor(raw.xp)) : 0,
    dailyXp: Number.isFinite(raw.dailyXp) ? Math.max(0, Math.floor(raw.dailyXp)) : 0,
    streak: Number.isFinite(raw.streak) ? Math.max(0, Math.floor(raw.streak)) : 0,
    freezeCount: Number.isFinite(raw.freezeCount) ? Math.min(MAX_FREEZE, Math.max(0, Math.floor(raw.freezeCount))) : 1,
    lastStudyDate: typeof raw.lastStudyDate === 'string' ? raw.lastStudyDate : '',
    studyDates: Array.isArray(raw.studyDates) ? raw.studyDates.filter(d => typeof d === 'string').slice(-30) : [],
    completed: Array.isArray(raw.completed) ? raw.completed.filter(id => typeof id === 'string') : [],
    lessonProgress: (raw.lessonProgress && typeof raw.lessonProgress === 'object') ? raw.lessonProgress : {},
    wordbook: Array.isArray(raw.wordbook) ? raw.wordbook.filter(w => w && w.id) : [],
    wrongCounts: (raw.wrongCounts && typeof raw.wrongCounts === 'object') ? raw.wrongCounts : {},
    wbFilter: raw.wbFilter === 'due' ? 'due' : 'all',
    roleplayDoneMap: (raw.roleplayDoneMap && typeof raw.roleplayDoneMap === 'object') ? raw.roleplayDoneMap : {},
    hangulUsed: Boolean(raw.hangulUsed),
    potdClaimedDate: typeof raw.potdClaimedDate === 'string' ? raw.potdClaimedDate : '',
    wordsSeenDate: typeof raw.wordsSeenDate === 'string' ? raw.wordsSeenDate : '',
    wordsSeenToday: Number.isFinite(raw.wordsSeenToday) ? Math.max(0, Math.floor(raw.wordsSeenToday)) : 0,
    wordsBonusClaimedDate: typeof raw.wordsBonusClaimedDate === 'string' ? raw.wordsBonusClaimedDate : '',
    dailyGoalBonusDate: typeof raw.dailyGoalBonusDate === 'string' ? raw.dailyGoalBonusDate : ''
  };
}

function reconcileStreak() {
  const today = getTodayStr();
  if (state.lastStudyDate && state.lastStudyDate !== today) {
    const diff = daysBetween(state.lastStudyDate, today);
    if (diff > 2 || (diff === 2 && state.freezeCount <= 0)) {
      state.streak = 0;
    }
    state.dailyXp = 0;
  }
  if (state.wordsSeenDate !== today) {
    state.wordsSeenDate = today;
    state.wordsSeenToday = 0;
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('borakorean_state_v3');
    if (raw) state = sanitizeState(JSON.parse(raw));
    else state = sanitizeState({});
  } catch (e) {
    state = sanitizeState({});
  }
  reconcileStreak();
  saveState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

// ----------------------------------------------------------------------------
// 4. Sound Effects & Confetti
// ----------------------------------------------------------------------------
function playTone(freq, dur = 0.09, type = 'sine', gainVal = 0.08, delay = 0) {
  if (!state.soundOn) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
    g.gain.setValueAtTime(gainVal, audioCtx.currentTime + delay);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(audioCtx.currentTime + delay);
    osc.stop(audioCtx.currentTime + delay + dur);
  } catch (e) {}
}

function playCorrectSfx() {
  playTone(523.25, 0.1, 'triangle', 0.1, 0);
  playTone(659.25, 0.14, 'triangle', 0.1, 0.08);
}

function playWrongSfx() {
  playTone(220, 0.15, 'sawtooth', 0.06, 0);
  playTone(175, 0.18, 'sawtooth', 0.06, 0.09);
}

function playCompleteSfx() {
  playTone(523.25, 0.12, 'triangle', 0.11, 0);
  playTone(659.25, 0.12, 'triangle', 0.11, 0.08);
  playTone(783.99, 0.16, 'triangle', 0.12, 0.16);
  playTone(1046.5, 0.25, 'triangle', 0.12, 0.24);
}

function launchConfetti() {
  const colors = ['#7c3aed', '#a78bfa', '#f59e0b', '#10b981', '#ec4899', '#38bdf8'];
  for (let i = 0; i < 36; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.left = (Math.random() * 100) + 'vw';
    el.style.backgroundColor = colors[i % colors.length];
    el.style.animationDuration = (1.8 + Math.random() * 1.2) + 's';
    el.style.animationDelay = (Math.random() * 0.25) + 's';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }
}

function speakText(text, rate = 0.95) {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = 'ko-KR';
    utt.rate = rate;
    window.speechSynthesis.speak(utt);
  } catch (e) {}
}

// ----------------------------------------------------------------------------
// 5. XP, Streak & Dashboard UI
// ----------------------------------------------------------------------------
function awardXp(amount) {
  const today = getTodayStr();
  const prevDate = state.lastStudyDate;
  if (prevDate !== today) {
    if (!prevDate) {
      state.streak = 1;
    } else {
      const diff = daysBetween(prevDate, today);
      if (diff === 1) {
        state.streak += 1;
        if (state.streak % 7 === 0 && state.freezeCount < MAX_FREEZE) {
          state.freezeCount += 1;
          showToast('❄️ Earned +1 Streak Freeze!');
        }
      } else if (diff === 2 && state.freezeCount > 0) {
        state.freezeCount -= 1;
        state.streak += 1;
        showToast('❄️ Streak Freeze protected your streak!');
      } else if (diff > 1) {
        state.streak = 1;
      }
    }
    state.dailyXp = 0;
    state.lastStudyDate = today;
  }
  if (!state.studyDates.includes(today)) {
    state.studyDates.push(today);
    if (state.studyDates.length > 30) state.studyDates.shift();
  }
  state.xp += amount;
  state.dailyXp += amount;

  if (state.dailyXp >= 50 && state.dailyGoalBonusDate !== today) {
    state.dailyGoalBonusDate = today;
    state.xp += 10;
    state.dailyXp += 10;
    launchConfetti();
    playCompleteSfx();
    showToast('🎉 Daily Goal Reached! +10 Bonus XP');
  }

  saveState();
  updateStatsUI();
}

function updateStatsUI() {
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setText('pc-streak', state.streak);
  setText('pc-xp', state.xp);
  setText('pc-daily', state.dailyXp);
  setText('mob-streak', state.streak);
  setText('mob-xp', state.xp);
  setText('prof-streak', state.streak);
  setText('prof-xp', state.xp);
  setText('daily-xp-text', state.dailyXp);
  setText('freeze-count', state.freezeCount);
  const bar = document.getElementById('daily-xp-bar');
  if (bar) bar.style.width = `${Math.min(100, (state.dailyXp / 50) * 100)}%`;
  renderWeeklyStamps();
  renderBadges();
  renderRoleplayStatus();
  renderTodayReview();
}

function renderTodayReview() {
  const card = document.getElementById('today-review-card');
  const listEl = document.getElementById('today-review-list');
  const countEl = document.getElementById('today-review-count');
  if (!card || !listEl || !countEl) return;

  const today = getTodayStr();
  const ids = Object.entries(state.wrongCounts || {})
    .filter(([, cnt]) => cnt > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

  state.wordbook.forEach(w => {
    if ((w.nextReview || today) <= today && !ids.includes(w.id)) {
      ids.push(w.id);
    }
  });

  const items = ids.slice(0, 5).map(id => findLessonById(id)).filter(Boolean);
  if (!items.length) {
    card.classList.add('hidden');
    return;
  }
  card.classList.remove('hidden');
  countEl.textContent = String(items.length);
  listEl.innerHTML = items.map(l => `
    <button onclick="openQuiz('${escapeHtml(l.id)}')" class="px-2.5 py-1.5 rounded-xl bg-white hover:bg-rose-100 border border-rose-200 text-left transition-all">
      <span class="text-[11px] font-black text-rose-900">${escapeHtml(l.korean)}</span>
      ${(state.wrongCounts?.[l.id] || 0) > 0 ? `<span class="ml-1 text-[9px] font-extrabold text-rose-500">×${state.wrongCounts[l.id]}</span>` : ''}
    </button>
  `).join('');
}

function renderWeeklyStamps() {
  const el = document.getElementById('weekly-stamps');
  if (!el) return;
  const labels = state.lang === 'es' ? ['D','L','M','X','J','V','S'] : ['S','M','T','W','T','F','S'];
  let html = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const active = state.studyDates.includes(ds);
    const isToday = i === 0;
    html += `<div class="flex flex-col items-center gap-0.5 py-1 rounded-lg ${active ? 'bg-bora-100 text-bora-700' : 'bg-slate-50 text-slate-400'} ${isToday ? 'ring-1 ring-bora-400' : ''}">
      <span class="text-[9px] font-bold">${labels[d.getDay()]}</span>
      <span class="text-[10px] leading-none">${active ? '✓' : '·'}</span>
    </div>`;
  }
  el.innerHTML = html;
}

function renderBadges() {
  const el = document.getElementById('badges-grid');
  if (!el) return;
  const rpCount = Object.values(state.roleplayDoneMap || {}).filter(Boolean).length;
  const badges = [
    { icon: '🌱', title: 'First Lesson', ok: state.completed.length >= 1 },
    { icon: '🔥', title: '3-Day Streak', ok: state.streak >= 3 },
    { icon: '🔤', title: 'Hangul Try', ok: state.hangulUsed },
    { icon: '🎭', title: 'All Roleplays', ok: rpCount >= 2 },
    { icon: '📚', title: '5+ Words', ok: state.wordbook.length >= 5 },
    { icon: '⚡', title: '100 XP Club', ok: state.xp >= 100 }
  ];
  el.innerHTML = badges.map(b => `
    <div class="p-2.5 rounded-2xl border text-center transition-all ${b.ok ? 'bg-bora-50 border-bora-200' : 'bg-slate-50 border-slate-100 opacity-45 grayscale'}">
      <div class="text-xl">${b.icon}</div>
      <p class="text-[10px] font-extrabold text-slate-700 mt-1 leading-tight">${escapeHtml(b.title)}</p>
    </div>
  `).join('');
}

function renderPotd() {
  const all = getAllLessonsFlat();
  if (!all.length) return;
  const d = new Date();
  const dayIndex = (d.getFullYear() * 366 + d.getMonth() * 31 + d.getDate()) % all.length;
  const pick = all[dayIndex];
  const lm = getLandmarkForLesson(pick);
  const koEl = document.getElementById('potd-ko');
  const meanEl = document.getElementById('potd-meaning');
  if (koEl) koEl.textContent = pick.korean;
  if (meanEl) meanEl.textContent = pick.meaning[state.lang] || pick.meaning.en;
  const thumbEl = document.getElementById('potd-thumb');
  if (thumbEl && lm.url) {
    thumbEl.src = lm.url;
    thumbEl.classList.remove('hidden');
  }
  const claimed = state.potdClaimedDate === getTodayStr();
  const badge = document.getElementById('potd-badge');
  if (badge) {
    badge.textContent = claimed ? '✓ Claimed' : '+5 XP';
    badge.className = `text-[10px] font-bold px-2 py-0.5 rounded-full ${claimed ? 'bg-emerald-400/30 text-emerald-50' : 'bg-white/20 text-white'}`;
  }
}

function claimPotdBonus() {
  const all = getAllLessonsFlat();
  if (!all.length) return;
  const d = new Date();
  const dayIndex = (d.getFullYear() * 366 + d.getMonth() * 31 + d.getDate()) % all.length;
  const pick = all[dayIndex];
  speakText(pick.korean);
  if (state.potdClaimedDate !== getTodayStr()) {
    state.potdClaimedDate = getTodayStr();
    awardXp(5);
    playCorrectSfx();
    renderPotd();
    showToast('✨ Phrase of the Day! +5 XP');
  }
}

function renderRoleplayStatus() {
  const defaults = { cafe: 'Order drink', restaurant: 'Spicy & bill', transport: 'Subway & taxi', shopping: 'Size & card' };
  Object.keys(defaults).forEach(k => {
    const el = document.getElementById(`rp-status-${k}`);
    if (!el) return;
    el.textContent = state.roleplayDoneMap?.[k] ? '✓ Completed' : defaults[k];
  });
}

// ----------------------------------------------------------------------------
// 6. i18n, Navigation & Category Controls
// ----------------------------------------------------------------------------
function applyI18n() {
  const dict = i18n[state.lang] || i18n.en || {};
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.dataset.i18n;
    if (dict[k]) el.innerHTML = dict[k];
  });
  document.querySelectorAll('[data-cat-label]').forEach(el => {
    const k = el.dataset.catLabel;
    if (catMenuLabels[k]) el.textContent = catMenuLabels[k][state.lang] || catMenuLabels[k].en;
  });
  const pcEn = document.getElementById('pc-lang-en');
  const pcEs = document.getElementById('pc-lang-es');
  if (pcEn && pcEs) {
    pcEn.className = `flex-1 py-2 rounded-xl text-xs font-bold border border-bora-200 transition-all ${state.lang === 'en' ? 'bg-bora-600 text-white' : 'bg-white text-slate-600'}`;
    pcEs.className = `flex-1 py-2 rounded-xl text-xs font-bold border border-bora-200 transition-all ${state.lang === 'es' ? 'bg-bora-600 text-white' : 'bg-white text-slate-600'}`;
  }
  const mobLang = document.getElementById('mob-lang-btn');
  if (mobLang) mobLang.textContent = state.lang.toUpperCase();
  const pcRom = document.getElementById('pc-roman-btn');
  if (pcRom) pcRom.textContent = state.showRoman ? 'ABC: ON' : 'ABC: OFF';
  const mobRom = document.getElementById('mob-roman-btn');
  if (mobRom) mobRom.textContent = state.showRoman ? 'ABC' : '가나다';
  const sIcon = state.soundOn ? '<i class="fa-solid fa-volume-high"></i>' : '<i class="fa-solid fa-volume-xmark text-slate-400"></i>';
  const pcSound = document.getElementById('pc-sound-btn');
  if (pcSound) pcSound.innerHTML = sIcon;
  const mobSound = document.getElementById('mob-sound-btn');
  if (mobSound) mobSound.innerHTML = sIcon;
  document.documentElement.classList.toggle('large-text', state.largeText);
  updateSheetLessonCountBadge();
  renderPotd();
  renderCategoryCounts();
  renderLessons();
  renderContinueCta();
  renderWordbook();
  renderWordCard();
  renderSpeakingTab();
}

function renderCategoryCounts() {
  Object.entries(lessonsData).forEach(([cat, data]) => {
    const el = document.querySelector(`[data-cat-count="${cat}"]`);
    if (el) el.textContent = String((data.lessons || []).length);
  });
}

function toggleSound() {
  state.soundOn = !state.soundOn;
  saveState();
  applyI18n();
  showToast(state.soundOn ? 'Sound FX ON' : 'Sound FX OFF');
}

function toggleTextSize() {
  state.largeText = !state.largeText;
  saveState();
  applyI18n();
  showToast(state.largeText ? 'Large Text ON' : 'Normal Text Size');
}

function setLanguage(lang) { state.lang = lang; saveState(); applyI18n(); }
function toggleLanguageQuick() { setLanguage(state.lang === 'en' ? 'es' : 'en'); }
function toggleRomanization() { state.showRoman = !state.showRoman; saveState(); applyI18n(); }

function goHome() {
  if (isPlayingAll) stopPlayAll();
  closeQuiz();
  closeRoleplay();
  closeShareCard();
  switchTab('learn');
  document.querySelector('#mobile-frame .overflow-y-auto')?.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchTab(tab) {
  if (tab !== 'speak' && isPlayingAll) stopPlayAll();
  ['learn','hangul','wordbook','speak','profile'].forEach(t => {
    document.getElementById(`tab-${t}`)?.classList.toggle('hidden', t !== tab);
  });
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('text-bora-600', active);
    btn.classList.toggle('text-slate-400', !active);
  });
  if (tab === 'hangul') {
    initHangulBuilder();
    setTimeout(resizeCanvas, 50);
  }
  if (tab === 'wordbook') { renderWordCard(); renderWordbook(); }
  if (tab === 'speak') renderSpeakingTab();
  if (tab === 'profile') updateStatsUI();
}

function switchLessonCategory(cat) {
  if (!lessonsData[cat]) return;
  state.category = cat;
  saveState();
  const sel = document.getElementById('mobile-cat-select');
  if (sel) sel.value = cat;
  renderLessons();
  renderContinueCta();
  renderSpeakingTab();
}

function setLevelFilter(lv) {
  state.levelFilter = lv;
  saveState();
  document.querySelectorAll('.lv-btn').forEach(btn => {
    const active = String(btn.dataset.lv) === String(lv);
    btn.className = `lv-btn flex-1 py-1.5 rounded-xl text-[11px] font-extrabold transition-all ${active ? 'bg-bora-600 text-white' : 'bg-white text-slate-600 border border-bora-100'}`;
  });
  renderLessons();
}

// ----------------------------------------------------------------------------
// 7. Lessons & Quiz Modal
// ----------------------------------------------------------------------------
function renderContinueCta() {
  const cat = lessonsData[state.category];
  if (!cat || !Array.isArray(cat.lessons) || !cat.lessons.length) return;
  const next = cat.lessons.find(l => !state.completed.includes(l.id)) || cat.lessons[0];
  document.getElementById('continue-label').textContent = state.lang === 'es' ? 'Continuar aprendiendo' : 'Continue Learning';
  document.getElementById('continue-title').textContent = next.korean;
  document.getElementById('continue-sub').textContent = `${cat.badge[state.lang] || cat.badge.en} · ${next.meaning[state.lang] || next.meaning.en}`;
}

function continueLearning() {
  const cat = lessonsData[state.category];
  if (!cat || !cat.lessons.length) return;
  const next = cat.lessons.find(l => !state.completed.includes(l.id)) || cat.lessons[0];
  if (next) openQuiz(next.id);
}

function renderLessons() {
  const cat = lessonsData[state.category];
  const container = document.getElementById('lesson-track');
  if (!cat || !container) return;
  document.getElementById('header-track-label').textContent = 'borakorean.com';
  document.getElementById('track-badge').textContent = cat.badge[state.lang] || cat.badge.en;
  document.getElementById('track-title').textContent = cat.title[state.lang] || cat.title.en;
  document.getElementById('track-goal').textContent = cat.goal[state.lang] || cat.goal.en;

  const bannerLm = TRACK_LANDMARKS[state.category] || TRACK_LANDMARKS.basic || {};
  const bannerImg = document.getElementById('track-banner-img');
  if (bannerImg && bannerLm.url) {
    bannerImg.src = bannerLm.url;
    bannerImg.style.opacity = '1';
  }
  const bannerLoc = document.getElementById('track-location');
  if (bannerLoc) bannerLoc.textContent = bannerLm.loc || 'Seoul, Korea';

  const doneCount = cat.lessons.filter(l => state.completed.includes(l.id)).length;
  document.getElementById('track-progress').textContent = `${doneCount}/${cat.lessons.length}`;

  document.querySelectorAll('.pc-cat-btn').forEach(btn => {
    const active = btn.dataset.cat === state.category;
    btn.className = `pc-cat-btn w-full text-left px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all ${active ? 'bg-bora-600 text-white shadow-sm' : 'text-slate-600 hover:bg-bora-50'}`;
  });
  const sel = document.getElementById('mobile-cat-select');
  if (sel) sel.value = state.category;

  const filtered = cat.lessons.filter(l => state.levelFilter === 'all' || l.level === Number(state.levelFilter));
  if (!filtered.length) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-5 text-center text-xs text-slate-400 border border-bora-100">${escapeHtml(i18n[state.lang]?.noLessons || 'No lessons at this level.')}</div>`;
    return;
  }

  container.innerHTML = filtered.map(lesson => {
    const isDone = state.completed.includes(lesson.id);
    const prog = state.lessonProgress[lesson.id] || {};
    const passedCount = ['meaning','listen','build'].filter(m => prog[m]).length;
    const lvColor = lesson.level === 1 ? 'bg-emerald-50 text-emerald-700' : (lesson.level === 2 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700');
    return `
      <button onclick="openQuiz('${escapeHtml(lesson.id)}')" class="w-full text-left bg-white hover:border-bora-300 rounded-2xl p-3.5 border ${isDone ? 'border-emerald-200' : 'border-bora-100'} shadow-sm flex items-center gap-3 transition-all active:scale-[0.99]">
        <div class="w-11 h-11 rounded-2xl ${isDone ? 'bg-emerald-100 text-emerald-600' : 'bg-bora-100 text-bora-600'} flex items-center justify-center shrink-0">
          <i class="fa-solid ${isDone ? 'fa-check' : escapeHtml(lesson.icon || 'fa-comment-dots')} text-base"></i>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5 mb-0.5">
            <span class="text-[10px] font-extrabold px-1.5 py-0.5 rounded ${lvColor}">LV.${lesson.level}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700">${escapeHtml(lesson.tone)}</span>
            <span class="text-[10px] font-bold text-slate-400 ml-auto">${passedCount}/3</span>
          </div>
          <p class="text-sm font-black text-slate-900 truncate">${escapeHtml(lesson.korean)}</p>
          ${state.showRoman ? `<p class="text-[11px] text-bora-600 font-medium truncate">${escapeHtml(lesson.roman)}</p>` : ''}
          <p class="text-[11px] text-slate-500 truncate">${escapeHtml(lesson.meaning[state.lang] || lesson.meaning.en)}</p>
        </div>
      </button>
    `;
  }).join('');
}

function openQuiz(id) {
  const lesson = findLessonById(id);
  if (!lesson) return;
  activeQuizLesson = lesson;
  activeQuizMode = 'meaning';
  quizSpeechStyle = 'polite';
  listenReplayCount = 0;
  document.getElementById('quiz-tone').textContent = lesson.tone;
  updateQuizHeaderState();
  renderQuizGrammarNote();
  document.getElementById('quiz-modal').classList.remove('hidden');
  setQuizMode('meaning');
}

function closeQuiz() {
  document.getElementById('quiz-modal')?.classList.add('hidden');
  activeQuizLesson = null;
  renderLessons();
  renderContinueCta();
}

function updateQuizHeaderState() {
  if (!activeQuizLesson) return;
  const prog = state.lessonProgress[activeQuizLesson.id] || {};
  const cnt = ['meaning','listen','build'].filter(m => prog[m]).length;
  document.getElementById('quiz-step-counter').textContent = `${cnt}/3`;
  const saved = state.wordbook.some(w => w.id === activeQuizLesson.id);
  document.getElementById('quiz-bookmark-btn').innerHTML = saved
    ? '<i class="fa-solid fa-bookmark text-amber-500 text-sm"></i>'
    : '<i class="fa-regular fa-bookmark text-slate-400 text-sm"></i>';
}

function renderQuizGrammarNote() {
  if (!activeQuizLesson) return;
  const lm = getLandmarkForLesson(activeQuizLesson);
  const cultureImg = document.getElementById('quiz-culture-img');
  const photoLoc = document.getElementById('quiz-photo-loc');
  if (cultureImg && lm.url) {
    cultureImg.src = lm.url;
    cultureImg.classList.remove('hidden');
  }
  if (photoLoc) {
    photoLoc.textContent = lm.loc ? `📍 ${lm.loc}` : '';
    photoLoc.classList.toggle('hidden', !lm.loc);
  }
  const cultureNote = state.lang === 'es' ? (activeQuizLesson.culture_note_es || activeQuizLesson.culture_note_en) : activeQuizLesson.culture_note_en;
  document.getElementById('quiz-grammar-body').innerHTML = `
    <p><span class="font-bold text-slate-800">Grammar:</span> ${escapeHtml(activeQuizLesson.grammar || 'Key polite expression.')}</p>
    ${cultureNote ? `<p class="text-purple-700"><span class="font-bold">Culture Tip:</span> ${escapeHtml(cultureNote)}</p>` : ''}
  `;
}

function setQuizSpeechStyle(style) {
  quizSpeechStyle = style;
  renderQuizContent();
}

function getActiveQuizText() {
  if (!activeQuizLesson) return { ko: '', roman: '' };
  if (quizSpeechStyle === 'casual' && activeQuizLesson.casual) {
    return { ko: activeQuizLesson.casual, roman: activeQuizLesson.casualRoman || activeQuizLesson.roman };
  }
  return { ko: activeQuizLesson.korean, roman: activeQuizLesson.roman };
}

function setQuizMode(mode) {
  activeQuizMode = mode;
  const toneBadge = document.getElementById('quiz-tone');
  if (toneBadge) toneBadge.classList.toggle('hidden', mode === 'tone');
  ['meaning','listen','build','tone'].forEach(m => {
    const el = document.getElementById(`qm-${m}`);
    if (!el) return;
    const prog = activeQuizLesson ? (state.lessonProgress[activeQuizLesson.id] || {}) : {};
    const passed = Boolean(prog[m]);
    el.className = `flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${m === mode ? 'bg-white text-bora-700 shadow-sm' : (passed ? 'text-emerald-600' : 'text-slate-500')}`;
  });
  renderQuizContent();
}

function renderQuizContent() {
  if (!activeQuizLesson) return;
  const fb = document.getElementById('quiz-feedback');
  fb.classList.add('hidden');
  const koEl = document.getElementById('quiz-korean');
  const romEl = document.getElementById('quiz-roman');
  const optEl = document.getElementById('quiz-options');
  const promptEl = document.getElementById('quiz-prompt');
  const hintBtn = document.getElementById('listen-hint-btn');
  const replayBadge = document.getElementById('listen-replay-badge');
  const stWrap = document.getElementById('quiz-speech-toggle');

  const hasCasual = Boolean(activeQuizLesson.casual);
  if (stWrap) {
    stWrap.classList.toggle('hidden', !hasCasual || activeQuizMode === 'build');
    const pBtn = document.getElementById('qst-polite');
    const cBtn = document.getElementById('qst-casual');
    if (pBtn && cBtn) {
      pBtn.className = `px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all ${quizSpeechStyle === 'polite' ? 'bg-bora-600 text-white' : 'bg-white border border-bora-200 text-slate-600'}`;
      cBtn.className = `px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all ${quizSpeechStyle === 'casual' ? 'bg-purple-600 text-white' : 'bg-white border border-bora-200 text-slate-600'}`;
    }
  }

  const activeTxt = getActiveQuizText();
  hintBtn.classList.add('hidden');
  replayBadge.classList.add('hidden');

  if (activeQuizMode === 'meaning') {
    promptEl.textContent = 'Choose the correct meaning';
    koEl.innerHTML = renderClickableKorean(activeTxt.ko);
    romEl.textContent = state.showRoman ? activeTxt.roman : '';
    romEl.classList.toggle('hidden', !state.showRoman);
    renderMeaningOptions(optEl);
  } else if (activeQuizMode === 'listen') {
    promptEl.textContent = 'Listen carefully & choose the meaning';
    koEl.textContent = '🎧 • • •';
    romEl.classList.add('hidden');
    hintBtn.classList.remove('hidden');
    replayBadge.classList.remove('hidden');
    document.getElementById('listen-replay-count').textContent = listenReplayCount;
    renderMeaningOptions(optEl);
    setTimeout(() => speakCurrentQuiz(1), 180);
  } else if (activeQuizMode === 'tone') {
    promptEl.textContent = 'Choose the right speech level for the situation';
    koEl.innerHTML = renderClickableKorean(activeTxt.ko);
    romEl.textContent = state.showRoman ? activeTxt.roman : '';
    romEl.classList.toggle('hidden', !state.showRoman);
    renderToneOptions(optEl);
  } else {
    promptEl.textContent = 'Tap the words in order';
    koEl.textContent = activeQuizLesson.meaning[state.lang] || activeQuizLesson.meaning.en;
    romEl.classList.add('hidden');
    buildSelected = [];
    renderBuildQuiz(optEl);
  }
}

function renderToneOptions(container) {
  const tone = activeQuizLesson.tone || '존댓말';
  const isPolite = tone !== '반말';
  const options = isPolite
    ? [
        { label: '존댓말 (Polite) — Strangers, elders, staff', ok: true },
        { label: '반말 (Casual) — Close friends only', ok: false }
      ]
    : [
        { label: '반말 (Casual) — Close friends or younger', ok: true },
        { label: '존댓말 (Polite) — First meeting or formal', ok: false }
      ];
  options.sort(() => Math.random() - 0.5);
  currentQuizCorrectAnswer = options.find(o => o.ok).label;
  container.innerHTML = options.map((opt, idx) => `
    <button data-opt-idx="${idx}" class="quiz-opt-btn w-full text-left px-4 py-3 rounded-2xl bg-white border-2 border-slate-100 hover:border-bora-300 text-sm font-bold text-slate-700 transition-all">
      ${escapeHtml(opt.label)}
    </button>
  `).join('');
  container.querySelectorAll('.quiz-opt-btn').forEach((btn, idx) => {
    btn.addEventListener('click', () => checkQuizOption(btn, options[idx].label));
  });
}

function revealListenHint() {
  if (!activeQuizLesson) return;
  document.getElementById('quiz-korean').innerHTML = renderClickableKorean(activeQuizLesson.korean);
  if (state.showRoman) {
    const romEl = document.getElementById('quiz-roman');
    romEl.textContent = activeQuizLesson.roman;
    romEl.classList.remove('hidden');
  }
}

function renderMeaningOptions(container) {
  const correct = activeQuizLesson.meaning[state.lang] || activeQuizLesson.meaning.en;
  currentQuizCorrectAnswer = correct;
  const pool = getAllLessonsFlat().map(l => l.meaning[state.lang] || l.meaning.en).filter(m => m && m !== correct);
  const uniquePool = [...new Set(pool)].sort(() => Math.random() - 0.5).slice(0, 3);
  const options = [correct, ...uniquePool].sort(() => Math.random() - 0.5);
  container.innerHTML = options.map((opt, idx) => `
    <button data-opt-idx="${idx}" class="quiz-opt-btn w-full text-left px-4 py-3 rounded-2xl bg-white border-2 border-slate-100 hover:border-bora-300 text-sm font-bold text-slate-700 transition-all">
      ${escapeHtml(opt)}
    </button>
  `).join('');
  container.querySelectorAll('.quiz-opt-btn').forEach((btn, idx) => {
    btn.addEventListener('click', () => checkQuizOption(btn, options[idx]));
  });
}

function checkQuizOption(btn, selected) {
  const fb = document.getElementById('quiz-feedback');
  const isOk = selected === currentQuizCorrectAnswer;
  fb.classList.remove('hidden');
  if (isOk) {
    btn.classList.add('border-emerald-500', 'bg-emerald-50', 'text-emerald-800');
    fb.className = 'rounded-2xl p-3.5 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200';
    fb.textContent = `✓ Correct! "${activeQuizLesson.korean}"`;
    playCorrectSfx();
    markQuizStepPassed(activeQuizMode);
  } else {
    btn.classList.add('border-rose-400', 'bg-rose-50', 'text-rose-700');
    fb.className = 'rounded-2xl p-3.5 text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200';
    fb.textContent = "Not quite — try again! Saved to Today's Review & SRS.";
    playWrongSfx();
    recordWrongAnswer(activeQuizLesson.id);
  }
}

function recordWrongAnswer(id) {
  if (!state.wrongCounts) state.wrongCounts = {};
  state.wrongCounts[id] = (state.wrongCounts[id] || 0) + 1;
  addToWordbook(id, true);
  renderTodayReview();
}

function renderBuildQuiz(container) {
  const tokens = activeQuizLesson.korean.replace(/[.?!]/g, '').split(/\s+/).filter(Boolean);
  const shuffled = [...tokens].sort(() => Math.random() - 0.5);
  container.innerHTML = `
    <div id="build-answer-box" class="min-h-[52px] p-3 rounded-2xl bg-bora-50 border-2 border-dashed border-bora-200 flex flex-wrap gap-1.5 items-center">
      <span class="text-xs text-slate-400 font-semibold">Tap words below...</span>
    </div>
    <div id="build-pool" class="flex flex-wrap gap-2 pt-1">
      ${shuffled.map((tok, i) => `<button data-tok-idx="${i}" class="build-tok-btn px-3 py-2 rounded-xl bg-white border border-bora-200 text-sm font-bold text-slate-800 shadow-sm">${escapeHtml(tok)}</button>`).join('')}
    </div>
    <div class="flex gap-2 pt-2">
      <button onclick="renderQuizContent()" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold">Reset</button>
      <button onclick="checkBuildAnswer()" class="flex-1 py-2.5 rounded-xl bg-bora-600 text-white text-xs font-extrabold">Check Answer</button>
    </div>
  `;
  container.querySelectorAll('.build-tok-btn').forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      btn.disabled = true;
      btn.classList.add('opacity-30');
      buildSelected.push(shuffled[idx]);
      document.getElementById('build-answer-box').innerHTML = buildSelected.map(t => `<span class="px-2.5 py-1 rounded-lg bg-bora-600 text-white text-xs font-bold">${escapeHtml(t)}</span>`).join('');
    });
  });
}

function checkBuildAnswer() {
  const target = activeQuizLesson.korean.replace(/[.?!]/g, '').replace(/\s+/g, ' ').trim();
  const attempt = buildSelected.join(' ').trim();
  const fb = document.getElementById('quiz-feedback');
  fb.classList.remove('hidden');
  if (attempt === target) {
    fb.className = 'rounded-2xl p-3.5 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200';
    fb.textContent = `✓ Perfect! "${activeQuizLesson.korean}"`;
    playCorrectSfx();
    markQuizStepPassed('build');
  } else {
    fb.className = 'rounded-2xl p-3.5 text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200';
    fb.textContent = `Try again! Order: ${target}`;
    playWrongSfx();
    recordWrongAnswer(activeQuizLesson.id);
  }
}

function markQuizStepPassed(mode) {
  if (!activeQuizLesson) return;
  const id = activeQuizLesson.id;
  if (!state.lessonProgress[id]) state.lessonProgress[id] = {};
  const wasPassed = Boolean(state.lessonProgress[id][mode]);
  state.lessonProgress[id][mode] = true;
  const allPassed = ['meaning','listen','build'].every(m => state.lessonProgress[id][m]);
  if (allPassed && !state.completed.includes(id)) {
    state.completed.push(id);
    awardXp(20);
    launchConfetti();
    playCompleteSfx();
    showToast('🎉 Lesson Completed! +20 XP');
  } else if (!wasPassed) {
    awardXp(5);
  }
  saveState();
  updateQuizHeaderState();
}

function speakCurrentQuiz(rate = 1) {
  if (!activeQuizLesson) return;
  if (activeQuizMode === 'listen') {
    listenReplayCount += 1;
    const rc = document.getElementById('listen-replay-count');
    if (rc) rc.textContent = listenReplayCount;
  }
  speakText(getActiveQuizText().ko, rate);
}

// ----------------------------------------------------------------------------
// 8. Share Card Modal
// ----------------------------------------------------------------------------
function openShareCardCurrent() {
  if (!activeQuizLesson) return;
  const lm = getLandmarkForLesson(activeQuizLesson);
  document.getElementById('share-ko').textContent = activeQuizLesson.korean;
  document.getElementById('share-roman').textContent = activeQuizLesson.roman;
  document.getElementById('share-meaning').textContent = activeQuizLesson.meaning[state.lang] || activeQuizLesson.meaning.en;
  const shareLocEl = document.getElementById('share-location');
  if (shareLocEl) {
    shareLocEl.textContent = lm.loc ? `📍 ${lm.loc}` : '';
    shareLocEl.classList.toggle('hidden', !lm.loc);
  }
  const bgImg = document.getElementById('share-bg-img');
  if (bgImg && lm.url) {
    bgImg.src = lm.url;
    bgImg.classList.toggle('hidden', !shareUsePhotoBg);
  }
  const ov = document.getElementById('share-bg-overlay');
  if (ov) ov.classList.toggle('hidden', !shareUsePhotoBg);
  document.getElementById('share-modal').classList.remove('hidden');
}

function toggleSharePhotoBg() {
  shareUsePhotoBg = !shareUsePhotoBg;
  const bgImg = document.getElementById('share-bg-img');
  const ov = document.getElementById('share-bg-overlay');
  const btn = document.getElementById('share-bg-toggle');
  if (bgImg) bgImg.classList.toggle('hidden', !shareUsePhotoBg);
  if (ov) ov.classList.toggle('hidden', !shareUsePhotoBg);
  if (btn) btn.innerHTML = shareUsePhotoBg ? '<i class="fa-solid fa-image"></i>Photo' : '<i class="fa-solid fa-palette"></i>Gradient';
}

function closeShareCard() {
  document.getElementById('share-modal')?.classList.add('hidden');
}

function copyShareText() {
  const ko = document.getElementById('share-ko')?.textContent || '';
  const rom = document.getElementById('share-roman')?.textContent || '';
  const mean = document.getElementById('share-meaning')?.textContent || '';
  const loc = document.getElementById('share-location')?.textContent || '';
  const text = `${ko}\n${rom}\n${mean}\n${loc}\n— BoraKorean (borakorean.com)`;
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast('Copied to clipboard!');
  } catch (e) {
    showToast('Copy failed.');
  }
  ta.remove();
}

function downloadSharePng() {
  const ko = document.getElementById('share-ko')?.textContent || '';
  const rom = document.getElementById('share-roman')?.textContent || '';
  const mean = document.getElementById('share-meaning')?.textContent || '';
  const loc = document.getElementById('share-location')?.textContent || '📍 Seoul, Korea';
  const lm = getLandmarkForLesson(activeQuizLesson);

  const renderCanvas = (imgObj = null) => {
    const c = document.createElement('canvas');
    c.width = 720; c.height = 420;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 720, 420);
    grad.addColorStop(0, '#7c3aed'); grad.addColorStop(1, '#581c87');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 720, 420);
    if (imgObj) {
      ctx.drawImage(imgObj, 0, 0, 720, 420);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(0, 0, 720, 420);
    }
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif'; ctx.fillText('borakorean.com', 360, 56);
    ctx.font = 'bold 40px sans-serif'; ctx.fillText(ko, 360, 190);
    ctx.fillStyle = '#ede9fe'; ctx.font = '20px sans-serif'; ctx.fillText(rom, 360, 240);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px sans-serif'; ctx.fillText(mean, 360, 295);
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(loc, 360, 355);
    const a = document.createElement('a');
    a.download = `borakorean-${Date.now()}.png`;
    a.href = c.toDataURL('image/png');
    a.click();
    showToast('Share card saved!');
  };

  if (shareUsePhotoBg && lm?.url) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => renderCanvas(img);
    img.onerror = () => renderCanvas(null);
    img.src = lm.url;
  } else {
    renderCanvas(null);
  }
}

// ----------------------------------------------------------------------------
// 9. Wordbook & SRS
// ----------------------------------------------------------------------------
function toggleBookmarkCurrent() {
  if (!activeQuizLesson) return;
  const id = activeQuizLesson.id;
  const idx = state.wordbook.findIndex(w => w.id === id);
  if (idx >= 0) {
    state.wordbook.splice(idx, 1);
    showToast('Removed from SRS Wordbook.');
  } else {
    addToWordbook(id, false);
    showToast('Saved to SRS Wordbook!');
  }
  saveState();
  updateQuizHeaderState();
  renderWordbook();
}

function addToWordbook(id, isMiss = false) {
  const today = getTodayStr();
  const existing = state.wordbook.find(w => w.id === id);
  if (existing) {
    if (isMiss) {
      existing.stage = 0;
      existing.nextReview = today;
    }
  } else {
    state.wordbook.push({ id, stage: 0, nextReview: today });
  }
  saveState();
  renderWordbook();
}

function switchWordSubTab(sub) {
  document.getElementById('word-deck-view')?.classList.toggle('hidden', sub !== 'deck');
  document.getElementById('word-srs-view')?.classList.toggle('hidden', sub !== 'srs');
  document.getElementById('ws-tab-deck').className = `flex-1 py-2 rounded-xl text-xs font-extrabold transition-all ${sub === 'deck' ? 'bg-bora-600 text-white' : 'text-slate-500'}`;
  document.getElementById('ws-tab-srs').className = `flex-1 py-2 rounded-xl text-xs font-extrabold transition-all ${sub === 'srs' ? 'bg-bora-600 text-white' : 'text-slate-500'}`;
  if (sub === 'srs') renderWordbook();
}

function trackWordSeen() {
  const today = getTodayStr();
  if (state.wordsSeenDate !== today) {
    state.wordsSeenDate = today;
    state.wordsSeenToday = 0;
  }
  state.wordsSeenToday += 1;
  if (state.wordsSeenToday >= 20 && state.wordsBonusClaimedDate !== today) {
    state.wordsBonusClaimedDate = today;
    awardXp(10);
    launchConfetti();
    playCompleteSfx();
    showToast('🎉 20 Words Reviewed Today! +10 XP');
  }
  saveState();
  const el = document.getElementById('wc-today-seen');
  if (el) el.textContent = Math.min(20, state.wordsSeenToday);
}

function renderWordCard() {
  if (!CORE_WORDS.length) return;
  const w = CORE_WORDS[wordCardIndex % CORE_WORDS.length];
  if (!w) return;
  document.getElementById('wc-category').textContent = w.cat;
  document.getElementById('wc-index').textContent = (wordCardIndex % CORE_WORDS.length) + 1;
  document.getElementById('wc-total').textContent = CORE_WORDS.length;
  const seenEl = document.getElementById('wc-today-seen');
  if (seenEl) seenEl.textContent = Math.min(20, state.wordsSeenToday);
  document.getElementById('wc-ko').textContent = w.ko;
  document.getElementById('wc-roman').textContent = state.showRoman ? w.roman : '';
  document.getElementById('wc-roman').classList.toggle('hidden', !state.showRoman);
  document.getElementById('wc-meaning').textContent = state.lang === 'es' ? w.es : w.en;
  document.getElementById('wc-meaning').classList.toggle('hidden', !wordCardFlipped);
  document.getElementById('wc-hint').classList.toggle('hidden', wordCardFlipped);
}

function flipWordCard() {
  wordCardFlipped = !wordCardFlipped;
  if (wordCardFlipped) trackWordSeen();
  renderWordCard();
}

function nextWordCard() {
  if (!CORE_WORDS.length) return;
  wordCardIndex = (wordCardIndex + 1) % CORE_WORDS.length;
  wordCardFlipped = false;
  trackWordSeen();
  renderWordCard();
}

function prevWordCard() {
  if (!CORE_WORDS.length) return;
  wordCardIndex = (wordCardIndex - 1 + CORE_WORDS.length) % CORE_WORDS.length;
  wordCardFlipped = false;
  renderWordCard();
}

function speakCurrentWord() {
  const w = CORE_WORDS[wordCardIndex % CORE_WORDS.length];
  if (w) speakText(w.ko);
}

function addCurrentWordToSrs() {
  const w = CORE_WORDS[wordCardIndex % CORE_WORDS.length];
  if (!w) return;
  addToWordbook(w.word_id, false);
  playCorrectSfx();
  showToast(`Saved "${w.ko}" to SRS Review!`);
}

function initWordSwipe() {
  const card = document.getElementById('word-swipe-card');
  if (!card) return;
  let startX = 0;
  card.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  card.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 48) {
      if (dx < 0) nextWordCard();
      else prevWordCard();
    }
  }, { passive: true });
}

function setWordbookFilter(f) {
  state.wbFilter = f;
  saveState();
  document.getElementById('wb-filter-all').className = `flex-1 py-1.5 rounded-lg text-[11px] font-bold ${f === 'all' ? 'bg-bora-600 text-white' : 'bg-slate-100 text-slate-600'}`;
  document.getElementById('wb-filter-due').className = `flex-1 py-1.5 rounded-lg text-[11px] font-bold ${f === 'due' ? 'bg-bora-600 text-white' : 'bg-slate-100 text-slate-600'}`;
  renderWordbook();
}

function renderWordbook() {
  const list = document.getElementById('wordbook-list');
  if (!list) return;
  const today = getTodayStr();
  const srsTabCount = document.getElementById('srs-tab-count');
  if (srsTabCount) srsTabCount.textContent = state.wordbook.length;
  const items = state.wordbook.filter(w => state.wbFilter === 'all' || (w.nextReview || today) <= today);
  const countEl = document.getElementById('wordbook-count');
  if (countEl) countEl.textContent = items.length;
  if (!items.length) {
    list.innerHTML = '<p class="text-xs text-slate-400 text-center py-6">No items due. Bookmark lessons or words to review!</p>';
    return;
  }
  list.innerHTML = items.map(entry => {
    const l = findLessonById(entry.id);
    const w = !l ? findWordById(entry.id) : null;
    if (!l && !w) return '';
    const ko = l ? l.korean : w.ko;
    const rom = l ? l.roman : w.roman;
    const mean = l ? (l.meaning[state.lang] || l.meaning.en) : (state.lang === 'es' ? w.es : w.en);
    const stage = entry.stage || 0;
    const daysNext = SRS_INTERVALS[Math.min(stage + 1, SRS_INTERVALS.length - 1)];
    return `
      <div class="p-3 rounded-2xl bg-bora-50/60 border border-bora-100 flex items-center gap-2.5">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5">
            <p class="text-sm font-black text-slate-900 truncate">${escapeHtml(ko)}</p>
            <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white text-bora-600">S${stage}</span>
          </div>
          ${state.showRoman ? `<p class="text-[10px] font-semibold text-bora-600 truncate">${escapeHtml(rom)}</p>` : ''}
          <p class="text-[11px] text-slate-500 truncate">${escapeHtml(mean)}</p>
          <p class="text-[9px] text-slate-400 mt-0.5">Next: ${escapeHtml(entry.nextReview || today)}</p>
        </div>
        <button data-speak-text="${escapeHtml(ko)}" class="wb-speak w-8 h-8 rounded-xl bg-white text-bora-600 flex items-center justify-center shrink-0"><i class="fa-solid fa-volume-high text-xs"></i></button>
        <button onclick="markSrsReviewed('${escapeHtml(entry.id)}')" class="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-[10px] font-extrabold shrink-0">+${daysNext}d</button>
      </div>
    `;
  }).join('');
  list.querySelectorAll('.wb-speak').forEach(btn => {
    btn.addEventListener('click', () => speakText(btn.dataset.speakText));
  });
}

function markSrsReviewed(id) {
  const entry = state.wordbook.find(w => w.id === id);
  if (!entry) return;
  entry.stage = Math.min((entry.stage || 0) + 1, SRS_INTERVALS.length - 1);
  entry.nextReview = addDaysStr(SRS_INTERVALS[entry.stage]);
  awardXp(5);
  playCorrectSfx();
  saveState();
  renderWordbook();
  showToast(`Scheduled in +${SRS_INTERVALS[entry.stage]}d (+5 XP)`);
}

// ----------------------------------------------------------------------------
// 10. Mini Roleplays
// ----------------------------------------------------------------------------
function openRoleplay(type) {
  const rp = ROLEPLAYS[type];
  if (!rp) {
    showToast('Roleplay coming soon!');
    return;
  }
  activeRoleplay = type;
  rpStep = 0;
  document.getElementById('rp-modal-title').textContent = rp.title;
  document.getElementById('rp-chat-log').innerHTML = '';
  document.getElementById('roleplay-modal').classList.remove('hidden');
  renderRoleplayStep();
}

function closeRoleplay() {
  document.getElementById('roleplay-modal')?.classList.add('hidden');
  activeRoleplay = null;
  renderRoleplayStatus();
}

function renderRoleplayStep() {
  const rp = ROLEPLAYS[activeRoleplay];
  if (!rp) return;
  const step = rp.steps[rpStep];
  const log = document.getElementById('rp-chat-log');
  const choicesEl = document.getElementById('rp-choices');
  if (!step) {
    if (!state.roleplayDoneMap[activeRoleplay]) {
      state.roleplayDoneMap[activeRoleplay] = true;
      awardXp(15);
      launchConfetti();
      playCompleteSfx();
      showToast('🎭 Roleplay Completed! +15 XP');
    }
    saveState();
    choicesEl.innerHTML = '<button onclick="closeRoleplay()" class="w-full py-3 rounded-2xl bg-bora-600 text-white text-xs font-extrabold">Done</button>';
    return;
  }
  log.innerHTML += `
    <div class="flex flex-col items-start">
      <div class="bg-white border border-bora-100 rounded-2xl rounded-tl-sm px-3.5 py-2.5 shadow-sm max-w-[85%]">
        <p class="text-sm font-black text-slate-900">${escapeHtml(step.npc)}</p>
        <p class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(step.en)}</p>
      </div>
    </div>
  `;
  log.scrollTop = log.scrollHeight;
  speakText(step.npc);
  choicesEl.innerHTML = step.choices.map((c, idx) => `
    <button data-rp-idx="${idx}" class="rp-choice-btn w-full text-left px-3.5 py-2.5 rounded-xl bg-bora-50 hover:bg-bora-100 border border-bora-200 transition-all">
      <p class="text-xs font-black text-bora-900">${escapeHtml(c.ko)}</p>
      <p class="text-[10px] text-bora-600">${escapeHtml(c.en)}</p>
    </button>
  `).join('');
  choicesEl.querySelectorAll('.rp-choice-btn').forEach((btn, idx) => {
    btn.addEventListener('click', () => handleRoleplayChoice(step.choices[idx]));
  });
}

function handleRoleplayChoice(choice) {
  const log = document.getElementById('rp-chat-log');
  log.innerHTML += `
    <div class="flex flex-col items-end">
      <div class="bg-bora-600 text-white rounded-2xl rounded-tr-sm px-3.5 py-2.5 shadow-sm max-w-[85%]">
        <p class="text-xs font-black">${escapeHtml(choice.ko)}</p>
      </div>
    </div>
  `;
  if (choice.ok) {
    playCorrectSfx();
    log.innerHTML += `
      <div class="flex flex-col items-start">
        <div class="bg-emerald-50 border border-emerald-200 rounded-2xl px-3 py-2 max-w-[85%]">
          <p class="text-xs font-bold text-emerald-800">${escapeHtml(choice.reply)}</p>
        </div>
      </div>
    `;
    rpStep += 1;
    setTimeout(renderRoleplayStep, 450);
  } else {
    playWrongSfx();
    log.innerHTML += `<p class="text-[11px] font-bold text-rose-600 px-1">${escapeHtml(choice.reply)}</p>`;
  }
  log.scrollTop = log.scrollHeight;
}

// ----------------------------------------------------------------------------
// 11. Hangul Builder & Canvas
// ----------------------------------------------------------------------------
const CHOSUNG = ['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const CHOSUNG_MAP = [0, 2, 3, 5, 6, 7, 9, 11, 12, 14, 15, 16, 17, 18];
const CHOSUNG_ROMAN = ['g','n','d','r','m','b','s','','j','ch','k','t','p','h'];
const JUNGSUNG = ['ㅏ','ㅑ','ㅓ','ㅕ','ㅗ','ㅛ','ㅜ','ㅠ','ㅡ','ㅣ'];
const JUNGSUNG_MAP = [0, 2, 4, 6, 8, 12, 13, 17, 18, 20];
const JUNGSUNG_ROMAN = ['a','ya','eo','yeo','o','yo','u','yu','eu','i'];

function initHangulBuilder() {
  const cWrap = document.getElementById('hangul-consonants');
  const vWrap = document.getElementById('hangul-vowels');
  if (!cWrap || !vWrap) return;
  cWrap.innerHTML = CHOSUNG.map((ch, idx) => `
    <button onclick="selectConsonant(${idx})" class="py-2 rounded-xl text-sm font-black ${selectedConsonantIdx === idx ? 'bg-bora-600 text-white' : 'bg-bora-50 text-bora-800 hover:bg-bora-100'}">${ch}</button>
  `).join('');
  vWrap.innerHTML = JUNGSUNG.map((ch, idx) => `
    <button onclick="selectVowel(${idx})" class="py-2 rounded-xl text-sm font-black ${selectedVowelIdx === idx ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-800 hover:bg-purple-100'}">${ch}</button>
  `).join('');
  updateHangulResult();
}

function selectConsonant(idx) {
  selectedConsonantIdx = idx;
  state.hangulUsed = true;
  saveState();
  initHangulBuilder();
  speakText(document.getElementById('hangul-result').textContent);
}

function selectVowel(idx) {
  selectedVowelIdx = idx;
  state.hangulUsed = true;
  saveState();
  initHangulBuilder();
  speakText(document.getElementById('hangul-result').textContent);
}

function updateHangulResult() {
  const code = 0xAC00 + (CHOSUNG_MAP[selectedConsonantIdx] * 21 + JUNGSUNG_MAP[selectedVowelIdx]) * 28;
  const ch = String.fromCharCode(code);
  const resEl = document.getElementById('hangul-result');
  const romEl = document.getElementById('hangul-roman');
  if (resEl) resEl.textContent = ch;
  if (romEl) romEl.textContent = CHOSUNG_ROMAN[selectedConsonantIdx] + JUNGSUNG_ROMAN[selectedVowelIdx];
  const guide = document.getElementById('hangul-trace-guide');
  if (guide) {
    guide.textContent = ch;
    guide.classList.toggle('hidden', !traceMode);
  }
}

function toggleTraceMode() {
  traceMode = !traceMode;
  const btn = document.getElementById('trace-mode-btn');
  if (btn) btn.textContent = traceMode ? 'Trace: ON' : 'Trace: OFF';
  updateHangulResult();
}

function resizeCanvas() {
  const canvas = document.getElementById('hangul-canvas');
  if (!canvas || !canvas.parentElement) return;
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
}

function initCanvas() {
  const canvas = document.getElementById('hangul-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  };
  const start = e => { drawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const move = e => {
    if (!drawing) return;
    e.preventDefault();
    const p = pos(e);
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#6d28d9';
    ctx.lineTo(p.x, p.y); ctx.stroke();
  };
  const end = () => { drawing = false; };
  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  canvas.addEventListener('touchstart', start, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  window.addEventListener('touchend', end);
  window.addEventListener('resize', resizeCanvas);
}

function clearCanvas() {
  const canvas = document.getElementById('hangul-canvas');
  if (canvas) canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
}

// ----------------------------------------------------------------------------
// 12. Speaking & Listening Studio
// ----------------------------------------------------------------------------
function renderSpeakingTab() {
  const list = document.getElementById('speaking-list');
  const cat = lessonsData[state.category];
  if (!list || !cat) return;
  const spBtn = document.getElementById('studio-mode-speak');
  const lsBtn = document.getElementById('studio-mode-listen');
  if (spBtn && lsBtn) {
    spBtn.className = `flex-1 py-1.5 rounded-lg text-[11px] font-extrabold transition-all ${studioMode === 'speak' ? 'bg-white text-bora-700 shadow-sm' : 'text-slate-500'}`;
    lsBtn.className = `flex-1 py-1.5 rounded-lg text-[11px] font-extrabold transition-all ${studioMode === 'listen' ? 'bg-white text-bora-700 shadow-sm' : 'text-slate-500'}`;
  }
  if (studioMode === 'listen') {
    const allPool = getAllLessonsFlat();
    list.innerHTML = cat.lessons.map(l => {
      const correctMeaning = l.meaning[state.lang] || l.meaning.en;
      const distractors = allPool.filter(x => x.id !== l.id).sort(() => 0.5 - Math.random()).slice(0, 2).map(x => x.meaning[state.lang] || x.meaning.en);
      const choices = [correctMeaning, ...distractors].sort(() => 0.5 - Math.random());
      const solved = listenQuizScore[l.id] === true;
      return `
        <div class="bg-white rounded-2xl p-4 border ${solved ? 'border-emerald-200 bg-emerald-50/30' : 'border-bora-100'} shadow-sm space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <button data-speak-text="${escapeHtml(l.korean)}" data-rate="${listenRate}" class="sp-play px-3 py-1.5 rounded-xl bg-bora-600 text-white text-xs font-extrabold flex items-center gap-1.5">
                <i class="fa-solid fa-play text-[10px]"></i>${listenRate}x Listen
              </button>
              <button data-speak-text="${escapeHtml(l.korean)}" data-rate="0.65" class="sp-play px-2 py-1.5 rounded-xl bg-purple-100 text-purple-700 text-[10px] font-extrabold">🐢</button>
            </div>
            <span class="text-[10px] font-extrabold ${solved ? 'text-emerald-600' : 'text-slate-400'}">${solved ? '✓ Matched' : 'Pick meaning'}</span>
          </div>
          <div class="space-y-1.5">
            ${choices.map(ch => `
              <button data-lid="${escapeHtml(l.id)}" data-correct="${ch === correctMeaning ? '1' : '0'}" class="ls-choice-btn w-full text-left px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-slate-50 hover:bg-bora-50 hover:border-bora-300 text-slate-700 transition-all">
                ${escapeHtml(ch)}
              </button>
            `).join('')}
          </div>
          <div id="ls-ans-${escapeHtml(l.id)}" class="${solved ? '' : 'hidden'} text-xs font-bold text-bora-700 bg-bora-50 rounded-xl px-3 py-2">
            ${escapeHtml(l.korean)} <span class="text-slate-500 font-medium">(${escapeHtml(l.roman)})</span>
          </div>
        </div>
      `;
    }).join('');
    list.querySelectorAll('.sp-play').forEach(btn => {
      btn.addEventListener('click', () => speakText(btn.dataset.speakText, parseFloat(btn.dataset.rate) || listenRate));
    });
    list.querySelectorAll('.ls-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const lid = btn.dataset.lid;
        if (btn.dataset.correct === '1') {
          btn.classList.add('bg-emerald-100', 'border-emerald-400', 'text-emerald-800');
          document.getElementById(`ls-ans-${lid}`)?.classList.remove('hidden');
          if (!listenQuizScore[lid]) {
            listenQuizScore[lid] = true;
            awardXp(5);
            showToast('🎧 Great ear! +5 XP');
          }
          playCorrectSfx();
        } else {
          btn.classList.add('bg-rose-100', 'border-rose-400', 'text-rose-800');
          playWrongSfx();
          showToast('Try listening at 0.65x 🐢');
        }
      });
    });
    return;
  }

  list.innerHTML = cat.lessons.map(l => `
    <div class="bg-white rounded-2xl p-4 border border-bora-100 shadow-sm space-y-2.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <p class="text-base font-black text-slate-900 leading-snug">${renderClickableKorean(l.korean)}</p>
          ${state.showRoman ? `<p class="text-xs font-semibold text-bora-600">${escapeHtml(l.roman)}</p>` : ''}
          <p class="text-xs text-slate-500">${escapeHtml(l.meaning[state.lang] || l.meaning.en)}</p>
        </div>
        <div class="flex gap-1.5 shrink-0">
          <button data-speak-text="${escapeHtml(l.korean)}" data-rate="${listenRate}" class="sp-play w-8 h-8 rounded-xl bg-bora-50 text-bora-600 flex items-center justify-center"><i class="fa-solid fa-play text-xs"></i></button>
          <button data-speak-text="${escapeHtml(l.korean)}" data-rate="0.65" class="sp-play w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center text-xs">🐢</button>
        </div>
      </div>
      <button data-rec-id="${escapeHtml(l.id)}" data-rec-text="${escapeHtml(l.korean)}" class="sp-rec w-full py-2.5 rounded-xl bg-bora-600 hover:bg-bora-700 text-white text-xs font-extrabold transition-all">
        <i class="fa-solid fa-microphone mr-1"></i>${escapeHtml(i18n[state.lang]?.btnCheckMatch || 'Check Match')}
      </button>
      <p id="sp-res-${escapeHtml(l.id)}" class="hidden text-[11px] font-semibold bg-bora-50 text-bora-800 rounded-xl px-3 py-2"></p>
    </div>
  `).join('');
  list.querySelectorAll('.sp-play').forEach(btn => {
    btn.addEventListener('click', () => speakText(btn.dataset.speakText, parseFloat(btn.dataset.rate) || listenRate));
  });
  list.querySelectorAll('.sp-rec').forEach(btn => {
    btn.addEventListener('click', () => startSpeechCheck(btn.dataset.recId, btn.dataset.recText));
  });
}

function setStudioMode(mode) {
  studioMode = mode === 'listen' ? 'listen' : 'speak';
  if (isPlayingAll) stopPlayAll();
  renderSpeakingTab();
}

function setListenRate(r) {
  listenRate = r;
  document.querySelectorAll('.listen-rate-btn').forEach(btn => {
    const active = Math.abs(parseFloat(btn.dataset.rate) - r) < 0.01;
    btn.className = `listen-rate-btn px-2 py-1 rounded-lg text-[10px] font-extrabold transition-all ${active ? 'bg-bora-600 text-white shadow-sm' : 'text-slate-600'}`;
  });
  renderSpeakingTab();
}

function togglePlayAllTrack() {
  if (isPlayingAll) stopPlayAll();
  else startPlayAll();
}

function startPlayAll() {
  const cat = lessonsData[state.category];
  if (!cat || !cat.lessons.length) return;
  isPlayingAll = true;
  playAllIdx = 0;
  const btn = document.getElementById('play-all-btn');
  if (btn) {
    btn.innerHTML = `<i class="fa-solid fa-stop text-[10px]"></i><span>${escapeHtml(i18n[state.lang]?.btnStop || 'Stop')}</span>`;
    btn.className = 'px-3 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-extrabold flex items-center gap-1.5 shadow-sm';
  }
  playNextInTrack();
}

function playNextInTrack() {
  if (!isPlayingAll) return;
  const cat = lessonsData[state.category];
  if (!cat || playAllIdx >= cat.lessons.length) {
    stopPlayAll();
    showToast('Finished listening to all phrases!');
    return;
  }
  speakText(cat.lessons[playAllIdx].korean, listenRate);
  playAllIdx += 1;
  playAllTimer = setTimeout(playNextInTrack, Math.round(3200 / listenRate));
}

function stopPlayAll() {
  isPlayingAll = false;
  clearTimeout(playAllTimer);
  try { window.speechSynthesis.cancel(); } catch (e) {}
  const btn = document.getElementById('play-all-btn');
  if (btn) {
    btn.innerHTML = `<i class="fa-solid fa-play text-[10px]"></i><span>${escapeHtml(i18n[state.lang]?.btnPlayAll || 'Play All')}</span>`;
    btn.className = 'px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-extrabold flex items-center gap-1.5 shadow-sm';
  }
}

function startSpeechCheck(id, target) {
  const resEl = document.getElementById(`sp-res-${id}`);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    resEl.classList.remove('hidden');
    resEl.textContent = 'Speech Recognition works best in Chrome/Edge.';
    return;
  }
  const rec = new SR();
  rec.lang = 'ko-KR';
  rec.interimResults = false;
  resEl.classList.remove('hidden');
  resEl.textContent = 'Listening... Speak now!';
  rec.onresult = e => {
    const heard = (e.results[0]?.[0]?.transcript || '').trim();
    const score = calcMatchScore(heard, target);
    resEl.textContent = `Heard: "${heard}" · Text Match: ${score}%`;
    if (score >= 60) { awardXp(5); playCorrectSfx(); }
  };
  rec.onerror = () => { resEl.textContent = 'Could not hear clearly. Try again.'; };
  rec.start();
}

function calcMatchScore(a, b) {
  const na = a.replace(/[\s.?!,]/g, '');
  const nb = b.replace(/[\s.?!,]/g, '');
  if (!na || !nb) return 0;
  let hit = 0;
  for (const ch of na) { if (nb.includes(ch)) hit++; }
  return Math.min(100, Math.round((hit / Math.max(na.length, nb.length)) * 100));
}

// ----------------------------------------------------------------------------
// 13. Backup, Reset & Google Sheets Sync
// ----------------------------------------------------------------------------
function verifySavedData() {
  const msg = document.getElementById('save-verify-msg');
  msg.classList.remove('hidden');
  msg.textContent = `✓ Saved locally: ${state.completed.length} lessons · ${state.wordbook.length} SRS items · ${state.xp} XP`;
}

function exportBackupJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `borakorean-backup-${getTodayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Backup exported!');
}

function triggerImportBackup() { document.getElementById('import-file-input')?.click(); }
function handleImportFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      pendingBackupData = JSON.parse(String(reader.result));
      document.getElementById('confirm-desc').textContent = `Found ${pendingBackupData.xp || 0} XP & ${(pendingBackupData.completed || []).length} lessons. Overwrite?`;
      document.getElementById('confirm-modal').classList.remove('hidden');
    } catch (e) {
      showToast('Invalid JSON backup file.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function cancelImportBackup() { pendingBackupData = null; document.getElementById('confirm-modal')?.classList.add('hidden'); }
function confirmImportBackup() {
  if (!pendingBackupData) return;
  state = sanitizeState(pendingBackupData);
  pendingBackupData = null;
  saveState();
  document.getElementById('confirm-modal')?.classList.add('hidden');
  applyI18n();
  updateStatsUI();
  showToast('Backup restored!');
}

function openResetConfirm() { document.getElementById('reset-modal')?.classList.remove('hidden'); }
function closeResetConfirm() { document.getElementById('reset-modal')?.classList.add('hidden'); }
function confirmResetLocalData() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('borakorean_state_v3');
  } catch (e) {}
  state = sanitizeState({});
  saveState();
  closeResetConfirm();
  applyI18n();
  updateStatsUI();
  showToast('All local data deleted.');
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && next === '\n') i++;
        row.push(cell); cell = '';
        if (row.some(v => v.trim() !== '')) rows.push(row);
        row = [];
      } else cell += ch;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    if (row.some(v => v.trim() !== '')) rows.push(row);
  }
  return rows;
}

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function updateSheetLessonCountBadge() {
  const badge = document.getElementById('sheet-lesson-count');
  if (badge) badge.textContent = `${getTotalLessonCount()} lessons · ${CORE_WORDS.length} words`;
}

function exportLessonsCsv() {
  const headers = ['id','category','level','tone','emotion','icon','korean','roman','meaning_en','meaning_es','grammar','culture_note_en','culture_note_es'];
  const lines = [headers.join(',')];
  Object.entries(lessonsData).forEach(([cat, data]) => {
    (data.lessons || []).forEach(l => {
      lines.push([
        l.id, cat, l.level || 1, l.tone || '존댓말', l.emotion || 'Warm', l.icon || 'fa-comment-dots',
        l.korean, l.roman, l.meaning?.en || '', l.meaning?.es || '', l.grammar || '',
        l.culture_note_en || '', l.culture_note_es || ''
      ].map(csvEscape).join(','));
    });
  });
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `borakorean-lessons-${getTodayStr()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Exported ${getTotalLessonCount()} lessons CSV!`);
}

function exportWordsCsv() {
  const headers = ['word_id','korean','roman','meaning_en','meaning_es','category'];
  const lines = [headers.join(',')];
  CORE_WORDS.forEach(w => {
    lines.push([w.word_id, w.ko, w.roman, w.en, w.es, w.cat].map(csvEscape).join(','));
  });
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `borakorean-words-500-${getTodayStr()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Exported ${CORE_WORDS.length} words CSV!`);
}

async function syncAllSheets(silent = false) {
  const statusEl = document.getElementById('sheet-sync-status');
  const setStatus = (msg) => {
    if (statusEl) { statusEl.textContent = msg; statusEl.classList.remove('hidden'); }
  };
  if (!silent) setStatus('Syncing lessons & words from Google Sheets...');
  let lessonCount = 0;
  let wordCount = 0;
  try {
    const resL = await fetch(GOOGLE_SHEET_LESSONS_CSV_URL, { cache: 'no-store' });
    if (resL.ok) {
      const rows = parseCsvRows(await resL.text());
      if (rows.length > 1) {
        const h = rows[0].map(x => x.trim().toLowerCase());
        const idx = (name) => h.indexOf(name);
        const catIdx = idx('category');
        const idIdx = idx('id');
        const koIdx = idx('korean');
        const activeIdx = idx('active');
        for (let i = 1; i < rows.length; i++) {
          const r = rows[i];
          const id = r[idIdx]?.trim();
          const cat = r[catIdx]?.trim();
          const korean = r[koIdx]?.trim();
          if (!id || !cat || !korean || !lessonsData[cat]) continue;
          const rawActive = activeIdx >= 0 ? (r[activeIdx]?.trim().toLowerCase() || '') : '';
          const list = lessonsData[cat].lessons;
          const existingIdx = list.findIndex(x => x.id === id);
          if (rawActive === 'false' || rawActive === '0' || rawActive === 'no') {
            if (existingIdx >= 0) list.splice(existingIdx, 1);
            continue;
          }
          const obj = {
            id, level: Number(r[idx('level')]) || 1,
            tone: r[idx('tone')]?.trim() || '존댓말',
            emotion: r[idx('emotion')]?.trim() || 'Warm',
            icon: r[idx('icon')]?.trim() || 'fa-comment-dots',
            korean, roman: r[idx('roman')]?.trim() || '',
            meaning: { en: r[idx('meaning_en')]?.trim() || '', es: r[idx('meaning_es')]?.trim() || r[idx('meaning_en')]?.trim() || '' },
            grammar: r[idx('grammar')]?.trim() || '',
            culture_note_en: r[idx('culture_note_en')]?.trim() || '',
            culture_note_es: r[idx('culture_note_es')]?.trim() || '',
            casual: r[idx('casual')]?.trim() || '',
            casualRoman: r[idx('casual_roman')]?.trim() || '',
            image_url: idx('image_url') >= 0 ? (r[idx('image_url')]?.trim() || '') : '',
            location: idx('location') >= 0 ? (r[idx('location')]?.trim() || '') : ''
          };
          if (existingIdx >= 0) list[existingIdx] = { ...list[existingIdx], ...obj };
          else list.push(obj);
          lessonCount++;
        }
      }
    }
  } catch (e) {}

  try {
    const resW = await fetch(GOOGLE_SHEET_WORDS_CSV_URL, { cache: 'no-store' });
    if (resW.ok) {
      const rows = parseCsvRows(await resW.text());
      if (rows.length > 1) {
        const h = rows[0].map(x => x.trim().toLowerCase());
        const idx = (name) => h.indexOf(name);
        const idIdx = idx('word_id') >= 0 ? idx('word_id') : idx('id');
        const koIdx = idx('korean');
        const activeIdx = idx('active');
        const loaded = [];
        for (let i = 1; i < rows.length; i++) {
          const r = rows[i];
          const ko = r[koIdx]?.trim();
          if (!ko) continue;
          const rawActive = activeIdx >= 0 ? (r[activeIdx]?.trim().toLowerCase() || '') : '';
          if (rawActive === 'false' || rawActive === '0' || rawActive === 'no') continue;
          loaded.push({
            word_id: r[idIdx]?.trim() || ('w_' + String(i).padStart(3, '0')),
            ko, roman: r[idx('roman')]?.trim() || '',
            en: r[idx('meaning_en')]?.trim() || '',
            es: r[idx('meaning_es')]?.trim() || r[idx('meaning_en')]?.trim() || '',
            cat: r[idx('category')]?.trim() || 'Basics'
          });
        }
        if (loaded.length >= 10) {
          CORE_WORDS.length = 0;
          CORE_WORDS.push(...loaded);
          wordCount = loaded.length;
        }
      }
    }
  } catch (e) {}

  if (lessonCount > 0 || wordCount > 0) {
    updateSheetLessonCountBadge();
    renderCategoryCounts();
    renderLessons();
    renderWordCard();
    const summary = `✓ Synced: ${lessonCount} lessons · ${wordCount || CORE_WORDS.length} words`;
    setStatus(summary);
    if (!silent) showToast(summary);
  } else {
    const fallback = `Using built-in ${getTotalLessonCount()} lessons & ${CORE_WORDS.length} words.`;
    setStatus(fallback);
    if (!silent) showToast(fallback);
  }
}

// ----------------------------------------------------------------------------
// 14. Legal Modal & Clickable Word Lookup
// ----------------------------------------------------------------------------
function openLegalModal(type) {
  const titles = { about: 'About BoraKorean', privacy: 'Privacy Policy', terms: 'Terms of Use', contact: 'Contact Us' };
  const body = {
    about: '<p>BoraKorean is a free zero-cost PWA helping global learners build 5-minute daily Korean habits with real Seoul cafe, dining, transit, shopping, and K-culture phrases.</p><p>All lessons include built-in voice playback, grammar tips, cultural notes, and spaced-repetition (SRS) review.</p>',
    privacy: '<p>Your learning progress, XP, streak, and SRS wordbook are stored locally in your browser (<strong>localStorage</strong>) and no account sign-up is required.</p><p>This app loads lesson/word data from <strong>Google Sheets</strong>, styles/fonts/icons/photos from external <strong>CDNs</strong>, and browser <strong>Speech Recognition</strong> may send voice audio to your browser vendor\'s servers.</p>',
    terms: '<p>BoraKorean content is provided for personal, non-commercial language learning.</p>',
    contact: '<p>Questions, corrections, or feedback? Reach us at <strong>hello@borakorean.com</strong>.</p>'
  };
  document.getElementById('legal-modal-title').textContent = titles[type] || 'BoraKorean';
  document.getElementById('legal-modal-body').innerHTML = body[type] || '';
  document.getElementById('legal-modal').classList.remove('hidden');
}

function closeLegalModal() { document.getElementById('legal-modal')?.classList.add('hidden'); }

function renderClickableKorean(text) {
  const tokens = String(text || '').split(/(\s+)/);
  return tokens.map(tok => {
    if (!tok.trim()) return tok;
    const clean = tok.replace(/[.,?!~"'()]/g, '');
    if (!clean) return escapeHtml(tok);
    const enc = encodeURIComponent(clean);
    return `<span role="button" tabindex="0" onclick="event.stopPropagation(); openWordLookup(decodeURIComponent('${enc}'))" class="cursor-pointer rounded px-0.5 -mx-0.5 hover:bg-bora-100 hover:text-bora-700 active:bg-bora-200 underline decoration-dotted decoration-bora-300 underline-offset-4 transition-colors">${escapeHtml(tok)}</span>`;
  }).join('');
}

function lookupWordData(rawKo) {
  const clean = String(rawKo || '').replace(/[.,?!~"'()]/g, '').trim();
  if (!clean) return null;
  if (BASE_FORM_MAP[clean]) {
    const bf = BASE_FORM_MAP[clean];
    return { word_id: 'wl_' + bf.ko, ko: `${bf.ko} (← ${clean})`, roman: bf.roman, en: bf.en, es: bf.es, cat: 'Base Form' };
  }
  const stripped = clean.replace(/(은|는|이|가|을|를|에|에서|으로|로|도|만|요|세요|주세요)$/, '');
  if (stripped && stripped !== clean && BASE_FORM_MAP[stripped]) {
    const bf = BASE_FORM_MAP[stripped];
    return { word_id: 'wl_' + bf.ko, ko: `${bf.ko} (← ${clean})`, roman: bf.roman, en: bf.en, es: bf.es, cat: 'Base Form' };
  }
  let hit = CORE_WORDS.find(w => w.ko === clean || (stripped && w.ko === stripped));
  if (hit) return hit;
  hit = CORE_WORDS.find(w => clean.startsWith(w.ko) && w.ko.length >= 2);
  if (hit) return hit;
  return { word_id: 'wl_' + clean, ko: clean, roman: 'Korean word', en: 'Tap Listen to hear pronunciation', es: 'Toca Escuchar para oír la pronunciación', cat: 'Phrase' };
}

function openWordLookup(rawKo) {
  const w = lookupWordData(rawKo);
  if (!w) return;
  currentLookupWord = w;
  document.getElementById('wl-cat').textContent = w.cat || 'Word';
  document.getElementById('wl-ko').textContent = w.ko;
  document.getElementById('wl-roman').textContent = w.roman || '';
  document.getElementById('wl-meaning').textContent = state.lang === 'es' ? (w.es || w.en) : w.en;
  document.getElementById('word-lookup-modal').classList.remove('hidden');
  speakText(w.ko, 0.9);
}

function closeWordLookup() { document.getElementById('word-lookup-modal')?.classList.add('hidden'); }
function speakLookupWord() { if (currentLookupWord) speakText(currentLookupWord.ko, 0.85); }
function saveLookupWordToSrs() {
  if (!currentLookupWord) return;
  if (CORE_WORDS.some(w => w.word_id === currentLookupWord.word_id)) {
    addToWordbook(currentLookupWord.word_id, false);
    showToast(`Saved "${currentLookupWord.ko}" to SRS!`);
  } else {
    showToast('Saved to practice notes!');
  }
  playCorrectSfx();
  closeWordLookup();
}

// ----------------------------------------------------------------------------
// 15. Bootstrap
// ----------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', async () => {
  await loadAppContent();
  loadState();
  applyI18n();
  updateStatsUI();
  initHangulBuilder();
  initCanvas();
  initWordSwipe();
  syncAllSheets(true);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    reconcileStreak();
    updateStatsUI();
  }
});
