/* ============================================================
 * 사진 관리 & Discover Korea 갤러리
 * ============================================================ */
function getTotalTourApiPhotoCount() {
  return Object.values(tourApiPhotos).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
}

function updateGallerySourceBadge() {
  const count = getTotalTourApiPhotoCount();
  const gBadge = document.getElementById('gallery-source-badge');
  if (gBadge) gBadge.textContent = count > 0 ? `TourAPI (${count})` : 'Curated';
}

function getPhotosForTheme(theme) {
  const key = PHOTO_THEMES[theme] ? theme : 'palace';
  const apiList = Array.isArray(tourApiPhotos[key]) ? tourApiPhotos[key] : [];
  const curated = CURATED_KOREA_PHOTOS[key] || CURATED_KOREA_PHOTOS.palace || [];
  return apiList.length > 0 ? [...apiList, ...curated] : curated;
}

function getLandmarkForLesson(lesson) {
  if (lesson && lesson.image_url) {
    return { url: lesson.image_url, loc: lesson.location || 'Korea', credit: lesson.credit || '' };
  }
  let cat = state.category || 'cafe';
  if (lesson) {
    for (const [c, data] of Object.entries(lessonsData)) {
      if ((data.lessons || []).some(x => x.id === lesson.id)) { cat = c; break; }
    }
  }
  const theme = TRACK_THEME_MAP[cat] || 'palace';
  const pool = getPhotosForTheme(theme);
  if (pool.length > 0) {
    const idx = lesson ? (hashString(lesson.id) % pool.length) : 0;
    const p = pool[idx];
    return { url: p.url, loc: p.loc || p.title || 'Korea', title: p.title || '', credit: p.credit || '', theme };
  }
  return TRACK_LANDMARKS[cat] || TRACK_LANDMARKS.basic || { url: '', loc: 'Seoul, Korea' };
}

function getLandmarkForTrack(cat) {
  const theme = TRACK_THEME_MAP[cat] || 'palace';
  const apiList = Array.isArray(tourApiPhotos[theme]) ? tourApiPhotos[theme] : [];
  if (apiList.length > 0) {
    const dayIdx = hashString(getTodayStr() + cat) % apiList.length;
    const p = apiList[dayIdx];
    return { url: p.url, loc: p.loc || p.title || 'Korea', credit: p.credit || '' };
  }
  return TRACK_LANDMARKS[cat] || TRACK_LANDMARKS.basic || { url: '', loc: 'Seoul, Korea' };
}

function renderDiscoverKoreaGallery() {
  const chipsEl = document.getElementById('discover-photo-chips');
  const stripEl = document.getElementById('discover-photo-strip');
  if (!chipsEl || !stripEl) return;

  chipsEl.innerHTML = Object.entries(PHOTO_THEMES).map(([key, cfg]) => {
    const active = discoverPhotoTheme === key;
    const label = cfg.label[state.lang] || cfg.label.en;
    return `<button type="button" draggable="false" onclick="setDiscoverPhotoTheme('${key}')" class="px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 border transition-all ${active ? 'bg-bora-600 text-white border-bora-600' : 'bg-white text-slate-600 border-bora-100 hover:bg-bora-50'}">${escapeHtml(label)}</button>`;
  }).join('');

  const photos = getPhotosForTheme(discoverPhotoTheme).slice(0, 10);
  stripEl.innerHTML = photos.map((p, idx) => `
    <button type="button" draggable="false" onclick="openShareCardFromGallery('${discoverPhotoTheme}', ${idx})" class="snap-start relative overflow-hidden w-44 h-28 rounded-2xl bg-slate-900 text-white text-left p-2.5 shrink-0 flex flex-col justify-end border border-bora-100 shadow-sm active:scale-[0.98] transition-all group">
      <img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.title)}" loading="lazy" draggable="false" onerror="this.classList.add('hidden')" class="pointer-events-none select-none absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent"></div>
      <p class="pointer-events-none relative z-10 text-[10px] font-black leading-tight line-clamp-1 drop-shadow-sm">${escapeHtml(p.title)}</p>
      <p class="pointer-events-none relative z-10 text-[9px] text-white/80 truncate">${escapeHtml(p.loc || 'Korea')}</p>
    </button>
  `).join('');
}

function setDiscoverPhotoTheme(theme) {
  if (Date.now() - lastGallerySwipeTime < 220) return;
  discoverPhotoTheme = theme;
  renderDiscoverKoreaGallery();
  document.getElementById('discover-photo-strip')?.scrollTo({ left: 0, behavior: 'smooth' });
}

function scrollDiscoverGallery(dir) {
  document.getElementById('discover-photo-strip')?.scrollBy({ left: dir * 186, behavior: 'smooth' });
}

function bindHorizontalSwipeScroll(el) {
  if (!el || el.dataset.swipeBound === '1') return;
  el.dataset.swipeBound = '1';
  let isMouseDown = false, startX = 0, startScrollLeft = 0, dragged = false;
  el.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    isMouseDown = true; dragged = false; startX = e.pageX; startScrollLeft = el.scrollLeft;
    el.classList.remove('snap-x', 'snap-mandatory');
  });
  window.addEventListener('mousemove', e => {
    if (!isMouseDown) return;
    const dx = e.pageX - startX;
    if (Math.abs(dx) > 5) { dragged = true; e.preventDefault(); el.scrollLeft = startScrollLeft - dx * 1.15; }
  });
  window.addEventListener('mouseup', () => {
    if (!isMouseDown) return;
    isMouseDown = false;
    if (dragged) { lastGallerySwipeTime = Date.now(); dragged = false; }
    if (el.id === 'discover-photo-strip') el.classList.add('snap-x', 'snap-mandatory');
  });
  let tStartX = 0, tStartY = 0;
  el.addEventListener('touchstart', e => {
    if (!e.touches?.[0]) return;
    tStartX = e.touches[0].clientX; tStartY = e.touches[0].clientY;
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!e.touches?.[0]) return;
    const dx = Math.abs(e.touches[0].clientX - tStartX);
    const dy = Math.abs(e.touches[0].clientY - tStartY);
    if (dx > 10 && dx > dy) lastGallerySwipeTime = Date.now();
  }, { passive: true });
}

function initDiscoverGallerySwipe() {
  bindHorizontalSwipeScroll(document.getElementById('discover-photo-strip'));
  bindHorizontalSwipeScroll(document.getElementById('discover-photo-chips'));
  bindHorizontalSwipeScroll(document.getElementById('photo-hotspot-strip'));
}

/* ============================================================
 * 사진 속 한국어 (인터랙티브 핫스팟 탐색 + 즉시 퀴즈)
 * ============================================================ */
let activeHotspotScene = null, activeHotspotPinIdx = 0;
let hsExploredSet = new Set(), hsQuizItems = [], hsQuizStep = 0, hsQuizAnswered = false, hsQuizCorrectCount = 0;

function renderPhotoHotspotList() {
  const strip = document.getElementById('photo-hotspot-strip');
  const prog = document.getElementById('photo-ko-progress');
  if (!strip) return;
  const doneCount = PHOTO_HOTSPOTS.filter(s => state.hotspotDone && state.hotspotDone[s.id]).length;
  if (prog) prog.textContent = `${doneCount}/${PHOTO_HOTSPOTS.length}`;

  strip.innerHTML = PHOTO_HOTSPOTS.map(scene => {
    const done = !!(state.hotspotDone && state.hotspotDone[scene.id]);
    const title = scene[`title_${state.lang}`] || scene.title_en;
    const safeId = escapeJsStr(scene.id);
    return `
      <button type="button" draggable="false" onclick="openHotspotModal('${safeId}')" class="snap-start relative overflow-hidden w-44 h-28 rounded-2xl bg-slate-900 text-white text-left p-2.5 shrink-0 flex flex-col justify-between border ${done ? 'border-emerald-400' : 'border-bora-200'} shadow-sm active:scale-[0.98] transition-all group">
        <img src="${escapeHtml(scene.image_url)}" alt="${escapeHtml(title)}" loading="lazy" draggable="false" onerror="this.classList.add('hidden')" class="pointer-events-none select-none absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20"></div>
        <div class="pointer-events-none relative z-10 flex items-center justify-between gap-1">
          <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm">${escapeHtml(scene.badge || '📷 Photo')}</span>
          ${done ? '<span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-500 text-white">✓</span>' : `<span class="text-[9px] font-bold text-bora-200">${(scene.spots || []).length} tags</span>`}
        </div>
        <div class="pointer-events-none relative z-10">
          <p class="text-[11px] font-black leading-tight line-clamp-1 drop-shadow-sm">${escapeHtml(title)}</p>
          <p class="text-[9px] text-white/80 truncate">${escapeHtml(scene.loc || 'Korea')}</p>
        </div>
      </button>`;
  }).join('');
}

function openHotspotModal(sceneId) {
  if (Date.now() - lastGallerySwipeTime < 220) return;
  const scene = PHOTO_HOTSPOTS.find(s => s.id === sceneId);
  if (!scene || !Array.isArray(scene.spots) || !scene.spots.length) return;
  activeHotspotScene = scene; activeHotspotPinIdx = 0; hsExploredSet = new Set([0]);
  document.getElementById('hs-modal-loc').textContent = scene.loc || 'Korea';
  document.getElementById('hs-modal-title').textContent = scene[`title_${state.lang}`] || scene.title_en;
  const img = document.getElementById('hs-photo-img');
  if (img) { img.src = scene.image_url; img.classList.remove('hidden'); }
  document.getElementById('hs-explore-view').classList.remove('hidden');
  document.getElementById('hs-quiz-view').classList.add('hidden');
  document.getElementById('hotspot-modal').classList.remove('hidden');
  renderHotspotPins(); renderHotspotDetail();
}

