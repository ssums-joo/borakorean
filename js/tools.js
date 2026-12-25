/* ============================================================
 * 한글 음절 조합기 (쌍자음 · 이중모음 · 받침) & 쓰기 패드
 * ============================================================ */
const CHO_ALL = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const CHO_ROM = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
const JUNG_ALL = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];
const JUNG_ROM = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
const JONG_LIST = [
  { ch: '', idx: 0, rom: '', label: 'None', tip: '' },
  { ch: 'ㄱ', idx: 1, rom: 'k', label: 'ㄱ (k)', tip: 'Sound [k] at end of syllable (e.g. 먹, 국).' },
  { ch: 'ㄴ', idx: 4, rom: 'n', label: 'ㄴ (n)', tip: 'Sound [n] (e.g. 한, 잔, 반).' },
  { ch: 'ㄷ', idx: 7, rom: 't', label: 'ㄷ (t)', tip: 'Sound [t] stopped at teeth (e.g. 받, 듣).' },
  { ch: 'ㄹ', idx: 8, rom: 'l', label: 'ㄹ (l)', tip: 'Sound [l] tongue tip up (e.g. 물, 잘, 말).' },
  { ch: 'ㅁ', idx: 16, rom: 'm', label: 'ㅁ (m)', tip: 'Sound [m] lips closed (e.g. 감, 삼, 텀).' },
  { ch: 'ㅂ', idx: 17, rom: 'p', label: 'ㅂ (p)', tip: 'Sound [p] lips closed (e.g. 밥, 입, 집).' },
  { ch: 'ㅅ', idx: 19, rom: 't', label: 'ㅅ (t)', tip: 'Sound [t] when final! (e.g. 맛 → mat, 옷 → ot).' },
  { ch: 'ㅇ', idx: 21, rom: 'ng', label: 'ㅇ (ng)', tip: 'Sound [ng] like "sing" (e.g. 빵, 궁, 장).' },
  { ch: 'ㅆ', idx: 20, rom: 't', label: 'ㅆ (t)', tip: 'Sound [t] before consonants (e.g. 있, 없).' }
];
const CHO_BASIC = ['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const CHO_DOUBLE = ['ㄲ','ㄸ','ㅃ','ㅆ','ㅉ'];
const JUNG_BASIC = ['ㅏ','ㅑ','ㅓ','ㅕ','ㅗ','ㅛ','ㅜ','ㅠ','ㅡ','ㅣ'];
const JUNG_COMPOUND = ['ㅐ','ㅒ','ㅔ','ㅖ','ㅘ','ㅙ','ㅚ','ㅝ','ㅞ','ㅟ','ㅢ'];
const HANGUL_PRESETS = [
  { ch: '한', cho: 'ㅎ', jung: 'ㅏ', jong: 'ㄴ', note: '한 (Korea)' },
  { ch: '잔', cho: 'ㅈ', jung: 'ㅏ', jong: 'ㄴ', note: '잔 (cup)' },
  { ch: '빵', cho: 'ㅃ', jung: 'ㅏ', jong: 'ㅇ', note: '빵 (bread)' },
  { ch: '떡', cho: 'ㄸ', jung: 'ㅓ', jong: 'ㄱ', note: '떡 (tteok)' },
  { ch: '밥', cho: 'ㅂ', jung: 'ㅏ', jong: 'ㅂ', note: '밥 (rice)' },
  { ch: '맛', cho: 'ㅁ', jung: 'ㅏ', jong: 'ㅅ', note: '맛 (taste)' },
  { ch: '있', cho: 'ㅇ', jung: 'ㅣ', jong: 'ㅆ', note: '있 (have)' },
  { ch: '돼', cho: 'ㄷ', jung: 'ㅙ', jong: '', note: '돼 (okay)' },
  { ch: '궁', cho: 'ㄱ', jung: 'ㅜ', jong: 'ㅇ', note: '궁 (palace)' },
  { ch: '물', cho: 'ㅁ', jung: 'ㅜ', jong: 'ㄹ', note: '물 (water)' }
];

let selChoGroup = 'basic', selJungGroup = 'basic', selCho = 0, selJung = 0, selJongObj = JONG_LIST[0];

function setConsonantGroup(group) {
  selChoGroup = group;
  document.getElementById('cg-basic').className = group === 'basic'
    ? 'px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-white text-bora-700 shadow-sm transition-all'
    : 'px-2 py-0.5 rounded-md text-[10px] font-extrabold text-slate-500 transition-all';
  document.getElementById('cg-double').className = group === 'double'
    ? 'px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-white text-bora-700 shadow-sm transition-all'
    : 'px-2 py-0.5 rounded-md text-[10px] font-extrabold text-slate-500 transition-all';
  renderHangulLab();
}

function setVowelGroup(group) {
  selJungGroup = group;
  document.getElementById('vg-basic').className = group === 'basic'
    ? 'px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-white text-purple-700 shadow-sm transition-all'
    : 'px-2 py-0.5 rounded-md text-[10px] font-extrabold text-slate-500 transition-all';
  document.getElementById('vg-compound').className = group === 'compound'
    ? 'px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-white text-purple-700 shadow-sm transition-all'
    : 'px-2 py-0.5 rounded-md text-[10px] font-extrabold text-slate-500 transition-all';
  renderHangulLab();
}

function applyHangulPreset(ch) {
  const p = HANGUL_PRESETS.find(x => x.ch === ch);
  if (!p) return;
  selCho = CHO_ALL.indexOf(p.cho);
  selJung = JUNG_ALL.indexOf(p.jung);
  selJongObj = JONG_LIST.find(x => x.ch === p.jong) || JONG_LIST[0];
  setConsonantGroup(CHO_DOUBLE.includes(p.cho) ? 'double' : 'basic');
  setVowelGroup(JUNG_COMPOUND.includes(p.jung) ? 'compound' : 'basic');
  renderHangulLab();
  speakText(p.ch);
}

function renderHangulLab() {
  const presetsEl = document.getElementById('hangul-presets');
  if (presetsEl) {
    presetsEl.innerHTML = HANGUL_PRESETS.map(p => {
      const active = String.fromCharCode(0xAC00 + (selCho * 21 + selJung) * 28 + selJongObj.idx) === p.ch;
      return `<button onclick="applyHangulPreset('${p.ch}')" class="px-2.5 py-1 rounded-xl text-[11px] font-extrabold shrink-0 border transition-all ${active ? 'bg-bora-600 text-white border-bora-600' : 'bg-white text-slate-700 border-bora-100 hover:bg-bora-50'}">${escapeHtml(p.note)}</button>`;
    }).join('');
  }

  const choList = selChoGroup === 'double' ? CHO_DOUBLE : CHO_BASIC;
  const cBox = document.getElementById('hangul-consonants');
  if (cBox) {
    cBox.className = selChoGroup === 'double' ? 'grid grid-cols-5 gap-1.5' : 'grid grid-cols-7 gap-1.5';
    cBox.innerHTML = choList.map(c => {
      const idx = CHO_ALL.indexOf(c);
      return `<button onclick="selCho=${idx}; renderHangulLab(); speakText(document.getElementById('hangul-result').textContent);" class="py-2 rounded-xl text-sm font-black ${selCho === idx ? 'bg-bora-600 text-white shadow-sm' : 'bg-slate-50 text-slate-700 hover:bg-bora-50'}">${c}</button>`;
    }).join('');
  }

  const jungList = selJungGroup === 'compound' ? JUNG_COMPOUND : JUNG_BASIC;
  const vBox = document.getElementById('hangul-vowels');
  if (vBox) {
    vBox.className = selJungGroup === 'compound' ? 'grid grid-cols-6 gap-1.5' : 'grid grid-cols-5 gap-1.5';
    vBox.innerHTML = jungList.map(v => {
      const idx = JUNG_ALL.indexOf(v);
      return `<button onclick="selJung=${idx}; renderHangulLab(); speakText(document.getElementById('hangul-result').textContent);" class="py-2 rounded-xl text-sm font-black ${selJung === idx ? 'bg-purple-600 text-white shadow-sm' : 'bg-slate-50 text-slate-700 hover:bg-purple-50'}">${v}</button>`;
    }).join('');
  }

  const bBox = document.getElementById('hangul-batchims');
  if (bBox) {
    bBox.innerHTML = JONG_LIST.map(j => {
      const active = selJongObj.idx === j.idx;
      return `<button onclick="selJongObj=JONG_LIST.find(x=>x.idx===${j.idx}); renderHangulLab(); speakText(document.getElementById('hangul-result').textContent);" class="py-1.5 px-1 rounded-xl text-[11px] font-black transition-all ${active ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-50 text-slate-700 hover:bg-emerald-50'}">${escapeHtml(j.label)}</button>`;
    }).join('');
  }

  const syllable = String.fromCharCode(0xAC00 + (selCho * 21 + selJung) * 28 + selJongObj.idx);
  const resEl = document.getElementById('hangul-result');
  const romEl = document.getElementById('hangul-roman');
  const formEl = document.getElementById('hangul-formula');
  if (resEl) resEl.textContent = syllable;
  if (romEl) romEl.textContent = (CHO_ROM[selCho] || '') + (JUNG_ROM[selJung] || '') + (selJongObj.rom || '');
  if (formEl) formEl.textContent = selJongObj.ch ? `${CHO_ALL[selCho]} + ${JUNG_ALL[selJung]} + ${selJongObj.ch}` : `${CHO_ALL[selCho]} + ${JUNG_ALL[selJung]}`;

  const tipEl = document.getElementById('hangul-batchim-tip');
  if (tipEl) {
    if (selJongObj.tip) {
      tipEl.textContent = `💡 Batchim Tip: ${selJongObj.tip}`;
      tipEl.classList.remove('hidden');
    } else {
      tipEl.classList.add('hidden');
    }
  }
  const guide = document.getElementById('hangul-trace-guide');
  if (guide) guide.textContent = traceModeOn ? syllable : '';
}

function toggleTraceMode() {
  traceModeOn = !traceModeOn;
  const btn = document.getElementById('trace-mode-btn');
  if (btn) {
    btn.textContent = traceModeOn ? 'Trace: ON' : 'Trace: OFF';
    btn.className = traceModeOn
      ? 'text-[10px] font-extrabold px-2 py-1 rounded-lg bg-bora-100 text-bora-700'
      : 'text-[10px] font-extrabold px-2 py-1 rounded-lg bg-slate-100 text-slate-500';
  }
  renderHangulLab();
}

// 한글 쓰기 캔버스 초기화 및 이벤트 바인딩
const hangulCanvas = document.getElementById('hangul-canvas');
const hangulCtx = hangulCanvas ? hangulCanvas.getContext('2d') : null;
let isDrawing = false;

function resizeCanvas() {
  if (!hangulCanvas || !hangulCtx) return;
  const rect = hangulCanvas.parentElement.getBoundingClientRect();
  if (!rect.width) return;
  hangulCanvas.width = rect.width;
  hangulCanvas.height = rect.height;
  hangulCtx.lineWidth = 6;
  hangulCtx.lineCap = 'round';
  hangulCtx.strokeStyle = '#7c3aed';
}

function clearCanvas() {
  if (!hangulCanvas || !hangulCtx) return;
  hangulCtx.clearRect(0, 0, hangulCanvas.width, hangulCanvas.height);
}

function getCanvasPos(e) {
  const r = hangulCanvas.getBoundingClientRect();
  const pt = e.touches ? e.touches[0] : e;
  return { x: pt.clientX - r.left, y: pt.clientY - r.top };
}

if (hangulCanvas && hangulCtx) {
  hangulCanvas.addEventListener('mousedown', e => { isDrawing = true; const p = getCanvasPos(e); hangulCtx.beginPath(); hangulCtx.moveTo(p.x, p.y); });
  hangulCanvas.addEventListener('mousemove', e => { if (!isDrawing) return; const p = getCanvasPos(e); hangulCtx.lineTo(p.x, p.y); hangulCtx.stroke(); });
  window.addEventListener('mouseup', () => { isDrawing = false; });
  hangulCanvas.addEventListener('touchstart', e => { e.preventDefault(); isDrawing = true; const p = getCanvasPos(e); hangulCtx.beginPath(); hangulCtx.moveTo(p.x, p.y); }, { passive: false });
  hangulCanvas.addEventListener('touchmove', e => { e.preventDefault(); if (!isDrawing) return; const p = getCanvasPos(e); hangulCtx.lineTo(p.x, p.y); hangulCtx.stroke(); }, { passive: false });
  hangulCanvas.addEventListener('touchend', () => { isDrawing = false; });
  window.addEventListener('resize', resizeCanvas);
}

/* ============================================================
 * 단어 스와이프 덱 & SRS 복습 단어장
 * ============================================================ */
function getFilteredWords() {
  return wordCatFilter === 'All' ? CORE_WORDS : CORE_WORDS.filter(w => w.cat === wordCatFilter);
}

function renderWordCatChips() {
  const box = document.getElementById('word-cat-chips');
  if (!box) return;
  const cats = ['All', ...new Set(CORE_WORDS.map(w => w.cat))];
  box.innerHTML = cats.map(c => `<button onclick="setWordCatFilter('${escapeJsStr(c)}')" class="px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 border transition-all ${wordCatFilter === c ? 'bg-bora-600 text-white border-bora-600' : 'bg-white text-slate-600 border-bora-100 hover:bg-bora-50'}">${escapeHtml(c)}</button>`).join('');
}

function setWordCatFilter(cat) {
  wordCatFilter = cat;
  state.wordCardIdx = 0;
  wordCardFlipped = false;
  renderWordCatChips();
  renderWordCard();
}

function switchWordSubTab(sub) {
  const isDeck = sub === 'deck';
  document.getElementById('word-deck-view')?.classList.toggle('hidden', !isDeck);
  document.getElementById('word-srs-view')?.classList.toggle('hidden', isDeck);
  document.getElementById('ws-tab-deck').className = isDeck ? 'flex-1 py-2 rounded-xl text-xs font-extrabold bg-bora-600 text-white' : 'flex-1 py-2 rounded-xl text-xs font-extrabold text-slate-500';
  document.getElementById('ws-tab-srs').className = !isDeck ? 'flex-1 py-2 rounded-xl text-xs font-extrabold bg-bora-600 text-white' : 'flex-1 py-2 rounded-xl text-xs font-extrabold text-slate-500';
  if (!isDeck) renderWordbook();
}

function renderWordCard() {
  const deck = getFilteredWords();
  if (!deck.length) return;
  const idx = Math.max(0, Math.min(state.wordCardIdx, deck.length - 1));
  state.wordCardIdx = idx;
  const w = deck[idx];
  if (!state.wordTodaySeen.includes(w.word_id)) {
    state.wordTodaySeen.push(w.word_id);
    saveState();
  }
  document.getElementById('wc-category').textContent = w.cat;
  document.getElementById('wc-today-seen').textContent = state.wordTodaySeen.length;
  document.getElementById('wc-index').textContent = idx + 1;
  document.getElementById('wc-total').textContent = deck.length;
  document.getElementById('wc-ko').textContent = w.ko;
  document.getElementById('wc-roman').textContent = state.showRoman ? w.roman : '';
  document.getElementById('wc-meaning').textContent = w[state.lang] || w.en;
  document.getElementById('wc-meaning').classList.toggle('hidden', !wordCardFlipped);
  document.getElementById('wc-hint').classList.toggle('hidden', wordCardFlipped);
}

function flipWordCard() {
  if (Date.now() - lastWordSwipeTime < 250) return;
  wordCardFlipped = !wordCardFlipped;
  renderWordCard();
}

function nextWordCard() {
  const deck = getFilteredWords();
  if (!deck.length) return;
  state.wordCardIdx = (state.wordCardIdx + 1) % deck.length;
  wordCardFlipped = false;
  saveState();
  renderWordCard();
}

function prevWordCard() {
  const deck = getFilteredWords();
  if (!deck.length) return;
  state.wordCardIdx = (state.wordCardIdx - 1 + deck.length) % deck.length;
  wordCardFlipped = false;
  saveState();
  renderWordCard();
}

function speakCurrentWord() {
  const w = getFilteredWords()[state.wordCardIdx];
  if (w) playAudioOrTts(w.audio_url || '', w.ko, 1);
}

function addCurrentWordToSrs() {
  const w = getFilteredWords()[state.wordCardIdx];
  if (!w) return;
  upsertWordbook(w.ko, w.roman, w.en, w.es, w.word_id, w.audio_url || '', w.vi || '', w.id || '');
  showToast('Added to SRS Review!');
}

// 단어 카드 터치 스와이프
const wordSwipeCard = document.getElementById('word-swipe-card');
if (wordSwipeCard) {
  let touchStartX = 0, touchStartY = 0;
  wordSwipeCard.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  wordSwipeCard.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      lastWordSwipeTime = Date.now();
      if (dx < 0) nextWordCard();
      else prevWordCard();
    }
  }, { passive: true });
}

