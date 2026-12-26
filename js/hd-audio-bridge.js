/**
 * BoraKorean — HD AI Audio Bridge (자동 생성됨 by hd_voice_robot.py v2.0.0)
 * index.html의 ./js/tools.js 아래에 <script src="./js/hd-audio-bridge.js"></script> 를 추가하세요.
 * - audio/hd_manifest.json을 로드해 window.speakText() 호출을 HD MP3로 자동 업그레이드합니다.
 * - 오프라인이거나 미등록 문장은 기존 Web Speech API(ko-KR TTS)로 자동 폴백합니다.
 * - index.html의 #quiz-audio-badge 및 관리자 콘솔 #audio-hd-count 상태를 실시간 갱신합니다.
 */
(function initBoraHdAudioBridge() {
  const MANIFEST_URL = "./audio/hd_manifest.json";
  let manifest = null;
  let activeAudio = null;
  let origSpeakText = null;

  function cleanAndNormalize(text) {
    try {
      let s = String(text || '').trim();
      s = s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ');
      s = s.replace(/\s*[\(\[\{（][^\)\]\}]*[\)\]\}）]\s*/g, ' ');
      s = s.replace(/\//g, ', ').replace(/[*_`~#<>]/g, '');
      s = s.replace(/[^\uAC00-\uD7A3a-zA-Z0-9\s]/g, '');
      return s.replace(/\s+/g, ' ').trim().toLowerCase();
    } catch (e) {
      return String(text || '').trim().toLowerCase();
    }
  }

  function findHdEntry(text) {
    if (!manifest || !manifest.byText) return null;
    const key = cleanAndNormalize(text);
    return manifest.byText[key] || null;
  }

  function updateConsoleAndBadge() {
    try {
      if (!manifest) return;
      const count = manifest.count || Object.keys(manifest.items || {}).length;
      const voiceNameEl = document.getElementById('audio-voice-name');
      if (voiceNameEl) {
        voiceNameEl.textContent = '🎙️ HD AI: ' + (manifest.defaultVoice || 'ko-KR-SunHiNeural');
      }
      const hdCountEl = document.getElementById('audio-hd-count');
      if (hdCountEl) {
        const cur = hdCountEl.textContent || 'HD: 0';
        hdCountEl.textContent = cur.replace(/HD:\s*\d+/, 'HD: ' + count);
        hdCountEl.classList.remove('bg-bora-100', 'text-bora-700');
        hdCountEl.classList.add('bg-emerald-100', 'text-emerald-700');
      }
      refreshQuizAudioBadge();
    } catch (e) {}
  }

  function refreshQuizAudioBadge() {
    try {
      const badge = document.getElementById('quiz-audio-badge');
      const koEl = document.getElementById('quiz-korean');
      if (!badge || !koEl) return;
      const entry = findHdEntry(koEl.textContent);
      if (entry) {
        badge.textContent = 'HD AI';
        badge.className = 'text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200';
      } else {
        badge.textContent = 'TTS';
        badge.className = 'text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-slate-200/80 text-slate-600';
      }
    } catch (e) {}
  }

  function stopActiveAudio() {
    try {
      if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio = null;
      }
    } catch (e) {}
  }

  function fallbackSpeak(text, rate) {
    if (typeof origSpeakText === 'function') {
      return origSpeakText(text, rate);
    }
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        u.rate = rate || 1;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  function hookSpeakText() {
    if (window.speakText && window.speakText.__boraHdWrapped) return;
    origSpeakText = typeof window.speakText === 'function' ? window.speakText : null;

    const wrapped = function (text, rate = 1) {
      const entry = findHdEntry(text);
      if (!entry) {
        return fallbackSpeak(text, rate);
      }

      stopActiveAudio();
      try {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      } catch (e) {}

      // 느린 전용 MP3가 있고 요청 배속이 0.75 이하이면 원음 느린 파일 우선 재생
      const useSlowFile = Boolean(entry.slowUrl && Number(rate) <= 0.75);
      const src = useSlowFile ? entry.slowUrl : entry.url;
      const audio = new Audio(src);
      audio.playbackRate = useSlowFile ? 1.0 : Math.max(0.5, Math.min(1.5, Number(rate) || 1));
      activeAudio = audio;

      audio.addEventListener('error', () => {
        fallbackSpeak(text, rate);
      }, { once: true });

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => fallbackSpeak(text, rate));
      }
    };

    wrapped.__boraHdWrapped = true;
    window.speakText = wrapped;
    window.BoraHdAudio = {
      hasHd: (text) => Boolean(findHdEntry(text)),
      getManifest: () => manifest,
      refreshBadge: refreshQuizAudioBadge,
      stop: stopActiveAudio,
    };
  }

  async function boot() {
    hookSpeakText();
    // 퀴즈 문장이 바뀔 때마다 HD AI / TTS 배지 자동 갱신
    const koEl = document.getElementById('quiz-korean');
    if (koEl && typeof MutationObserver !== 'undefined') {
      new MutationObserver(refreshQuizAudioBadge).observe(koEl, { childList: true, characterData: true, subtree: true });
    }

    try {
      const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
      if (!res.ok) return;
      manifest = await res.json();
      updateConsoleAndBadge();
    } catch (e) {
      // 로컬 file:// 또는 매니페스트 미생성 환경에서는 조용히 기본 TTS 유지
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