function closeHotspotModal() {
  stopAudioPlayback();
  document.getElementById('hotspot-modal')?.classList.add('hidden');
  activeHotspotScene = null;
  renderPhotoHotspotList();
}

function renderHotspotPins() {
  const layer = document.getElementById('hs-pins-layer');
  const badge = document.getElementById('hs-explored-badge');
  if (!layer || !activeHotspotScene) return;
  const spots = activeHotspotScene.spots || [];
  if (badge) badge.textContent = `${hsExploredSet.size}/${spots.length}`;
  layer.innerHTML = spots.map((sp, idx) => {
    const active = idx === activeHotspotPinIdx;
    const visited = hsExploredSet.has(idx);
    const left = Math.max(14, Math.min(86, Number(sp.x) || 50));
    const top = Math.max(16, Math.min(84, Number(sp.y) || 50));
    return `<button type="button" onclick="selectHotspotPin(${idx})" style="left:${left}%; top:${top}%; transform:translate(-50%,-50%);" class="absolute px-2.5 py-1 rounded-full text-[11px] font-black shadow-lg border-2 transition-all whitespace-nowrap ${active ? 'bg-bora-600 text-white border-white scale-110 z-20 ring-4 ring-bora-400/40' : (visited ? 'bg-white/95 text-bora-800 border-emerald-400 z-10' : 'bg-white/95 text-slate-900 border-bora-300 z-10 hover:scale-105')}">${escapeHtml(sp.ko)}</button>`;
  }).join('');
}

function selectHotspotPin(idx) {
  if (!activeHotspotScene) return;
  activeHotspotPinIdx = idx; hsExploredSet.add(idx);
  renderHotspotPins(); renderHotspotDetail(); speakActiveHotspot();
}

function renderHotspotDetail() {
  if (!activeHotspotScene) return;
  const sp = activeHotspotScene.spots[activeHotspotPinIdx];
  if (!sp) return;
  document.getElementById('hs-spot-ko').textContent = sp.ko;
  document.getElementById('hs-spot-roman').textContent = state.showRoman ? (sp.roman || '') : '';
  document.getElementById('hs-spot-meaning').textContent = sp[state.lang] || sp.en;
  const note = sp[`note_${state.lang}`] || sp.note_en || '';
  const noteEl = document.getElementById('hs-spot-note');
  if (noteEl) { noteEl.textContent = note; noteEl.classList.toggle('hidden', !note); }
}

function speakActiveHotspot() {
  if (!activeHotspotScene) return;
  const sp = activeHotspotScene.spots[activeHotspotPinIdx];
  if (sp) playAudioOrTts(sp.audio_url || '', sp.ko, 0.92);
}

function saveActiveHotspotToSrs() {
  if (!activeHotspotScene) return;
  const sp = activeHotspotScene.spots[activeHotspotPinIdx];
  if (!sp) return;
  upsertWordbook(sp.ko, sp.roman || '', sp.en, sp.es || sp.en, `hs_${activeHotspotScene.id}_${activeHotspotPinIdx}`, sp.audio_url || '', sp.vi || '', sp.id || '');
  showToast('Saved to SRS Review!');
}

function backToHotspotExplore() {
  stopAudioPlayback();
  document.getElementById('hs-quiz-view').classList.add('hidden');
  document.getElementById('hs-explore-view').classList.remove('hidden');
}

function startHotspotQuiz() {
  if (!activeHotspotScene || !activeHotspotScene.spots.length) return;
  hsQuizItems = [...activeHotspotScene.spots].sort(() => 0.5 - Math.random());
  hsQuizStep = 0; hsQuizCorrectCount = 0;
  document.getElementById('hs-explore-view').classList.add('hidden');
  document.getElementById('hs-quiz-view').classList.remove('hidden');
  const qImg = document.getElementById('hs-quiz-img');
  if (qImg) qImg.src = activeHotspotScene.image_url;
  renderHotspotQuizStep();
}

function speakHotspotQuizQuestion() {
  const q = hsQuizItems[hsQuizStep];
  if (q) playAudioOrTts(q.audio_url || '', q.ko, 0.92);
}

function renderHotspotQuizStep() {
  const q = hsQuizItems[hsQuizStep];
  if (!q || !activeHotspotScene) return;
  hsQuizAnswered = false;
  document.getElementById('hs-quiz-counter').textContent = `${hsQuizStep + 1} / ${hsQuizItems.length}`;
  document.getElementById('hs-quiz-bar').style.width = `${Math.round((hsQuizStep / hsQuizItems.length) * 100)}%`;
  document.getElementById('hs-quiz-ko').textContent = q.ko;
  document.getElementById('hs-quiz-feedback').classList.add('hidden');
  document.getElementById('hs-quiz-next-btn').classList.add('hidden');

  const allSpots = PHOTO_HOTSPOTS.flatMap(s => s.spots || []);
  const targetMean = (q[state.lang] || q.en).trim().toLowerCase();
  const sameSceneOthers = (activeHotspotScene.spots || []).filter(s => s.ko !== q.ko);
  const otherSceneSpots = allSpots.filter(s => s.ko !== q.ko && !sameSceneOthers.some(x => x.ko === s.ko)).sort(() => 0.5 - Math.random());
  const distractors = [];
  const seen = new Set([targetMean]);
  for (const cand of [...sameSceneOthers, ...otherSceneSpots]) {
    const m = (cand[state.lang] || cand.en).trim().toLowerCase();
    if (!seen.has(m)) {
      seen.add(m); distractors.push(cand);
      if (distractors.length >= 3) break;
    }
  }
  const choices = [q, ...distractors].sort(() => 0.5 - Math.random());
  document.getElementById('hs-quiz-options').innerHTML = choices.map(c => {
    const label = c[state.lang] || c.en;
    return `<button type="button" onclick="answerHotspotQuiz('${escapeJsStr(c.ko)}', this)" class="hs-quiz-opt w-full text-left p-3.5 rounded-2xl border border-bora-200 bg-white hover:bg-bora-50 text-xs font-bold text-slate-800 transition-all">${escapeHtml(label)}</button>`;
  }).join('');
  speakHotspotQuizQuestion();
}

function answerHotspotQuiz(chosenKo, btnEl) {
  if (hsQuizAnswered) return;
  const q = hsQuizItems[hsQuizStep];
  if (!q) return;
  const isOk = chosenKo === q.ko;
  const fb = document.getElementById('hs-quiz-feedback');
  const nextBtn = document.getElementById('hs-quiz-next-btn');
  if (isOk) {
    hsQuizAnswered = true; hsQuizCorrectCount += 1; playSfx('ok');
    document.querySelectorAll('.hs-quiz-opt').forEach(b => { b.disabled = true; });
    if (btnEl) btnEl.className = 'hs-quiz-opt w-full text-left p-3.5 rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-xs font-extrabold text-emerald-900 transition-all';
    fb.className = 'rounded-2xl p-3 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200';
    fb.innerHTML = `<i class="fa-solid fa-circle-check mr-1"></i>Correct! (${escapeHtml(q.ko)} · ${escapeHtml(q.roman || '')})`;
    fb.classList.remove('hidden');
    document.getElementById('hs-quiz-bar').style.width = `${Math.round(((hsQuizStep + 1) / hsQuizItems.length) * 100)}%`;
    nextBtn.textContent = (hsQuizStep + 1 >= hsQuizItems.length) ? 'Complete Photo Quiz! ✓' : 'Next →';
    nextBtn.classList.remove('hidden');
  } else {
    playSfx('err');
    if (btnEl) btnEl.className = 'hs-quiz-opt w-full text-left p-3.5 rounded-2xl border-2 border-rose-400 bg-rose-50 text-xs font-extrabold text-rose-800 transition-all';
    fb.className = 'rounded-2xl p-3 text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200';
    fb.innerHTML = `<i class="fa-solid fa-circle-xmark mr-1"></i>Try again!`;
    fb.classList.remove('hidden');
  }
}

function nextHotspotQuizStep() {
  if (!activeHotspotScene) return;
  if (hsQuizStep + 1 < hsQuizItems.length) {
    hsQuizStep += 1; renderHotspotQuizStep();
  } else {
    const firstDone = !(state.hotspotDone && state.hotspotDone[activeHotspotScene.id]);
    if (!state.hotspotDone) state.hotspotDone = {};
    state.hotspotDone[activeHotspotScene.id] = true;
    saveState();
    if (firstDone) { awardXp(15); triggerConfetti(); showToast('📷 Photo Quiz Complete! +15 XP'); }
    else showToast('📷 Photo Quiz Reviewed!');
    closeHotspotModal();
  }
}

/* ============================================================
 * 오늘의 한마디, 복습, 이어하기 & 레슨 리스트
 * ============================================================ */
function renderPotd() {
  const all = getAllLessonsFlat();
  if (!all.length) return;
  const item = all[Math.floor(Date.now() / 86400000) % all.length];
  document.getElementById('potd-ko').textContent = item.korean;
  document.getElementById('potd-meaning').textContent = item.meaning[state.lang] || item.meaning.en;
  const thumb = document.getElementById('potd-thumb');
  if (thumb) {
    const lm = getLandmarkForLesson(item);
    if (lm.url) { thumb.src = lm.url; thumb.classList.remove('hidden'); }
  }
  const claimed = state.potdClaimDate === getTodayStr();
  const badge = document.getElementById('potd-badge');
  badge.textContent = claimed ? '✓ Claimed' : '+5 XP';
  badge.className = claimed ? 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/30 text-white' : 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white';
  updatePracticeNotifyDot();
}