function upsertWordbook(ko, roman, en, es, refId = '', audioUrl = '', vi = '', idMeaning = '') {
  const existing = state.wordbook.find(w => w.korean === ko);
  if (existing) {
    existing.stage = 0;
    existing.dueDate = getTodayStr();
    if (audioUrl && !existing.audio_url) existing.audio_url = audioUrl;
    if (vi && !existing.vi) existing.vi = vi;
    if (idMeaning && !existing.idMeaning) existing.idMeaning = idMeaning;
  } else {
    state.wordbook.unshift({
      id: 'wb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      refId, korean: ko, roman, en, es, vi: vi || '', idMeaning: idMeaning || '', audio_url: audioUrl || '',
      stage: 0, dueDate: getTodayStr()
    });
  }
  saveState();
  renderStats();
  renderWordbook();
}

function toggleBookmarkCurrent() {
  if (!activeQuizLesson) return;
  const exists = state.wordbook.some(w => w.korean === activeQuizLesson.korean);
  if (exists) {
    state.wordbook = state.wordbook.filter(w => w.korean !== activeQuizLesson.korean);
    showToast('Removed from SRS Wordbook.');
  } else {
    upsertWordbook(
      activeQuizLesson.korean, activeQuizLesson.roman,
      activeQuizLesson.meaning.en, activeQuizLesson.meaning.es,
      activeQuizLesson.id, activeQuizLesson.audio_url,
      activeQuizLesson.meaning.vi || '', activeQuizLesson.meaning.id || ''
    );
    showToast('Saved to SRS Wordbook!');
  }
  saveState();
  updateBookmarkIcon();
}