function claimPotdBonus() {
  const all = getAllLessonsFlat();
  if (!all.length) return;
  const item = all[Math.floor(Date.now() / 86400000) % all.length];
  playLessonAudio(item, 1);
  if (state.potdClaimDate !== getTodayStr()) {
    state.potdClaimDate = getTodayStr();
    awardXp(5); renderPotd(); showToast('✨ Phrase of the Day! +5 XP');
  }
}

function renderTodayReview() {
  const card = document.getElementById('today-review-card');
  const list = document.getElementById('today-review-list');
  const entries = Object.entries(state.mistakes || {}).filter(([, c]) => c > 0);
  if (!entries.length) { card.classList.add('hidden'); updatePracticeNotifyDot(); return; }
  card.classList.remove('hidden');
  document.getElementById('today-review-count').textContent = entries.length;
  list.innerHTML = entries.slice(0, 5).map(([id, c]) => {
    const found = findLessonById(id);
    if (!found) return '';
    return `<button onclick="openQuiz('${escapeJsStr(id)}')" class="px-2.5 py-1 rounded-xl bg-white border border-rose-200 text-[11px] font-bold text-rose-800 hover:bg-rose-100">${escapeHtml(found.lesson.korean)} <span class="text-rose-500">×${c}</span></button>`;
  }).join('');
  updatePracticeNotifyDot();
}

function renderContinueCard() {
  const found = findLessonById(state.lastLessonId) || findLessonById('cafe-1');
  if (!found) return;
  const track = lessonsData[found.category];
  document.getElementById('continue-title').textContent = found.lesson.korean;
  document.getElementById('continue-sub').textContent = `${track.badge[state.lang] || track.badge.en} · ${track.title[state.lang] || track.title.en}`;
  const badgeEl = document.getElementById('continue-goal-badge');
  if (badgeEl) {
    if (state.goal && GOAL_PRESETS[state.goal]) {
      badgeEl.textContent = GOAL_PRESETS[state.goal].badge[state.lang] || GOAL_PRESETS[state.goal].badge.en;
      badgeEl.classList.remove('hidden');
    } else badgeEl.classList.add('hidden');
  }
}

function continueLearning() {
  const found = findLessonById(state.lastLessonId) || findLessonById('cafe-1');
  if (found) openQuiz(found.lesson.id);
}

function switchLessonCategory(cat, resetScroll = false) {
  if (!lessonsData[cat]) return;
  state.category = cat; saveState();
  if (currentTab !== 'learn') switchTab('learn');
  if (currentLearnSubTab !== 'lessons') switchLearnSubTab('lessons');
  const mobSel = document.getElementById('mobile-cat-select');
  if (mobSel) mobSel.value = cat;
  renderCategoryNav(); renderLessons(); renderSpeakingList();
  if (resetScroll) document.getElementById('main-scroll-area')?.scrollTo({ top: 0, behavior: 'smooth' });
}

function setLevelFilter(lv) {
  state.levelFilter = lv; saveState();
  document.querySelectorAll('.lv-btn').forEach(btn => {
    const active = String(btn.dataset.lv) === String(lv);
    btn.className = active ? 'lv-btn flex-1 py-1.5 rounded-xl text-[11px] font-extrabold bg-bora-600 text-white transition-all' : 'lv-btn flex-1 py-1.5 rounded-xl text-[11px] font-extrabold bg-white text-slate-600 border border-bora-100 transition-all';
  });
  renderLessons();
}

function renderCategoryNav() {
  document.querySelectorAll('.pc-cat-btn').forEach(btn => {
    const cat = btn.dataset.cat;
    const active = cat === state.category;
    btn.className = active ? 'pc-cat-btn w-full text-left px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between bg-bora-600 text-white shadow-sm' : 'pc-cat-btn w-full text-left px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between text-slate-600 hover:bg-bora-50';
  });
  Object.entries(lessonsData).forEach(([cat, data]) => {
    const done = (data.lessons || []).filter(l => state.completedLessons.includes(l.id)).length;
    const countEl = document.querySelector(`[data-cat-count="${cat}"]`);
    if (countEl) countEl.textContent = `${done}/${(data.lessons || []).length}`;
  });
}

function renderLessons() {
  const cat = lessonsData[state.category] || lessonsData.cafe;
  if (!cat) return;
  const doneCount = cat.lessons.filter(l => state.completedLessons.includes(l.id)).length;
  document.getElementById('header-track-label').textContent = cat.title[state.lang] || cat.title.en;
  document.getElementById('track-badge').textContent = cat.badge[state.lang] || cat.badge.en;
  document.getElementById('track-title').textContent = cat.title[state.lang] || cat.title.en;
  document.getElementById('track-goal').textContent = cat.goal[state.lang] || cat.goal.en;
  document.getElementById('track-progress').textContent = `${doneCount}/${cat.lessons.length}`;

  const lm = getLandmarkForTrack(state.category);
  const bImg = document.getElementById('track-banner-img');
  const bLoc = document.getElementById('track-location');
  if (bImg && lm.url) { bImg.style.opacity = '1'; bImg.src = lm.url; }
  if (bLoc) bLoc.textContent = lm.loc;

  const list = cat.lessons.filter(l => state.levelFilter === 'all' || Number(l.level) === Number(state.levelFilter));
  const trackEl = document.getElementById('lesson-track');
  if (!list.length) {
    trackEl.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-xs text-slate-400 border border-bora-100">${escapeHtml(getDict().noLessons || 'No lessons.')}</div>`;
    return;
  }

  trackEl.innerHTML = list.map(l => {
    const isDone = state.completedLessons.includes(l.id);
    const passedCount = ['meaning', 'listen', 'build'].filter(m => state.quizPassed[l.id]?.[m]).length;
    const toneColor = l.tone === '반말' ? 'bg-amber-50 text-amber-700' : (l.tone === '명사' ? 'bg-sky-50 text-sky-700' : 'bg-purple-50 text-purple-700');
    const safeId = escapeJsStr(l.id);
    const hasAudio = !!l.audio_url;
    const hasVideo = !!l.video_id;
    const hasCards = Array.isArray(l.culture_cards) && l.culture_cards.length > 0;
    return `
      <div onclick="openQuiz('${safeId}')" class="cursor-pointer bg-white rounded-2xl p-3.5 border ${isDone ? 'border-emerald-200 bg-emerald-50/20' : 'border-bora-100'} shadow-sm hover:border-bora-300 active:scale-[0.99] transition-all flex items-center gap-3">
        <div class="w-11 h-11 rounded-2xl ${isDone ? 'bg-emerald-500 text-white' : 'bg-bora-100 text-bora-600'} flex items-center justify-center shrink-0">
          <i class="fa-solid ${isDone ? 'fa-check' : escapeHtml(l.icon)} text-base"></i>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5 mb-0.5 flex-wrap">
            <span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">LV.${Number(l.level)}</span>
            <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded ${toneColor}">${escapeHtml(l.tone)}</span>
            ${hasAudio ? '<span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-bora-100 text-bora-700">HD</span>' : ''}
            ${hasVideo ? '<span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-rose-50 text-rose-600" title="Video Clip">🎬</span>' : ''}
            ${hasCards ? '<span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700" title="K-Culture Cards">🃏</span>' : ''}
            ${!isDone && passedCount > 0 ? `<span class="text-[9px] font-bold text-bora-600">${passedCount}/3</span>` : ''}
          </div>
          <p class="text-sm font-black text-slate-900 truncate">${escapeHtml(l.korean)}</p>
          ${state.showRoman ? `<p class="text-[10px] font-semibold text-bora-500 truncate">${escapeHtml(l.roman)}</p>` : ''}
          <p class="text-[11px] text-slate-500 truncate">${escapeHtml(l.meaning[state.lang] || l.meaning.en)}</p>
        </div>
        <button onclick="event.stopPropagation(); playLessonById('${safeId}', 1)" class="w-9 h-9 rounded-xl bg-bora-50 hover:bg-bora-100 text-bora-600 flex items-center justify-center shrink-0" aria-label="Listen">
          <i class="fa-solid fa-volume-high text-xs"></i>
        </button>
      </div>`;
  }).join('');
}

/* ============================================================
 * 단어 팝업 사전 & YouTube 클립 & K-문화 스토리 카드
 * ============================================================ */
function openWordLookup(wordObj) {
  if (!wordObj) return;
  activeLookupWord = wordObj;
  document.getElementById('wl-cat').textContent = wordObj.cat || 'Word';
  document.getElementById('wl-ko').textContent = wordObj.ko;
  document.getElementById('wl-roman').textContent = wordObj.roman || '';
  document.getElementById('wl-meaning').textContent = wordObj[state.lang] || wordObj.en;
  document.getElementById('word-lookup-modal').classList.remove('hidden');
  playAudioOrTts(wordObj.audio_url || '', wordObj.ko, 1);
}
function openWordLookupById(wordId) { const w = findWordById(wordId); if (w) openWordLookup(w); }
function closeWordLookup() { document.getElementById('word-lookup-modal').classList.add('hidden'); activeLookupWord = null; }
function speakLookupWord() { if (activeLookupWord) playAudioOrTts(activeLookupWord.audio_url || '', activeLookupWord.ko, 1); }
function saveLookupWordToSrs() {
  if (!activeLookupWord) return;
  upsertWordbook(activeLookupWord.ko, activeLookupWord.roman || '', activeLookupWord.en, activeLookupWord.es || activeLookupWord.en, activeLookupWord.word_id, activeLookupWord.audio_url || '', activeLookupWord.vi || '', activeLookupWord.id || '');
  showToast('Saved to SRS Review!'); closeWordLookup();
}