function updateBookmarkIcon() {
  if (!activeQuizLesson) return;
  const exists = state.wordbook.some(w => w.korean === activeQuizLesson.korean);
  document.getElementById('quiz-bookmark-btn').innerHTML = exists
    ? '<i class="fa-solid fa-bookmark text-bora-600 text-sm"></i>'
    : '<i class="fa-regular fa-bookmark text-slate-400 text-sm"></i>';
}

function setWordbookFilter(f) {
  wordbookFilter = f;
  document.getElementById('wb-filter-all').className = f === 'all' ? 'flex-1 py-1.5 rounded-lg text-[11px] font-bold bg-bora-600 text-white' : 'flex-1 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-600';
  document.getElementById('wb-filter-due').className = f === 'due' ? 'flex-1 py-1.5 rounded-lg text-[11px] font-bold bg-bora-600 text-white' : 'flex-1 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-600';
  renderWordbook();
}

function revealSrs(id) {
  revealedSrsIds.add(id);
  renderWordbook();
}

function gradeSrsItem(id, ok) {
  const item = state.wordbook.find(w => w.id === id);
  if (!item) return;
  if (ok) {
    playSfx('ok');
    item.stage = Math.min(SRS_INTERVALS.length - 1, (item.stage || 0) + 1);
    item.dueDate = addDaysStr(SRS_INTERVALS[item.stage]);
    awardXp(5);
  } else {
    playSfx('err');
    item.stage = 0;
    item.dueDate = getTodayStr();
  }
  revealedSrsIds.delete(id);
  saveState();
  renderWordbook();
}