function formatGrammarWithClickableWords(text) {
  let safe = escapeHtml(text || '');
  const sorted = [...CORE_WORDS].sort((a, b) => b.ko.length - a.ko.length);
  for (const w of sorted) {
    if (w.ko.length < 2) continue;
    const safeKo = escapeHtml(w.ko);
    if (safe.includes(safeKo)) {
      safe = safe.replace(safeKo, `<button type="button" onclick="openWordLookupById('${escapeJsStr(w.word_id)}')" class="underline decoration-dotted decoration-bora-400 text-bora-700 font-bold hover:bg-bora-50 rounded px-0.5">${safeKo}</button>`);
    }
  }
  return safe;
}

function renderQuizVideoClip(lesson) {
  const wrap = document.getElementById('quiz-video-wrap');
  const frame = document.getElementById('quiz-video-frame');
  const rangeEl = document.getElementById('quiz-video-range');
  if (!wrap || !frame) return;
  const vid = String(lesson?.video_id || '').trim();
  if (!vid) { wrap.classList.add('hidden'); frame.src = ''; return; }
  const start = Math.max(0, Number(lesson.start_sec) || 0);
  const end = Math.max(0, Number(lesson.end_sec) || 0);
  const params = new URLSearchParams({ rel: '0', modestbranding: '1', playsinline: '1' });
  if (start > 0) params.set('start', String(start));
  if (end > start) params.set('end', String(end));
  frame.src = `https://www.youtube.com/embed/${encodeURIComponent(vid)}?${params.toString()}`;
  if (rangeEl) rangeEl.textContent = (end > start) ? `(${start}s–${end}s)` : '';
  wrap.classList.remove('hidden');
}

function replayQuizVideo() {
  if (!activeQuizLesson || !activeQuizLesson.video_id) return;
  const frame = document.getElementById('quiz-video-frame');
  if (!frame) return;
  const vid = String(activeQuizLesson.video_id).trim();
  const start = Math.max(0, Number(activeQuizLesson.start_sec) || 0);
  const end = Math.max(0, Number(activeQuizLesson.end_sec) || 0);
  const params = new URLSearchParams({ rel: '0', modestbranding: '1', playsinline: '1', autoplay: '1' });
  if (start > 0) params.set('start', String(start));
  if (end > start) params.set('end', String(end));
  frame.src = `https://www.youtube.com/embed/${encodeURIComponent(vid)}?${params.toString()}`;
}

function renderQuizCultureCards(lesson) {
  const wrap = document.getElementById('quiz-culture-cards-wrap');
  const list = document.getElementById('quiz-culture-cards-list');
  const countEl = document.getElementById('quiz-culture-cards-count');
  if (!wrap || !list) return;
  const cards = Array.isArray(lesson?.culture_cards) ? lesson.culture_cards : [];
  if (!cards.length) { wrap.classList.add('hidden'); list.innerHTML = ''; return; }
  if (countEl) countEl.textContent = `${cards.length} ${cards.length > 1 ? 'cards' : 'card'}`;
  list.innerHTML = cards.map((c, idx) => {
    const title = c[`title_${state.lang}`] || c.title_en;
    return `
      <button onclick="openCultureStory(${idx})" class="relative overflow-hidden w-40 h-24 rounded-2xl bg-slate-900 text-white text-left p-2.5 shrink-0 flex flex-col justify-between border border-purple-200 shadow-sm active:scale-[0.98] transition-all">
        ${c.image_url ? `<img src="${escapeHtml(c.image_url)}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.classList.add('hidden')" class="absolute inset-0 w-full h-full object-cover opacity-80" />` : ''}
        <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-slate-950/20"></div>
        <span class="relative z-10 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm self-start">${escapeHtml(c.tag || 'K-Culture')}</span>
        <p class="relative z-10 text-[10px] font-black leading-tight line-clamp-2 drop-shadow-sm">${escapeHtml(title)}</p>
      </button>`;
  }).join('');
  wrap.classList.remove('hidden');
}

function openCultureStory(idx = 0) {
  if (!activeQuizLesson || !Array.isArray(activeQuizLesson.culture_cards) || !activeQuizLesson.culture_cards.length) return;
  activeCultureCards = activeQuizLesson.culture_cards;
  activeCultureIdx = Math.max(0, Math.min(idx, activeCultureCards.length - 1));
  renderCultureStorySlide();
  document.getElementById('culture-story-modal').classList.remove('hidden');
}

function renderCultureStorySlide() {
  const c = activeCultureCards[activeCultureIdx];
  if (!c) return;
  const bars = document.getElementById('cs-progress-bars');
  if (bars) bars.innerHTML = activeCultureCards.map((_, i) => `<div class="flex-1 h-1 rounded-full ${i <= activeCultureIdx ? 'bg-white' : 'bg-white/30'}"></div>`).join('');
  const img = document.getElementById('cs-bg-img');
  if (img) {
    if (c.image_url) { img.src = c.image_url; img.classList.remove('hidden'); }
    else img.classList.add('hidden');
  }
  document.getElementById('cs-tag').textContent = c.tag || 'K-Culture';
  document.getElementById('cs-title').textContent = c[`title_${state.lang}`] || c.title_en;
  document.getElementById('cs-body').textContent = c[`body_${state.lang}`] || c.body_en;
}

function prevCultureStory() { if (activeCultureIdx > 0) { activeCultureIdx -= 1; renderCultureStorySlide(); } }
function nextCultureStory() {
  if (activeCultureIdx + 1 < activeCultureCards.length) { activeCultureIdx += 1; renderCultureStorySlide(); }
  else closeCultureStory();
}
function closeCultureStory() { document.getElementById('culture-story-modal').classList.add('hidden'); }

/* ============================================================
 * 레슨 퀴즈 모달 (Meaning / Listen / Build / Tone)
 * ============================================================ */
function openQuiz(lessonId) {
  const found = findLessonById(lessonId);
  if (!found) return;
  activeQuizLesson = found.lesson;
  activeQuizSpeechStyle = 'polite';
  state.lastLessonId = lessonId;
  saveState(); renderContinueCard();
  activeQuizMode = 'meaning'; listenReplayCount = 0; listenHintRevealed = false; quizAnswered = false;
  document.getElementById('quiz-modal').classList.remove('hidden');

  const imgEl = document.getElementById('quiz-culture-img');
  const locEl = document.getElementById('quiz-photo-loc');
  const lm = getLandmarkForLesson(activeQuizLesson);
  if (imgEl && lm.url) { imgEl.src = lm.url; imgEl.classList.remove('hidden'); }
  if (locEl) { locEl.textContent = `📍 ${lm.loc}`; locEl.classList.remove('hidden'); }

  const audioBadge = document.getElementById('quiz-audio-badge');
  if (audioBadge) {
    const isHd = !!activeQuizLesson.audio_url;
    audioBadge.textContent = isHd ? 'HD Audio' : 'TTS';
    audioBadge.className = isHd ? 'text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700' : 'text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-slate-200/80 text-slate-600';
  }

  renderQuizVideoClip(activeQuizLesson);
  renderQuizCultureCards(activeQuizLesson);
  updateQuizProgressUI();
  updateBookmarkIcon();
  renderQuizStep();
}

function closeQuiz() {
  stopAudioPlayback();
  const vFrame = document.getElementById('quiz-video-frame');
  if (vFrame) vFrame.src = '';
  document.getElementById('quiz-modal').classList.add('hidden');
  activeQuizLesson = null;
  renderCategoryNav(); renderLessons(); renderTodayReview();
}

function setQuizMode(mode) {
  activeQuizMode = mode; listenReplayCount = 0; listenHintRevealed = false; quizAnswered = false;
  renderQuizStep();
}

function setQuizSpeechStyle(style) {
  activeQuizSpeechStyle = style;
  const pBtn = document.getElementById('qst-polite');
  const cBtn = document.getElementById('qst-casual');
  if (pBtn && cBtn) {
    pBtn.className = style === 'polite' ? 'px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-bora-600 text-white transition-all' : 'px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-white border border-bora-200 text-slate-600 transition-all';
    cBtn.className = style === 'casual' ? 'px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-amber-500 text-white transition-all' : 'px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-white border border-bora-200 text-slate-600 transition-all';
  }
  updateQuizHeaderTextOnly(); speakCurrentQuiz(1);
}

function getActiveQuizPhrase() {
  if (!activeQuizLesson) return { korean: '', roman: '', useCasual: false };
  if (activeQuizSpeechStyle === 'casual' && activeQuizLesson.casual) {
    return { korean: activeQuizLesson.casual, roman: activeQuizLesson.casualRoman || '', useCasual: true };
  }
  return { korean: activeQuizLesson.korean, roman: activeQuizLesson.roman, useCasual: false };
}

function updateQuizHeaderTextOnly() {
  if (!activeQuizLesson) return;
  const phrase = getActiveQuizPhrase();
  const koEl = document.getElementById('quiz-korean');
  const rmEl = document.getElementById('quiz-roman');
  if (activeQuizMode === 'listen' && !listenHintRevealed) {
    koEl.textContent = '🎧 ••••••'; rmEl.textContent = 'Tap Play to listen';
  } else {
    koEl.textContent = activeQuizMode === 'build' ? (activeQuizLesson.meaning[state.lang] || activeQuizLesson.meaning.en) : phrase.korean;
    rmEl.textContent = (activeQuizMode === 'build' || !state.showRoman) ? '' : phrase.roman;
  }
}

function speakCurrentQuiz(rate = 1) {
  if (!activeQuizLesson) return;
  if (activeQuizMode === 'listen') {
    listenReplayCount += 1;
    document.getElementById('listen-replay-count').textContent = listenReplayCount;
  }
  const phrase = getActiveQuizPhrase();
  playLessonAudio(activeQuizLesson, rate, null, phrase.useCasual);
}

function revealListenHint() { listenHintRevealed = true; updateQuizHeaderTextOnly(); }

function updateQuizProgressUI() {
  if (!activeQuizLesson) return;
  const p = state.quizPassed[activeQuizLesson.id] || {};
  const done = ['meaning', 'listen', 'build'].filter(m => p[m]).length;
  document.getElementById('quiz-step-counter').textContent = `${done}/3`;
  document.getElementById('quiz-progress-bar').style.width = `${(done / 3) * 100}%`;
  ['meaning', 'listen', 'build', 'tone'].forEach(m => {
    const btn = document.getElementById(`qm-${m}`);
    if (!btn) return;
    const passed = !!p[m];
    btn.textContent = m.charAt(0).toUpperCase() + m.slice(1) + (passed ? ' ✓' : '');
    btn.className = activeQuizMode === m
      ? 'flex-1 py-1.5 rounded-lg text-[11px] font-bold bg-white text-bora-700 shadow-sm'
      : (passed ? 'flex-1 py-1.5 rounded-lg text-[11px] font-bold text-emerald-600' : 'flex-1 py-1.5 rounded-lg text-[11px] font-bold text-slate-500');
  });
}

function renderQuizStep() {
  if (!activeQuizLesson) return;
  quizAnswered = false;
  updateQuizProgressUI();
  document.getElementById('quiz-tone').textContent = activeQuizLesson.tone;
  document.getElementById('quiz-feedback').classList.add('hidden');
  document.getElementById('quiz-next-btn').classList.add('hidden');

  const speechToggle = document.getElementById('quiz-speech-toggle');
  if (speechToggle) speechToggle.classList.toggle('hidden', !activeQuizLesson.casual || activeQuizMode === 'listen' || activeQuizMode === 'build');

  document.getElementById('listen-hint-btn').classList.toggle('hidden', activeQuizMode !== 'listen');
  document.getElementById('listen-replay-badge').classList.toggle('hidden', activeQuizMode !== 'listen');
  document.getElementById('listen-replay-count').textContent = listenReplayCount;

  const grammarText = activeQuizLesson[`grammar_${state.lang}`] || activeQuizLesson.grammar;
  const culture = activeQuizLesson[`culture_note_${state.lang}`] || activeQuizLesson.culture_note_en;
  document.getElementById('quiz-grammar-body').innerHTML = `
    <p><span class="font-bold text-bora-700">Grammar:</span> ${formatGrammarWithClickableWords(grammarText)}</p>
    ${culture ? `<p><span class="font-bold text-purple-700">Culture:</span> ${formatGrammarWithClickableWords(culture)}</p>` : ''}
  `;

  const optsEl = document.getElementById('quiz-options');
  const allLessons = getAllLessonsFlat();

  const getDistractors = (targetLesson, count = 3) => {
    const targetMean = (targetLesson.meaning[state.lang] || targetLesson.meaning.en || '').trim().toLowerCase();
    const others = allLessons.filter(x => x.id !== targetLesson.id).sort(() => 0.5 - Math.random());
    const picked = [];
    const seenMeanings = new Set([targetMean]);
    for (const cand of others) {
      const m = (cand.meaning[state.lang] || cand.meaning.en || '').trim().toLowerCase();
      if (!m || seenMeanings.has(m)) continue;
      seenMeanings.add(m); picked.push(cand);
      if (picked.length >= count) break;
    }
    return picked;
  };

  if (activeQuizMode === 'meaning' || activeQuizMode === 'listen') {
    document.getElementById('quiz-prompt').textContent = activeQuizMode === 'listen' ? 'Listen and choose the meaning' : 'Choose the correct meaning';
    updateQuizHeaderTextOnly();
    const choices = [activeQuizLesson, ...getDistractors(activeQuizLesson, 3)].sort(() => 0.5 - Math.random());
    optsEl.innerHTML = choices.map(c => `
      <button onclick="answerQuizChoice('${escapeJsStr(c.id)}', this)" class="quiz-choice-btn w-full text-left p-3.5 rounded-2xl border border-bora-200 bg-white hover:bg-bora-50 text-xs font-bold text-slate-800 transition-all">
        ${escapeHtml(c.meaning[state.lang] || c.meaning.en)}
      </button>`).join('');
    if (activeQuizMode === 'listen') speakCurrentQuiz(0.95);
  } else if (activeQuizMode === 'build') {
    document.getElementById('quiz-prompt').textContent = 'Arrange the sentence';
    updateQuizHeaderTextOnly();
    const words = activeQuizLesson.korean.trim().split(/\s+/);
    buildByChar = words.length <= 1;
    const rawTokens = buildByChar ? Array.from(activeQuizLesson.korean.replace(/\s+/g, '')) : words;
    buildTokenPool = rawTokens.map((text, idx) => ({ text, origIdx: idx })).sort(() => 0.5 - Math.random());
    selectedBuildIndices = [];
    renderBuildUI();
  } else if (activeQuizMode === 'tone') {
    document.getElementById('quiz-prompt').textContent = 'Bonus: Which speech level is this?';
    updateQuizHeaderTextOnly();
    optsEl.innerHTML = ['존댓말', '반말', '명사'].map(t => `
      <button onclick="answerToneQuiz('${escapeJsStr(t)}', this)" class="quiz-choice-btn w-full text-left p-3.5 rounded-2xl border border-bora-200 bg-white hover:bg-bora-50 text-xs font-bold text-slate-800 transition-all">
        ${t === '존댓말' ? '존댓말 (Polite)' : (t === '반말' ? '반말 (Casual)' : '명사 (Noun / Expression)')}
      </button>`).join('');
  }
}

function renderBuildUI() {
  const optsEl = document.getElementById('quiz-options');
  const selectedHtml = selectedBuildIndices.map((poolIdx, pos) => `<button onclick="removeBuildToken(${pos})" class="px-3 py-1.5 rounded-xl bg-bora-600 text-white text-xs font-extrabold">${escapeHtml(buildTokenPool[poolIdx].text)}</button>`).join('');
  const poolHtml = buildTokenPool.map((tok, poolIdx) => {
    const used = selectedBuildIndices.includes(poolIdx);
    return `<button onclick="addBuildToken(${poolIdx})" ${used ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all ${used ? 'bg-slate-100 text-slate-300 border-slate-100' : 'bg-white text-slate-800 border-bora-200 hover:bg-bora-50'}">${escapeHtml(tok.text)}</button>`;
  }).join('');
  optsEl.innerHTML = `
    <div class="min-h-[54px] p-3 rounded-2xl bg-slate-50 border border-dashed border-bora-300 flex flex-wrap gap-1.5 items-center">${selectedHtml || '<span class="text-[11px] text-slate-400">Tap blocks below...</span>'}</div>
    <div class="flex flex-wrap gap-1.5 pt-1">${poolHtml}</div>
    <div class="flex gap-2 pt-2">
      <button onclick="selectedBuildIndices=[]; renderBuildUI();" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold">Reset</button>
      <button onclick="checkBuildAnswer()" class="flex-1 py-2.5 rounded-xl bg-bora-600 text-white text-xs font-extrabold">Check Answer</button>
    </div>`;
}

function addBuildToken(poolIdx) {
  if (selectedBuildIndices.includes(poolIdx)) return;
  playSfx('tap'); selectedBuildIndices.push(poolIdx); renderBuildUI();
}
function removeBuildToken(pos) {
  playSfx('tap'); selectedBuildIndices.splice(pos, 1); renderBuildUI();
}

function checkBuildAnswer() {
  if (quizAnswered) return;
  const built = buildByChar
    ? selectedBuildIndices.map(i => buildTokenPool[i].text).join('')
    : selectedBuildIndices.map(i => buildTokenPool[i].text).join(' ');
  const target = buildByChar ? activeQuizLesson.korean.replace(/\s+/g, '') : activeQuizLesson.korean.trim();
  handleQuizResult(built === target);
}

function answerQuizChoice(chosenId, btnEl) {
  if (quizAnswered) return;
  const isOk = chosenId === activeQuizLesson.id;
  if (isOk) {
    document.querySelectorAll('.quiz-choice-btn').forEach(b => { b.disabled = true; });
    if (btnEl) btnEl.className = 'quiz-choice-btn w-full text-left p-3.5 rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-xs font-extrabold text-emerald-900 transition-all';
  } else if (btnEl) {
    btnEl.className = 'quiz-choice-btn w-full text-left p-3.5 rounded-2xl border-2 border-rose-400 bg-rose-50 text-xs font-extrabold text-rose-800 transition-all';
  }
  handleQuizResult(isOk);
}

function answerToneQuiz(chosenTone, btnEl) {
  if (quizAnswered) return;
  const isOk = chosenTone === activeQuizLesson.tone;
  if (isOk) {
    document.querySelectorAll('.quiz-choice-btn').forEach(b => { b.disabled = true; });
    if (btnEl) btnEl.className = 'quiz-choice-btn w-full text-left p-3.5 rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-xs font-extrabold text-emerald-900 transition-all';
  } else if (btnEl) {
    btnEl.className = 'quiz-choice-btn w-full text-left p-3.5 rounded-2xl border-2 border-rose-400 bg-rose-50 text-xs font-extrabold text-rose-800 transition-all';
  }
  handleQuizResult(isOk);
}