function renderWordbook() {
  const today = getTodayStr();
  const list = wordbookFilter === 'due' ? state.wordbook.filter(w => w.dueDate <= today) : state.wordbook;
  document.getElementById('wordbook-count').textContent = list.length;
  document.getElementById('srs-tab-count').textContent = state.wordbook.length;
  const box = document.getElementById('wordbook-list');
  const dict = getDict();
  if (!list.length) {
    box.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">${escapeHtml(dict.noSrsItems || 'No items here yet.')}</div>`;
    return;
  }
  box.innerHTML = list.map(w => {
    const revealed = revealedSrsIds.has(w.id);
    const safeId = escapeJsStr(w.id), safeKo = escapeJsStr(w.korean), safeUrl = escapeJsStr(w.audio_url || '');
    const meaningText = state.lang === 'id' ? (w.idMeaning || w.en) : (w[state.lang] || w.en);
    return `
      <div class="p-3 rounded-2xl border border-bora-100 bg-bora-50/40 space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <p class="text-sm font-black text-slate-900">${escapeHtml(w.korean)}</p>
            ${state.showRoman ? `<p class="text-[10px] font-semibold text-bora-600">${escapeHtml(w.roman)}</p>` : ''}
            ${revealed ? `<p class="text-xs font-bold text-slate-700 mt-1">${escapeHtml(meaningText)}</p>` : ''}
          </div>
          <button onclick="playAudioOrTts('${safeUrl}', '${safeKo}', 1)" class="w-8 h-8 rounded-xl bg-white text-bora-600 border border-bora-100 flex items-center justify-center shrink-0"><i class="fa-solid fa-volume-high text-xs"></i></button>
        </div>
        <div class="flex items-center justify-between text-[10px] text-slate-400">
          <span>Stage ${Number(w.stage) || 0} · Due ${escapeHtml(w.dueDate)}</span>
          ${!revealed
            ? `<button onclick="revealSrs('${safeId}')" class="px-2.5 py-1 rounded-lg bg-bora-600 text-white font-bold">${escapeHtml(dict.btnReveal || 'Reveal')}</button>`
            : `<div class="flex gap-1"><button onclick="gradeSrsItem('${safeId}', false)" class="px-2 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold">${escapeHtml(dict.btnAgain || 'Again')}</button><button onclick="gradeSrsItem('${safeId}', true)" class="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-700 font-bold">${escapeHtml(dict.btnGood || 'Good')}</button></div>`}
        </div>
      </div>`;
  }).join('');
}