function handleQuizResult(isCorrect) {
  const fb = document.getElementById('quiz-feedback');
  const nextBtn = document.getElementById('quiz-next-btn');
  if (isCorrect) {
    quizAnswered = true; playSfx('ok');
    const id = activeQuizLesson.id;
    if (!state.quizPassed[id]) state.quizPassed[id] = {};
    const firstPass = !state.quizPassed[id][activeQuizMode];
    state.quizPassed[id][activeQuizMode] = true;
    if (state.mistakes[id]) delete state.mistakes[id];
    if (firstPass) awardXp(activeQuizMode === 'tone' ? 5 : 10);

    const reqPassed = ['meaning', 'listen', 'build'].every(m => state.quizPassed[id][m]);
    if (reqPassed && !state.completedLessons.includes(id)) {
      state.completedLessons.push(id);
      awardXp(10); triggerConfetti(); showToast('🎉 Lesson Completed! +10 Bonus XP');
    }
    saveState(); updateQuizProgressUI();

    fb.className = 'rounded-2xl p-3.5 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200';
    fb.innerHTML = `<i class="fa-solid fa-circle-check mr-1"></i>Correct! ${escapeHtml(activeQuizLesson.korean)} — ${escapeHtml(activeQuizLesson.meaning[state.lang] || activeQuizLesson.meaning.en)}`;
    fb.classList.remove('hidden');

    if (activeQuizMode === 'listen') { listenHintRevealed = true; updateQuizHeaderTextOnly(); }
    const remaining = ['meaning', 'listen', 'build'].find(m => !state.quizPassed[id][m]);
    nextBtn.textContent = remaining ? `Next Step: ${remaining.toUpperCase()} →` : (reqPassed ? 'Finish Lesson! ✓' : 'Next Bonus →');
    nextBtn.classList.remove('hidden');
  } else {
    playSfx('err');
    const id = activeQuizLesson.id;
    state.mistakes[id] = (state.mistakes[id] || 0) + 1;
    upsertWordbook(activeQuizLesson.korean, activeQuizLesson.roman, activeQuizLesson.meaning.en, activeQuizLesson.meaning.es, id, activeQuizLesson.audio_url, activeQuizLesson.meaning.vi || '', activeQuizLesson.meaning.id || '');
    saveState();
    fb.className = 'rounded-2xl p-3.5 text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200';
    fb.innerHTML = `<i class="fa-solid fa-circle-xmark mr-1"></i>Not quite! Saved to Today's Review & SRS.`;
    fb.classList.remove('hidden');
  }
}

function goNextQuizStep() {
  if (!activeQuizLesson) return;
  const p = state.quizPassed[activeQuizLesson.id] || {};
  const next = ['meaning', 'listen', 'build'].find(m => !p[m]);
  if (next) setQuizMode(next);
  else closeQuiz();
}

/* ============================================================
 * 롤플레이 (4대 시나리오 · 4개 국어 지원 + 현장 사진 배너)
 * ============================================================ */