/* ============================================================
 * 스피킹 & 리스닝 스튜디오 (STT 미지원·거부 시 자가 체크 대체 UI 포함)
 * ============================================================ */
const SPEAK_FALLBACK_I18N = {
  en: {
    btn: 'I said it out loud ✓',
    done: '✓ Practiced out loud!',
    hint: 'No mic or browser unsupported? Listen & say it aloud, then check:',
    toastNew: '🗣️ Great speaking practice! +5 XP',
    toastAgain: '🗣️ Practiced out loud! (XP already earned today)'
  },
  es: {
    btn: '¡Lo repetí en voz alta! ✓',
    done: '✓ ¡Practicado en voz alta!',
    hint: '¿Sin micrófono? Escucha, repítelo en voz alta y marca:',
    toastNew: '🗣️ ¡Buena práctica oral! +5 XP',
    toastAgain: '🗣️ ¡Practicado! (XP de hoy ya obtenido)'
  },
  vi: {
    btn: 'Tôi đã đọc to theo! ✓',
    done: '✓ Đã luyện đọc to!',
    hint: 'Không có mic? Hãy nghe, đọc to theo rồi bấm xác nhận:',
    toastNew: '🗣️ Luyện nói tuyệt vời! +5 XP',
    toastAgain: '🗣️ Đã luyện đọc to! (Đã nhận XP hôm nay)'
  },
  id: {
    btn: 'Sudah saya ucapkan! ✓',
    done: '✓ Sudah berlatih bicara!',
    hint: 'Mikrofon tidak tersedia? Dengarkan, ucapkan keras-keras, lalu centang:',
    toastNew: '🗣️ Latihan bicara bagus! +5 XP',
    toastAgain: '🗣️ Sudah berlatih! (XP hari ini sudah didapat)'
  }
};

function getSpeakFallbackCopy() {
  return SPEAK_FALLBACK_I18N[state.lang] || SPEAK_FALLBACK_I18N.en;
}

function setStudioMode(mode) {
  studioMode = mode;
  stopPlayAll();
  stopSpeechMatch();
  const sBtn = document.getElementById('studio-mode-speak');
  const lBtn = document.getElementById('studio-mode-listen');
  if (sBtn && lBtn) {
    sBtn.className = mode === 'speak' ? 'flex-1 py-1.5 rounded-lg text-[11px] font-extrabold bg-white text-bora-700 shadow-sm transition-all' : 'flex-1 py-1.5 rounded-lg text-[11px] font-extrabold text-slate-500 transition-all';
    lBtn.className = mode === 'listen' ? 'flex-1 py-1.5 rounded-lg text-[11px] font-extrabold bg-white text-purple-700 shadow-sm transition-all' : 'flex-1 py-1.5 rounded-lg text-[11px] font-extrabold text-slate-500 transition-all';
  }
  renderSpeakingList();
}

function setListenRate(rate) {
  studioListenRate = rate;
  document.querySelectorAll('.listen-rate-btn').forEach(btn => {
    btn.className = Number(btn.dataset.rate) === Number(rate)
      ? 'listen-rate-btn px-2 py-1 rounded-lg text-[10px] font-extrabold bg-bora-600 text-white shadow-sm transition-all'
      : 'listen-rate-btn px-2 py-1 rounded-lg text-[10px] font-extrabold text-slate-600 transition-all';
  });
}

function updatePlayAllButton() {
  const btn = document.getElementById('play-all-btn');
  if (!btn) return;
  const dict = getDict();
  if (isPlayingAll) {
    btn.className = 'px-3 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-extrabold flex items-center gap-1.5 shadow-sm';
    btn.innerHTML = `<i class="fa-solid fa-stop text-[10px]"></i><span>${escapeHtml(dict.btnStop || 'Stop')}</span>`;
  } else {
    btn.className = 'px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-extrabold flex items-center gap-1.5 shadow-sm';
    btn.innerHTML = `<i class="fa-solid fa-play text-[10px]"></i><span>${escapeHtml(dict.btnPlayAll || 'Play All')}</span>`;
  }
}

function stopPlayAll() {
  isPlayingAll = false;
  clearTimeout(playAllTimer);
  playAllTimer = null;
  stopAudioPlayback();
  updatePlayAllButton();
}