const ROLEPLAY_SCENES = {
  cafe: {
    title: { en: '☕ Seongsu Cafe Roleplay', es: '☕ Roleplay: Café en Seongsu', vi: '☕ Nhập vai: Quán cà phê Seongsu', id: '☕ Roleplay: Kafe Seongsu' },
    loc: 'Seongsu-dong Cafe Street, Seoul',
    desc: {
      en: 'You are at the counter ready to order your coffee.',
      es: 'Estás en el mostrador listo para pedir tu café.',
      vi: 'Bạn đang đứng ở quầy sẵn sàng gọi cà phê.',
      id: 'Kamu sedang berada di kasir dan siap memesan kopi.'
    },
    img: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=80',
    steps: [
      {
        npc: '어서 오세요! 주문 도와드릴까요?',
        npcMean: { en: 'Welcome! May I take your order?', es: '¡Bienvenido! ¿Qué desea pedir?', vi: 'Xin chào! Bạn muốn gọi món gì ạ?', id: 'Selamat datang! Ada yang bisa saya bantu pesan?' },
        options: [
          { ko: '아아 한 잔 주세요.', mean: { en: 'One iced americano, please.', es: 'Un americano helado, por favor.', vi: 'Cho tôi một ly Americano đá ạ.', id: 'Tolong satu es Americano.' }, ok: true },
          { ko: '계산해 주세요.', mean: { en: 'Check, please.', es: 'La cuenta, por favor.', vi: 'Cho tôi thanh toán ạ.', id: 'Minta bon / tagihannya.' }, ok: false }
        ]
      },
      {
        npc: '드시고 가세요, 포장해 드릴까요?',
        npcMean: { en: 'For here or to go?', es: '¿Para tomar aquí o para llevar?', vi: 'Bạn uống tại quán hay gói mang đi ạ?', id: 'Minum di sini atau dibawa pulang?' },
        options: [
          { ko: '포장해 주세요.', mean: { en: 'To go, please.', es: 'Para llevar, por favor.', vi: 'Gói mang đi giúp tôi ạ.', id: 'Tolong dibungkus (bawa pulang).' }, ok: true },
          { ko: '여기서 내려 주세요.', mean: { en: 'Drop me off here.', es: 'Déjeme aquí, por favor.', vi: 'Cho tôi xuống ở đây ạ.', id: 'Turunkan saya di sini.' }, ok: false }
        ]
      },
      {
        npc: '네, 4,500원입니다. 카드 꽂아 주세요.',
        npcMean: { en: "That's 4,500 won. Insert your card.", es: 'Son 4,500 won. Inserte su tarjeta.', vi: 'Của bạn hết 4.500 won. Vui lòng cắm thẻ ạ.', id: 'Totalnya 4.500 won. Silakan masukkan kartu.' },
        options: [
          { ko: '감사합니다!', mean: { en: 'Thank you!', es: '¡Gracias!', vi: 'Cảm ơn ạ!', id: 'Terima kasih!' }, ok: true },
          { ko: '환승해야 해요?', mean: { en: 'Do I transfer?', es: '¿Hago transbordo?', vi: 'Tôi có cần chuyển tuyến không?', id: 'Apakah saya harus transit?' }, ok: false }
        ]
      }
    ]
  },
  restaurant: {
    title: { en: '🍢 Gwangjang Market Roleplay', es: '🍢 Roleplay: Mercado Gwangjang', vi: '🍢 Nhập vai: Chợ ẩm thực Gwangjang', id: '🍢 Roleplay: Pasar Gwangjang' },
    loc: 'Gwangjang Market, Jongno-gu',
    desc: {
      en: 'Ordering warm Korean street food at a lively stall.',
      es: 'Pidiendo comida callejera coreana en un puesto animado.',
      vi: 'Gọi món ăn đường phố Hàn Quốc tại một quầy hàng nhộn nhịp.',
      id: 'Memesan jajanan kaki lima Korea di kios pasar yang ramai.'
    },
    img: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=1000&q=80',
    steps: [
      {
        npc: '몇 분이세요?',
        npcMean: { en: 'How many people?', es: '¿Cuántas personas son?', vi: 'Bạn đi mấy người ạ?', id: 'Untuk berapa orang?' },
        options: [
          { ko: '두 명이에요.', mean: { en: 'Two people.', es: 'Somos dos personas.', vi: 'Chúng tôi đi hai người ạ.', id: 'Kami berdua.' }, ok: true },
          { ko: '몇 번 출구예요?', mean: { en: 'Which exit?', es: '¿Qué salida es?', vi: 'Cửa ra số mấy ạ?', id: 'Pintu keluar nomor berapa?' }, ok: false }
        ]
      },
      {
        npc: '뭐 드릴까요?',
        npcMean: { en: 'What can I get you?', es: '¿Qué les puedo servir?', vi: 'Bạn muốn dùng món gì ạ?', id: 'Mau pesan apa?' },
        options: [
          { ko: '떡볶이 1인분, 안 맵게 해 주세요.', mean: { en: '1 tteokbokki, not spicy.', es: '1 tteokbokki, sin picante.', vi: '1 phần tteokbokki, làm không cay ạ.', id: '1 porsi tteokbokki, tolong tidak pedas.' }, ok: true },
          { ko: '오트 밀크로 바꿀게요.', mean: { en: 'Switch to oat milk.', es: 'Cambiar a leche de avena.', vi: 'Đổi sang sữa yến mạch nhé.', id: 'Ganti pakai susu oat saja.' }, ok: false }
        ]
      },
      {
        npc: '맛있게 드셨어요?',
        npcMean: { en: 'Did you enjoy your meal?', es: '¿Disfrutaron la comida?', vi: 'Bạn ăn có ngon miệng không ạ?', id: 'Apakah makanannya enak?' },
        options: [
          { ko: '네! 계산해 주세요.', mean: { en: 'Yes! Check, please.', es: '¡Sí! La cuenta, por favor.', vi: 'Vâng! Cho tôi thanh toán ạ.', id: 'Ya! Tolong hitung tagihannya.' }, ok: true },
          { ko: '카톡 아이디 뭐예요?', mean: { en: 'KakaoTalk ID?', es: '¿Tu ID de KakaoTalk?', vi: 'ID KakaoTalk của bạn là gì?', id: 'Apa ID KakaoTalk kamu?' }, ok: false }
        ]
      }
    ]
  },
  transport: {
    title: { en: '🚇 Seoul Transit Roleplay', es: '🚇 Roleplay: Transporte en Seúl', vi: '🚇 Nhập vai: Tàu điện ngầm Seoul', id: '🚇 Roleplay: Transportasi Seoul' },
    loc: 'Seoul Metro & City Streets',
    desc: {
      en: 'Asking a local how to navigate to Myeongdong.',
      es: 'Preguntando a un local cómo llegar a Myeongdong.',
      vi: 'Hỏi người bản địa cách di chuyển đến Myeongdong.',
      id: 'Bertanya kepada warga lokal cara menuju Myeongdong.'
    },
    img: 'https://images.unsplash.com/photo-1538485399081-7191377e8241?auto=format&fit=crop&w=1000&q=80',
    steps: [
      {
        npc: '네, 무엇을 도와드릴까요?',
        npcMean: { en: 'Yes, how can I help?', es: 'Sí, ¿en qué puedo ayudarle?', vi: 'Vâng, tôi có thể giúp gì cho bạn ạ?', id: 'Ya, ada yang bisa saya bantu?' },
        options: [
          { ko: '지하철역이 어디예요?', mean: { en: 'Where is the subway station?', es: '¿Dónde está la estación de metro?', vi: 'Ga tàu điện ngầm ở đâu ạ?', id: 'Di mana stasiun subway-nya?' }, ok: true },
          { ko: '반찬 더 주세요.', mean: { en: 'More side dishes.', es: 'Más guarniciones.', vi: 'Cho thêm món ăn kèm ạ.', id: 'Tambah lauk pendamping.' }, ok: false }
        ]
      },
      {
        npc: '명동 가시려면 4호선 타세요.',
        npcMean: { en: 'Take Line 4 for Myeongdong.', es: 'Tome la Línea 4 hacia Myeongdong.', vi: 'Muốn đi Myeongdong thì bạn đi tuyến số 4 nhé.', id: 'Untuk ke Myeongdong, naik Jalur 4 ya.' },
        options: [
          { ko: '환승해야 해요?', mean: { en: 'Do I need to transfer?', es: '¿Necesito hacer transbordo?', vi: 'Tôi có cần chuyển tuyến không ạ?', id: 'Apakah saya harus transit?' }, ok: true },
          { ko: '소금빵 하나 주세요.', mean: { en: 'One salt bread.', es: 'Un pan de sal.', vi: 'Cho tôi 1 bánh mì muối.', id: 'Tolong satu roti garam.' }, ok: false }
        ]
      },
      {
        npc: '아니요, 직행이에요!',
        npcMean: { en: "No, it's direct!", es: '¡No, va directo!', vi: 'Không đâu, đi thẳng luôn đấy!', id: 'Tidak, langsung sampai!' },
        options: [
          { ko: '감사합니다!', mean: { en: 'Thank you!', es: '¡Gracias!', vi: 'Cảm ơn ạ!', id: 'Terima kasih!' }, ok: true },
          { ko: '진짜?', mean: { en: 'Really?', es: '¿En serio?', vi: 'Thật á?', id: 'Benarkah?' }, ok: false }
        ]
      }
    ]
  },
  shopping: {
    title: { en: '🛍️ Myeongdong Shopping Roleplay', es: '🛍️ Roleplay: Compras en Myeongdong', vi: '🛍️ Nhập vai: Mua sắm tại Myeongdong', id: '🛍️ Roleplay: Belanja di Myeongdong' },
    loc: 'Myeongdong Shopping Street, Seoul',
    desc: {
      en: 'Checking sizes, trying on clothes, and paying by card.',
      es: 'Preguntando tallas, probando ropa y pagando con tarjeta.',
      vi: 'Hỏi kích cỡ, thử quần áo và thanh toán bằng thẻ.',
      id: 'Mengecek ukuran, mencoba baju, dan membayar dengan kartu.'
    },
    img: 'https://images.unsplash.com/photo-1583833008338-31a6657917ab?auto=format&fit=crop&w=1000&q=80',
    steps: [
      {
        npc: '찾으시는 상품 있으세요?',
        npcMean: { en: 'Looking for anything?', es: '¿Busca algún producto en especial?', vi: 'Bạn đang tìm sản phẩm nào ạ?', id: 'Sedang mencari produk tertentu?' },
        options: [
          { ko: '더 큰 사이즈 있어요?', mean: { en: 'Do you have a bigger size?', es: '¿Tiene una talla más grande?', vi: 'Có size lớn hơn không ạ?', id: 'Apakah ada ukuran lebih besar?' }, ok: true },
          { ko: '물 좀 주세요.', mean: { en: 'Water, please.', es: 'Agua, por favor.', vi: 'Cho tôi xin chút nước ạ.', id: 'Tolong minta air minum.' }, ok: false }
        ]
      },
      {
        npc: '네, 여기 L 사이즈 있습니다.',
        npcMean: { en: 'Yes, here is size L.', es: 'Sí, aquí tiene la talla L.', vi: 'Vâng, đây là size L ạ.', id: 'Ya, ini ukuran L-nya.' },
        options: [
          { ko: '입어 봐도 돼요?', mean: { en: 'Can I try it on?', es: '¿Puedo probármelo?', vi: 'Tôi mặc thử được không ạ?', id: 'Bolehkah saya mencobanya?' }, ok: true },
          { ko: '밥 먹었어?', mean: { en: 'Have you eaten?', es: '¿Ya comiste?', vi: 'Cậu ăn cơm chưa?', id: 'Kamu sudah makan?' }, ok: false }
        ]
      },
      {
        npc: '결제는 어떻게 도와드릴까요?',
        npcMean: { en: 'How would you like to pay?', es: '¿Cómo le gustaría pagar?', vi: 'Bạn muốn thanh toán bằng cách nào ạ?', id: 'Mau bayar pakai metode apa?' },
        options: [
          { ko: '카드 돼요?', mean: { en: 'Do you take cards?', es: '¿Aceptan tarjeta?', vi: 'Ở đây có nhận thẻ không ạ?', id: 'Apakah bisa bayar pakai kartu?' }, ok: true },
          { ko: '막차 몇 시예요?', mean: { en: 'Last train time?', es: '¿Hora del último tren?', vi: 'Chuyến tàu cuối mấy giờ ạ?', id: 'Kereta terakhir jam berapa?' }, ok: false }
        ]
      }
    ]
  }
};
let activeRpKey = null, activeRpStep = 0;

function openRoleplay(key) {
  activeRpKey = key; activeRpStep = 0; isRpTransitioning = false;
  const sc = ROLEPLAY_SCENES[key];
  document.getElementById('rp-modal-title').textContent = sc.title[state.lang] || sc.title.en;
  const rpImg = document.getElementById('rp-scene-img');
  if (rpImg && sc.img) { rpImg.src = sc.img; rpImg.classList.remove('hidden'); }
  const rpLoc = document.getElementById('rp-scene-loc');
  if (rpLoc) rpLoc.innerHTML = `<i class="fa-solid fa-location-dot"></i><span>${escapeHtml(sc.loc || 'Seoul, Korea')}</span>`;
  const rpDesc = document.getElementById('rp-scene-desc');
  if (rpDesc) rpDesc.textContent = sc.desc[state.lang] || sc.desc.en || '';
  document.getElementById('rp-chat-log').innerHTML = '';
  document.getElementById('roleplay-modal').classList.remove('hidden');
  renderRoleplayStep();
}

function closeRoleplay() {
  stopAudioPlayback(); isRpTransitioning = false;
  document.getElementById('roleplay-modal').classList.add('hidden');
}

function renderRoleplayStep() {
  const sc = ROLEPLAY_SCENES[activeRpKey];
  const step = sc.steps[activeRpStep];
  const log = document.getElementById('rp-chat-log');
  const choices = document.getElementById('rp-choices');
  if (!step) {
    if (!state.roleplayDone[activeRpKey]) {
      state.roleplayDone[activeRpKey] = true; awardXp(15); triggerConfetti();
    }
    const statusEl = document.getElementById(`rp-status-${activeRpKey}`);
    if (statusEl) statusEl.textContent = '✓ Completed';
    choices.innerHTML = `<button onclick="closeRoleplay()" class="w-full py-3 rounded-2xl bg-emerald-600 text-white text-xs font-extrabold">Complete Roleplay! (+15 XP)</button>`;
    return;
  }
  const npcTranslation = step.npcMean[state.lang] || step.npcMean.en;
  log.innerHTML += `<div class="bg-white border border-bora-100 rounded-2xl rounded-tl-none p-3 max-w-[85%] shadow-sm"><p class="text-xs font-black text-slate-900">${escapeHtml(step.npc)}</p><p class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(npcTranslation)}</p></div>`;
  log.scrollTop = log.scrollHeight;
  speakText(step.npc, 0.95);
  const shuffled = [...step.options].sort(() => 0.5 - Math.random());
  choices.innerHTML = shuffled.map(opt => {
    const optMean = opt.mean[state.lang] || opt.mean.en;
    return `
      <button onclick="pickRoleplayOption(${opt.ok ? 'true' : 'false'}, '${escapeJsStr(opt.ko)}', this)" class="rp-opt-btn w-full text-left p-3 rounded-2xl border border-bora-200 bg-bora-50/60 hover:bg-bora-100 transition-all">
        <p class="text-xs font-black text-slate-900">${escapeHtml(opt.ko)}</p>
        <p class="text-[10px] text-slate-600">${escapeHtml(optMean)}</p>
      </button>`;
  }).join('');
}

function pickRoleplayOption(isOk, text, btnEl) {
  if (isRpTransitioning) return;
  if (!isOk) {
    playSfx('err');
    if (btnEl) btnEl.className = 'rp-opt-btn w-full text-left p-3 rounded-2xl border-2 border-rose-400 bg-rose-50 transition-all';
    showToast('Try the other natural response!');
    return;
  }
  isRpTransitioning = true;
  document.querySelectorAll('.rp-opt-btn').forEach(b => { b.disabled = true; });
  playSfx('ok');
  const log = document.getElementById('rp-chat-log');
  log.innerHTML += `<div class="ml-auto bg-bora-600 text-white rounded-2xl rounded-tr-none p-3 max-w-[85%] shadow-sm"><p class="text-xs font-black">${escapeHtml(text)}</p></div>`;
  log.scrollTop = log.scrollHeight;
  speakText(text, 1);
  activeRpStep += 1;
  setTimeout(() => { isRpTransitioning = false; renderRoleplayStep(); }, 650);
}

/* ============================================================
 * 공유 카드 & 고해상도 PNG 저장
 * ============================================================ */
let shareTextPayload = '';

function renderShareThemeChips() {
  const box = document.getElementById('share-theme-chips');
  if (!box) return;
  box.innerHTML = Object.entries(PHOTO_THEMES).map(([key, cfg]) => {
    const active = activeShareTheme === key;
    const label = cfg.label[state.lang] || cfg.label.en;
    return `<button type="button" onclick="selectShareTheme('${key}')" class="px-2 py-1 rounded-full text-[9px] font-extrabold shrink-0 backdrop-blur-md border transition-all ${active ? 'bg-white text-bora-800 border-white shadow-sm' : 'bg-white/15 text-white border-white/20 hover:bg-white/25'}">${escapeHtml(label)}</button>`;
  }).join('');
}

function applySharePhotoObj(photoObj) {
  activeSharePhotoObj = photoObj;
  const bgImg = document.getElementById('share-bg-img');
  const locEl = document.getElementById('share-location');
  const creditEl = document.getElementById('share-credit');
  if (photoObj && photoObj.url) {
    bgImg.src = photoObj.url;
    bgImg.classList.toggle('hidden', !shareUsePhotoBg);
    locEl.textContent = `📍 ${photoObj.loc || photoObj.title || 'Korea'}`;
    if (creditEl) {
      if (photoObj.credit) { creditEl.textContent = photoObj.credit; creditEl.classList.remove('hidden'); }
      else creditEl.classList.add('hidden');
    }
  } else {
    bgImg.classList.add('hidden');
    if (creditEl) creditEl.classList.add('hidden');
  }
  renderShareThemeChips();
}

function selectShareTheme(theme) {
  activeShareTheme = PHOTO_THEMES[theme] ? theme : 'palace';
  const pool = getPhotosForTheme(activeShareTheme);
  activeSharePhotoIdx = 0; shareUsePhotoBg = true;
  document.getElementById('share-bg-overlay')?.classList.toggle('opacity-0', false);
  applySharePhotoObj(pool[0]);
}

function cycleSharePhoto() {
  const pool = getPhotosForTheme(activeShareTheme);
  if (!pool.length) return;
  activeSharePhotoIdx = (activeSharePhotoIdx + 1) % pool.length;
  shareUsePhotoBg = true;
  document.getElementById('share-bg-overlay')?.classList.toggle('opacity-0', false);
  applySharePhotoObj(pool[activeSharePhotoIdx]);
}

function openShareCardFromGallery(theme, idx) {
  if (Date.now() - lastGallerySwipeTime < 220) return;
  const pool = getPhotosForTheme(theme);
  const photo = pool[idx] || pool[0];
  if (!photo) return;
  const all = getAllLessonsFlat();
  const picked = all.length ? all[hashString(photo.title || String(idx)) % all.length] : {
    korean: '안녕하세요!', roman: 'An-nyeong-ha-se-yo!', meaning: { en: 'Hello from Korea!', es: '¡Hola desde Corea!' }
  };
  activeShareTheme = theme; activeSharePhotoIdx = idx; shareUsePhotoBg = true;
  document.getElementById('share-ko').textContent = picked.korean;
  document.getElementById('share-roman').textContent = picked.roman || '';
  document.getElementById('share-meaning').textContent = picked.meaning[state.lang] || picked.meaning.en;
  document.getElementById('share-bg-overlay')?.classList.toggle('opacity-0', false);
  applySharePhotoObj(photo);
  shareTextPayload = `${picked.korean}\n${picked.roman || ''}\n${picked.meaning[state.lang] || picked.meaning.en}\n📍 ${photo.loc || photo.title}\n— Learn Korean free at borakorean.com`;
  document.getElementById('share-modal').classList.remove('hidden');
}

function openShareCardCurrent() {
  if (!activeQuizLesson) return;
  const ko = activeQuizLesson.korean, roman = activeQuizLesson.roman;
  const mean = activeQuizLesson.meaning[state.lang] || activeQuizLesson.meaning.en;
  const lm = getLandmarkForLesson(activeQuizLesson);
  activeShareTheme = lm.theme || TRACK_THEME_MAP[state.category] || 'palace';
  const pool = getPhotosForTheme(activeShareTheme);
  activeSharePhotoIdx = Math.max(0, pool.findIndex(p => p.url === lm.url));
  shareUsePhotoBg = true;
  document.getElementById('share-ko').textContent = ko;
  document.getElementById('share-roman').textContent = roman;
  document.getElementById('share-meaning').textContent = mean;
  document.getElementById('share-bg-overlay')?.classList.toggle('opacity-0', false);
  applySharePhotoObj({ url: lm.url, loc: lm.loc, title: lm.title || '', credit: lm.credit || '' });
  shareTextPayload = `${ko}\n${roman}\n${mean}\n📍 ${lm.loc}\n— Learn Korean free at borakorean.com`;
  document.getElementById('share-modal').classList.remove('hidden');
}

function toggleSharePhotoBg() {
  shareUsePhotoBg = !shareUsePhotoBg;
  document.getElementById('share-bg-img')?.classList.toggle('hidden', !shareUsePhotoBg);
  document.getElementById('share-bg-overlay')?.classList.toggle('opacity-0', !shareUsePhotoBg);
  const btn = document.getElementById('share-bg-toggle');
  if (btn) btn.innerHTML = shareUsePhotoBg ? '<i class="fa-solid fa-image text-[10px]"></i>Photo' : '<i class="fa-solid fa-palette text-[10px]"></i>Color';
}

function closeShareCard() { document.getElementById('share-modal').classList.add('hidden'); }

function copyShareText() {
  const ta = document.createElement('textarea');
  ta.value = shareTextPayload;
  ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); showToast('Copied share text!'); } catch (e) { showToast('Copy failed.'); }
  ta.remove();
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function downloadSharePng() {
  const ko = document.getElementById('share-ko').textContent;
  const roman = document.getElementById('share-roman').textContent;
  const mean = document.getElementById('share-meaning').textContent;
  const loc = document.getElementById('share-location').textContent;
  const credit = activeSharePhotoObj?.credit || '';
  const bgUrl = (shareUsePhotoBg && activeSharePhotoObj?.url) ? activeSharePhotoObj.url : '';

  const renderAndSave = (imgEl) => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1080;
    const ctx = c.getContext('2d');
    if (imgEl) {
      const ratio = Math.max(c.width / imgEl.width, c.height / imgEl.height);
      const w = imgEl.width * ratio, h = imgEl.height * ratio;
      ctx.drawImage(imgEl, (c.width - w) / 2, (c.height - h) / 2, w, h);
      const ov = ctx.createLinearGradient(0, 0, 0, 1080);
      ov.addColorStop(0, 'rgba(15,23,42,0.45)'); ov.addColorStop(0.5, 'rgba(15,23,42,0.52)'); ov.addColorStop(1, 'rgba(15,23,42,0.88)');
      ctx.fillStyle = ov; ctx.fillRect(0, 0, 1080, 1080);
    } else {
      const g = ctx.createLinearGradient(0, 0, 1080, 1080);
      g.addColorStop(0, '#4c1d95'); g.addColorStop(0.55, '#7c3aed'); g.addColorStop(1, '#312e81');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1080);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = 'bold 34px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('borakorean.com', 540, 120);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 76px "Noto Sans KR", Inter, sans-serif';
    const koLines = wrapCanvasText(ctx, ko, 900);
    let y = 440 - ((koLines.length - 1) * 45);
    koLines.forEach(ln => { ctx.fillText(ln, 540, y); y += 98; });
    ctx.fillStyle = '#ede9fe'; ctx.font = '600 32px Inter, sans-serif';
    ctx.fillText(roman, 540, y + 18);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 42px Inter, sans-serif';
    const mLines = wrapCanvasText(ctx, mean, 880);
    let my = y + 95;
    mLines.forEach(ln => { ctx.fillText(ln, 540, my); my += 56; });
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '600 28px Inter, sans-serif';
    ctx.fillText(loc, 540, 940);
    if (credit) { ctx.fillStyle = 'rgba(255,255,255,0.58)'; ctx.font = '500 20px Inter, sans-serif'; ctx.fillText(credit, 540, 982); }
    const a = document.createElement('a'); a.download = 'borakorean-card.png';
    try { a.href = c.toDataURL('image/png'); a.click(); showToast('Saved borakorean-card.png!'); }
    catch (err) { renderAndSave(null); }
  };

  if (bgUrl) {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => renderAndSave(img); img.onerror = () => renderAndSave(null);
    img.src = bgUrl;
  } else renderAndSave(null);
}