function togglePlayAllTrack() {
  if (isPlayingAll) { stopPlayAll(); return; }
  stopSpeechMatch();
  const cat = lessonsData[state.category] || lessonsData.cafe;
  const list = cat?.lessons || [];
  if (!list.length) return;
  isPlayingAll = true;
  updatePlayAllButton();
  let idx = 0;
  const playNext = () => {
    if (!isPlayingAll || idx >= list.length) { stopPlayAll(); return; }
    const cardEl = document.getElementById(`studio-card-${idx}`);
    if (cardEl) {
      document.querySelectorAll('.studio-card').forEach(c => c.classList.remove('ring-2', 'ring-bora-500'));
      cardEl.classList.add('ring-2', 'ring-bora-500');
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    playLessonAudio(list[idx], studioListenRate, () => {
      if (!isPlayingAll) return;
      idx += 1;
      playAllTimer = setTimeout(playNext, 650);
    });
  };
  playNext();
}

function toggleListenReveal(idx) {
  document.getElementById(`lr-ko-${idx}`)?.classList.remove('hidden');
  document.getElementById(`lr-rm-${idx}`)?.classList.remove('hidden');
  document.getElementById(`lr-mean-${idx}`)?.classList.remove('hidden');
}

function completeSpeakingSelfCheck(idx, lessonId, target) {
  playSfx('ok');
  const copy = getSpeakFallbackCopy();
  const key = lessonId || target;
  const resEl = document.getElementById(`sp-res-${idx}`);
  if (resEl) {
    resEl.className = 'text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl px-3 py-2';
    resEl.textContent = copy.done;
    resEl.classList.remove('hidden');
  }
  if (!state.speakingXpIds.includes(key)) {
    state.speakingXpIds.push(key);
    awardXp(5);
    showToast(copy.toastNew);
  } else {
    showToast(copy.toastAgain);
  }
  const fbBtn = document.getElementById(`self-chk-btn-${idx}`);
  if (fbBtn) {
    fbBtn.className = 'flex-1 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-extrabold transition-all';
    fbBtn.textContent = copy.done;
  }
}

function renderSpeakingList() {
  const cat = lessonsData[state.category] || lessonsData.cafe;
  const box = document.getElementById('speaking-list');
  if (!cat || !box) return;
  const dict = getDict();
  const hasSpeechRec = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const fbCopy = getSpeakFallbackCopy();

  box.innerHTML = cat.lessons.map((l, i) => {
    const safeId = escapeJsStr(l.id), safeKo = escapeJsStr(l.korean);
    const doneToday = state.speakingXpIds.includes(l.id);
    if (studioMode === 'listen') {
      return `
        <div id="studio-card-${i}" class="studio-card bg-white rounded-2xl p-3.5 border border-purple-100 shadow-sm space-y-2.5 transition-all">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">Track ${i + 1}</span>
            <div class="flex gap-1.5">
              <button onclick="playLessonById('${safeId}', studioListenRate)" class="px-3 py-1 rounded-xl bg-bora-600 text-white text-[11px] font-extrabold"><i class="fa-solid fa-play mr-1"></i>${studioListenRate}x</button>
              <button onclick="playLessonById('${safeId}', 0.65)" class="px-2.5 py-1 rounded-xl bg-purple-100 text-purple-700 text-[11px] font-extrabold">🐢 0.65x</button>
            </div>
          </div>
          <div class="bg-bora-50/60 rounded-xl p-3 text-center space-y-1">
            <p id="lr-ko-${i}" class="hidden text-sm font-black text-slate-900">${escapeHtml(l.korean)}</p>
            <p id="lr-rm-${i}" class="hidden text-[10px] font-semibold text-bora-600">${escapeHtml(l.roman)}</p>
            <p id="lr-mean-${i}" class="hidden text-[11px] font-bold text-slate-600">${escapeHtml(l.meaning[state.lang] || l.meaning.en)}</p>
            <button onclick="toggleListenReveal(${i})" class="px-3 py-1.5 rounded-lg bg-white border border-bora-200 text-bora-700 text-[11px] font-extrabold">${escapeHtml(dict.btnShowAnswer || 'Show Answer')}</button>
          </div>
        </div>`;
    }
    return `
      <div id="studio-card-${i}" class="studio-card bg-white rounded-2xl p-3.5 border border-bora-100 shadow-sm space-y-2.5 transition-all">
        <div>
          <p class="text-sm font-black text-slate-900">${escapeHtml(l.korean)}</p>
          ${state.showRoman ? `<p class="text-[10px] font-semibold text-bora-600">${escapeHtml(l.roman)}</p>` : ''}
          <p class="text-[11px] text-slate-500">${escapeHtml(l.meaning[state.lang] || l.meaning.en)}</p>
        </div>
        <div class="flex gap-1.5">
          <button onclick="playLessonById('${safeId}', 1)" class="px-3 py-1.5 rounded-xl bg-bora-50 text-bora-700 text-[11px] font-extrabold">1.0x</button>
          <button onclick="playLessonById('${safeId}', 0.85)" class="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-extrabold">0.85x</button>
          <button onclick="playLessonById('${safeId}', 0.65)" class="px-2.5 py-1.5 rounded-xl bg-purple-100 text-purple-700 text-[11px] font-extrabold">🐢 0.65x</button>
          ${hasSpeechRec
            ? `<button id="mic-btn-${i}" onclick="startSpeechMatch(${i}, '${safeKo}', '${safeId}')" class="mic-check-btn flex-1 py-1.5 rounded-xl bg-bora-600 text-white text-[11px] font-extrabold"><i class="fa-solid fa-microphone mr-1"></i>${escapeHtml(dict.btnCheckMatch || 'Check Match')}</button>`
            : `<button id="self-chk-btn-${i}" onclick="completeSpeakingSelfCheck(${i}, '${safeId}', '${safeKo}')" class="flex-1 py-1.5 rounded-xl ${doneToday ? 'bg-emerald-600' : 'bg-bora-600'} text-white text-[11px] font-extrabold transition-all">${escapeHtml(doneToday ? fbCopy.done : fbCopy.btn)}</button>`}
        </div>
        <div id="sp-res-${i}" class="hidden text-[11px] font-semibold bg-slate-50 rounded-xl px-3 py-2 space-y-1.5"></div>
      </div>`;
  }).join('');
}

function stopSpeechMatch() {
  if (activeRecognition) {
    try { activeRecognition.onend = null; activeRecognition.onerror = null; activeRecognition.abort(); } catch (e) {}
    activeRecognition = null;
  }
  if (activeListeningIdx >= 0) {
    const prevBtn = document.getElementById(`mic-btn-${activeListeningIdx}`);
    if (prevBtn) {
      prevBtn.className = 'mic-check-btn flex-1 py-1.5 rounded-xl bg-bora-600 text-white text-[11px] font-extrabold';
      prevBtn.innerHTML = `<i class="fa-solid fa-microphone mr-1"></i>${escapeHtml(getDict().btnCheckMatch || 'Check Match')}`;
    }
    activeListeningIdx = -1;
  }
}

function showSpeakingFallbackBox(idx, lessonId, target) {
  const resEl = document.getElementById(`sp-res-${idx}`);
  if (!resEl) return;
  const copy = getSpeakFallbackCopy();
  const safeId = escapeJsStr(lessonId || '');
  const safeKo = escapeJsStr(target || '');
  resEl.className = 'text-[11px] font-semibold bg-amber-50/90 border border-amber-200 text-amber-900 rounded-xl px-3 py-2.5 space-y-2';
  resEl.innerHTML = `
    <p class="leading-snug">${escapeHtml(copy.hint)}</p>
    <button type="button" id="self-chk-btn-${idx}" onclick="completeSpeakingSelfCheck(${idx}, '${safeId}', '${safeKo}')" class="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shadow-sm transition-all">
      ${escapeHtml(copy.btn)}
    </button>`;
  resEl.classList.remove('hidden');
}

function startSpeechMatch(idx, target, lessonId = '') {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const resEl = document.getElementById(`sp-res-${idx}`);
  if (!SR) {
    showSpeakingFallbackBox(idx, lessonId, target);
    return;
  }
  if (activeListeningIdx === idx) { stopSpeechMatch(); return; }
  stopPlayAll();
  stopSpeechMatch();
  activeListeningIdx = idx;
  const btn = document.getElementById(`mic-btn-${idx}`);
  if (btn) {
    btn.className = 'mic-check-btn flex-1 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-extrabold animate-pulse';
    btn.innerHTML = '<i class="fa-solid fa-circle-dot mr-1"></i>Listening...';
  }
  const rec = new SR();
  activeRecognition = rec;
  rec.lang = 'ko-KR';
  rec.interimResults = false;
  resEl.className = 'text-[11px] font-semibold bg-slate-50 text-slate-700 rounded-xl px-3 py-2';
  resEl.classList.remove('hidden');
  resEl.textContent = '🎤 Listening...';
  rec.onresult = e => {
    const heard = e.results[0][0].transcript || '';
    const a = target.replace(/[\s.,!?]/g, '');
    const b = heard.replace(/[\s.,!?]/g, '');
    let hits = 0;
    for (const ch of a) if (b.includes(ch)) hits++;
    const pct = Math.min(100, Math.round((hits / Math.max(1, a.length)) * 100));
    resEl.textContent = `Heard: "${heard}" · Match: ${pct}%`;
    if (pct >= 70) {
      playSfx('ok');
      const key = lessonId || target;
      if (!state.speakingXpIds.includes(key)) {
        state.speakingXpIds.push(key);
        awardXp(5);
        showToast('🎙️ Great Match! +5 XP');
      } else {
        showToast('🎙️ Great Match! (XP already earned today)');
      }
    } else {
      playSfx('err');
    }
  };
  rec.onerror = () => {
    stopSpeechMatch();
    showSpeakingFallbackBox(idx, lessonId, target);
  };
  rec.onend = () => stopSpeechMatch();
  try { rec.start(); } catch (e) { stopSpeechMatch(); showSpeakingFallbackBox(idx, lessonId, target); }
}

/* ============================================================
 * 배지, 백업/복원/초기화, CSV & 스키마 내보내기, 법적 고지
 * ============================================================ */
function renderBadges() {
  const done = state.completedLessons.length;
  const rpDone = Object.keys(state.roleplayDone || {}).length;
  const hsDone = Object.keys(state.hotspotDone || {}).length;
  const badges = [
    { icon: '🌱', name: 'First Step', desc: '1 lesson', ok: done >= 1 },
    { icon: '🔥', name: '3-Day Fire', desc: '3d streak', ok: state.streak >= 3 },
    { icon: '☕', name: 'Cafe Pro', desc: 'Cafe RP', ok: !!state.roleplayDone.cafe },
    { icon: '⚡', name: 'XP Hunter', desc: '100 XP', ok: state.xp >= 100 },
    { icon: '🎭', name: 'Actor', desc: '2+ RPs', ok: rpDone >= 2 },
    { icon: '📷', name: 'Explorer', desc: '3+ Photos', ok: hsDone >= 3 },
    { icon: '🏆', name: 'Dedicated', desc: '10 lessons', ok: done >= 10 }
  ];
  const grid = document.getElementById('badges-grid');
  if (!grid) return;
  grid.innerHTML = badges.map(b => `
    <div class="p-2.5 rounded-2xl border text-center ${b.ok ? 'bg-bora-50 border-bora-200' : 'bg-slate-50 border-slate-100 opacity-50'}">
      <p class="text-xl">${b.icon}</p>
      <p class="text-[10px] font-black text-slate-800">${escapeHtml(b.name)}</p>
      <p class="text-[9px] text-slate-500">${escapeHtml(b.desc)}</p>
    </div>`).join('');
}

function verifySavedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const msg = document.getElementById('save-verify-msg');
    msg.classList.remove('hidden');
    msg.textContent = raw
      ? `✅ Saved OK (${(raw.length / 1024).toFixed(1)} KB) · ${state.completedLessons.length} lessons · ${state.wordbook.length} SRS words · ${state.xp} XP`
      : '⚠️ No local data found yet.';
  } catch (e) {}
}

function exportBackupJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `borakorean-backup-${getTodayStr()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function triggerImportBackup() {
  document.getElementById('import-file-input')?.click();
}

function handleImportFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid');
      pendingImportData = migrateLegacyState(parsed);
      document.getElementById('confirm-modal')?.classList.remove('hidden');
    } catch (err) {
      showToast('Invalid backup JSON.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function cancelImportBackup() {
  pendingImportData = null;
  document.getElementById('confirm-modal')?.classList.add('hidden');
}

function confirmImportBackup() {
  if (!pendingImportData) return;
  state = pendingImportData;
  pendingImportData = null;
  saveState();
  document.getElementById('confirm-modal')?.classList.add('hidden');
  applyLanguage();
  showToast('Backup restored!');
}

function openResetConfirm() {
  document.getElementById('reset-modal')?.classList.remove('hidden');
}

function closeResetConfirm() {
  document.getElementById('reset-modal')?.classList.add('hidden');
}

function confirmResetLocalData() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  state = defaultState();
  saveState();
  closeResetConfirm();
  applyLanguage();
  showToast('All local data cleared.');
}

function escapeCsv(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

function exportLessonsCsv() {
  const header = ['id','category','level','tone','emotion','icon','korean','roman','meaning_en','meaning_es','meaning_vi','meaning_id','grammar','grammar_vi','grammar_id','culture_note_en','culture_note_es','culture_note_vi','culture_note_id','casual','casual_roman','audio_url','casual_audio_url','video_id','start_sec','end_sec','culture_cards_json','image_url','active'];
  const rows = [header.join(',')];
  Object.entries(lessonsData).forEach(([cat, data]) => {
    (data.lessons || []).forEach(l => {
      rows.push([
        l.id, cat, l.level, l.tone, l.emotion || 'Warm', l.icon, l.korean, l.roman,
        l.meaning?.en || '', l.meaning?.es || '', l.meaning?.vi || '', l.meaning?.id || '',
        l.grammar || '', l.grammar_vi || '', l.grammar_id || '',
        l.culture_note_en || '', l.culture_note_es || '', l.culture_note_vi || '', l.culture_note_id || '',
        l.casual || '', l.casualRoman || '', l.audio_url || '', l.casual_audio_url || '',
        l.video_id || '', l.start_sec || 0, l.end_sec || 0,
        Array.isArray(l.culture_cards) && l.culture_cards.length ? JSON.stringify(l.culture_cards) : '',
        l.image_url || '', 'TRUE'
      ].map(escapeCsv).join(','));
    });
  });
  const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `borakorean-lessons-${getTodayStr()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('Exported Lessons CSV!');
}

function exportWordsCsv() {
  const header = ['word_id','category','korean','roman','meaning_en','meaning_es','meaning_vi','meaning_id','audio_url','active'];
  const rows = [header.join(',')];
  CORE_WORDS.forEach(w => rows.push([w.word_id, w.cat, w.ko, w.roman, w.en, w.es, w.vi || '', w.id || '', w.audio_url || '', 'TRUE'].map(escapeCsv).join(',')));
  const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `borakorean-words-${getTodayStr()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('Exported Words CSV!');
}

function exportSchemaSampleJson() {
  const sample = {
    _guide: "Save as ./data/lessons.json in your repo to load HD audio, YouTube clip ranges, and K-culture story cards automatically.",
    cafe: {
      lessons: [{
        id: "cafe-1", level: 1, tone: "존댓말", icon: "fa-mug-hot",
        korean: "아아 한 잔 주세요.", roman: "A-a han jan ju-se-yo.",
        meaning: { en: "One iced americano, please.", es: "Un americano helado, por favor." },
        grammar: "'아아' is short for 아이스 아메리카노.",
        culture_note_en: "Most popular drink at Seoul cafes.", culture_note_es: "La bebida más popular en Seúl.",
        audio_url: "./audio/cafe-1.mp3", casual_audio_url: "", video_id: "", start_sec: 0, end_sec: 0,
        culture_cards: DEFAULT_CULTURE_CARDS['cafe-1'] || []
      }]
    }
  };
  const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'borakorean-lessons-schema-sample.json';
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('Downloaded Schema Sample JSON!');
}

function updateSheetBadge() {
  const all = getAllLessonsFlat();
  const el = document.getElementById('sheet-lesson-count');
  if (el) el.textContent = `${all.length} lessons · ${CORE_WORDS.length} words`;
  updateAudioEngineStatus();
}

function openLegalModal(type) {
  const content = {
    about: ['About BoraKorean', '<p><strong>BoraKorean</strong> (borakorean.com) is a free, mobile-first Progressive Web App built for global learners who want real, practical Korean in 5 minutes a day.</p><p>Core features: 13 tracks, interactive mini roleplays, Photo Korean hotspots, Hangul builder with Batchim, swipeable word cards, SRS review, and zero-cost voice synthesis.</p>'],
    privacy: ['Privacy Policy', '<p>Your learning progress, XP, streaks, completed lessons, and SRS wordbook are stored <strong>locally on your device</strong> using browser localStorage. We do not require accounts or store personal profiles on external servers.</p><p>You can export or permanently delete all local data anytime in <strong>Profile → Reset</strong>.</p>'],
    terms: ['Terms of Use', '<p>BoraKorean is provided "as is" for personal, non-commercial Korean language study. Speech recognition scores reflect browser text-matching rather than certified phonetic grading.</p>'],
    contact: ['Contact BoraKorean', '<p>Have feedback, curriculum suggestions, or bug reports? Reach us at:</p><p class="font-bold text-bora-700">hello@borakorean.com</p>']
  };
  const [t, h] = content[type] || content.about;
  document.getElementById('legal-modal-title').textContent = t;
  document.getElementById('legal-modal-body').innerHTML = h;
  document.getElementById('legal-modal')?.classList.remove('hidden');
}

function closeLegalModal() {
  document.getElementById('legal-modal')?.classList.add('hidden');
}