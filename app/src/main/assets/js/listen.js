// v5.5 Listen Engine: Single-Ayah vs Surah/Range Scope, Multi-Reciter Chaining, Pause/Stop & Media Notification

import { getPrefs, getState, setState, updatePrefs } from './store.js';
import { dbGet, getSurahMeta, pageOf } from './db.js';
import { t } from './i18n.js';
import { showToast, stopNativeMediaNotification, updateNativeMediaState } from './bridge.js';
import { openPage, syncLeafPlayingAyah } from './leaf.js';
import { showReveal } from './leaf-gestures.js';
import { RECITERS, getReciter, pad3 } from './listen-catalog.js';

export { RECITERS, getReciter };

const audioEl = new Audio();
let activeBlobUrl = null;
let playToken = 0;
let delayTimer = null;
let ayahRepeatsLeft = 0;
let rangeRepeatsLeft = 0;
let activeRange = null; // { startS, startV, endS, endV }

function clearDelay() {
  if (delayTimer) {
    clearTimeout(delayTimer);
    delayTimer = null;
  }
}

function compareRef(s1, v1, s2, v2) {
  return s1 !== s2 ? s1 - s2 : v1 - v2;
}

function resolveAyahRepeats(prefs) {
  if (prefs.repeatMode === 'ayah') return 0; // infinite
  const n = Number(prefs.ayahRepeatCount);
  if (Number.isFinite(n) && n >= 0) return n;
  if (prefs.repeatMode === '3') return 3;
  if (prefs.repeatMode === '5') return 5;
  return 1;
}

function resolveRangeRepeats(prefs) {
  const n = Number(prefs.rangeRepeatCount);
  if (Number.isFinite(n) && n >= 0) return n;
  return 1;
}

function nextVerseRef(s, v) {
  const meta = getSurahMeta(s);
  if (meta && v < meta.verses) return [s, v + 1];
  if (s < 114) return [s + 1, 1];
  return null;
}

function prevVerseRef(s, v) {
  if (v > 1) return [s, v - 1];
  if (s > 1) {
    const pm = getSurahMeta(s - 1);
    return [s - 1, pm ? pm.verses : 1];
  }
  return null;
}

export function initAudioEngine() {
  audioEl.preload = 'auto';

  audioEl.addEventListener('timeupdate', () => {
    setState({
      audioPosition: audioEl.currentTime || 0,
      audioDuration: audioEl.duration || 0
    }, 'audio-time');
  });

  audioEl.addEventListener('play', () => {
    setState({ isAudioPlaying: true }, 'audio-play');
    pushNativeMedia();
  });

  audioEl.addEventListener('pause', () => {
    setState({ isAudioPlaying: false }, 'audio-pause');
    pushNativeMedia();
  });

  audioEl.addEventListener('ended', () => handleTrackEnded());

  window.onNativeMediaAction = (action) => {
    if (action === 'toggle') togglePlayPause();
    else if (action === 'play') togglePlayPause();
    else if (action === 'pause') pausePlayback();
    else if (action === 'next') playNextAyah();
    else if (action === 'prev') playPrevAyah();
    else if (action === 'stop') stopPlayback();
  };

  window.onNativeMediaSeek = (seekMs) => {
    if (audioEl.duration && !isNaN(audioEl.duration)) {
      audioEl.currentTime = Math.max(0, Math.min(audioEl.duration, Number(seekMs) / 1000));
    }
  };
}

export function getActiveRange() { return activeRange; }

export function seekAudioRatio(ratio) {
  if (!audioEl.duration || isNaN(audioEl.duration)) return;
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
  audioEl.currentTime = audioEl.duration * clamped;
}

export function setAudioRate(rate) {
  audioEl.playbackRate = Number(rate) || 1.0;
}

export function hideAudioBar() {
  if (getState().audioBarVisible) setState({ audioBarVisible: false }, 'audio-bar');
}

export async function playSurah(surahNum, startVerse = 1) {
  const s = Math.max(1, Math.min(114, Number(surahNum) || 1));
  const meta = getSurahMeta(s);
  const v = Math.max(1, Math.min(meta ? meta.verses : 1, Number(startVerse) || 1));
  activeRange = null;
  const rRep = resolveRangeRepeats(getPrefs());
  rangeRepeatsLeft = rRep === 0 ? -1 : Math.max(0, rRep - 1);
  return playAyah(s, v, { scope: 'surah', revealOnLeaf: false, keepCounters: false });
}

export async function playRange(startS, startV, endS, endV) {
  const s1 = Math.max(1, Math.min(114, Number(startS) || 1));
  const s2 = Math.max(1, Math.min(114, Number(endS) || s1));
  const m1 = getSurahMeta(s1);
  const m2 = getSurahMeta(s2);
  let v1 = Math.max(1, Math.min(m1 ? m1.verses : 1, Number(startV) || 1));
  let v2 = Math.max(1, Math.min(m2 ? m2.verses : 1, Number(endV) || 1));
  let rs = s1;
  let re = s2;
  if (compareRef(rs, v1, re, v2) > 0) { [rs, re] = [re, rs]; [v1, v2] = [v2, v1]; }
  activeRange = { startS: rs, startV: v1, endS: re, endV: v2 };
  const rRep = resolveRangeRepeats(getPrefs());
  rangeRepeatsLeft = rRep === 0 ? -1 : Math.max(0, rRep - 1);
  return playAyah(rs, v1, { scope: 'range', revealOnLeaf: false, keepCounters: false });
}

export async function playAyah(surahNum, verseNum, {
  scope = 'single',
  revealOnLeaf = false,
  phase = null,
  keepCounters = false
} = {}) {
  clearDelay();
  const s = Math.max(1, Math.min(114, Number(surahNum) || 1));
  const meta = getSurahMeta(s);
  const v = Math.max(1, Math.min(meta ? meta.verses : 1, Number(verseNum) || 1));
  const prefs = getPrefs();
  const st = getState();
  const key = `${s}:${v}`;
  const token = ++playToken;

  const isMulti = !!prefs.multiReciterEnabled;
  const resolvedPhase = phase || (isMulti && prefs.multiReciterOrder === 'tr-only' ? 'secondary' : 'primary');
  const recId = resolvedPhase === 'secondary' ? (prefs.secondaryReciterId || 'en.ibrahimwalk') : prefs.reciterId;
  const reciter = getReciter(recId);

  if (!keepCounters) {
    const aRep = resolveAyahRepeats(prefs);
    ayahRepeatsLeft = aRep === 0 ? -1 : Math.max(0, aRep - 1);
    if (scope === 'single') activeRange = null;
  }

  const showBar = st.place === 'leaf' && prefs.readingMode === 'surah';
  setState({
    playingAyah: key,
    playbackScope: scope,
    audioPhase: resolvedPhase,
    audioBarVisible: showBar || st.audioBarVisible
  }, 'audio-target');
  updatePrefs({ currentSurah: s, currentVerse: v }, 'audio-target');
  syncLeafPlayingAyah(key);

  if (st.place === 'leaf' && prefs.readingMode === 'leaf') {
    const targetPage = pageOf(s, v);
    if (targetPage !== prefs.currentPage) openPage(targetPage);
    if (revealOnLeaf) showReveal(true);
  }

  const rec = await dbGet('ayah_audio', `${reciter.id}_${s}_${v}`);
  if (token !== playToken) return;
  if (rec && rec.blob) {
    if (activeBlobUrl) URL.revokeObjectURL(activeBlobUrl);
    activeBlobUrl = URL.createObjectURL(rec.blob);
    if (await tryPlaySrc(activeBlobUrl, prefs.playbackRate)) return;
    if (token !== playToken) return;
  }

  if (reciter.id === 'ar.alafasy' && (s === 1 || (s >= 112 && s <= 114))) {
    const localPath = `audio/ayah/${pad3(s)}${pad3(v)}.mp3`;
    try {
      const head = await fetch(localPath, { method: 'HEAD' });
      if (token !== playToken) return;
      if (head.ok && await tryPlaySrc(localPath, prefs.playbackRate)) return;
    } catch (_) {}
  }

  if (token !== playToken) return;
  const urls = [reciter.ayahUrl(s, v), reciter.ayahBackupUrl(s, v)].filter(Boolean);
  for (const url of urls) {
    if (await tryPlaySrc(url, prefs.playbackRate)) return;
    if (token !== playToken) return;
  }

  setState({ isAudioPlaying: false }, 'audio-error');
  showToast(t('wbwAudioError'));
}

async function tryPlaySrc(src, rate) {
  try {
    audioEl.src = src;
    audioEl.playbackRate = Number(rate) || 1.0;
    await audioEl.play();
    return true;
  } catch (_) {
    return false;
  }
}

export function pausePlayback() {
  clearDelay();
  audioEl.pause();
}

export function togglePlayPause() {
  const st = getState();
  const prefs = getPrefs();
  if (st.isAudioPlaying) {
    pausePlayback();
    return;
  }
  if (audioEl.src && st.playingAyah) {
    audioEl.playbackRate = Number(prefs.playbackRate) || 1.0;
    audioEl.play().catch(() => {
      const [s, v] = st.playingAyah.split(':').map(Number);
      playAyah(s, v, { scope: st.playbackScope || 'single', keepCounters: true });
    });
    return;
  }
  playAyah(prefs.currentSurah, prefs.currentVerse, { scope: st.playbackScope || 'single' });
}

export function stopPlayback({ hideBar = false } = {}) {
  clearDelay();
  playToken++;
  audioEl.pause();
  try { audioEl.currentTime = 0; } catch (_) {}
  const patch = {
    isAudioPlaying: false,
    playingAyah: null,
    audioPosition: 0,
    audioDuration: 0,
    audioPhase: 'primary'
  };
  if (hideBar) patch.audioBarVisible = false;
  setState(patch, 'audio-stop');
  syncLeafPlayingAyah(null);
  stopNativeMediaNotification();
}

export function playNextAyah() {
  const st = getState();
  const key = st.playingAyah || `${getPrefs().currentSurah}:${getPrefs().currentVerse}`;
  const [s, v] = key.split(':').map(Number);
  const nxt = nextVerseRef(s, v);
  if (nxt) playAyah(nxt[0], nxt[1], { scope: st.playbackScope || 'single', keepCounters: false });
  else stopPlayback();
}

export function playPrevAyah() {
  const st = getState();
  const key = st.playingAyah || `${getPrefs().currentSurah}:${getPrefs().currentVerse}`;
  const [s, v] = key.split(':').map(Number);
  const prv = prevVerseRef(s, v);
  if (prv) playAyah(prv[0], prv[1], { scope: st.playbackScope || 'single', keepCounters: false });
}

function scheduleNext(fn) {
  const sec = Math.max(0, Number(getPrefs().ayahDelaySec) || 0);
  if (sec <= 0) { fn(); return; }
  const token = playToken;
  delayTimer = setTimeout(() => {
    delayTimer = null;
    if (token === playToken) fn();
  }, sec * 1000);
}

function handleTrackEnded() {
  const prefs = getPrefs();
  const st = getState();
  const key = st.playingAyah || `${prefs.currentSurah}:${prefs.currentVerse}`;
  const [s, v] = key.split(':').map(Number);
  const scope = st.playbackScope || 'single';

  // Chain secondary reciter (e.g. Ibrahim Walk) right after primary on the same ayah
  if (prefs.multiReciterEnabled && prefs.multiReciterOrder !== 'tr-only' && st.audioPhase === 'primary') {
    playAyah(s, v, { scope, phase: 'secondary', keepCounters: true });
    return;
  }

  // Repeat current ayah if configured
  if (ayahRepeatsLeft === -1) {
    scheduleNext(() => playAyah(s, v, { scope, keepCounters: true }));
    return;
  }
  if (ayahRepeatsLeft > 0) {
    ayahRepeatsLeft--;
    scheduleNext(() => playAyah(s, v, { scope, keepCounters: true }));
    return;
  }

  // Single-ayah click ALWAYS stops after finishing this ayah!
  if (scope === 'single') {
    stopPlayback({ hideBar: false });
    return;
  }

  const nextAyahRep = resolveAyahRepeats(prefs);
  const resetAyahCounters = () => {
    ayahRepeatsLeft = nextAyahRep === 0 ? -1 : Math.max(0, nextAyahRep - 1);
  };

  if (scope === 'range' && activeRange) {
    const nxt = nextVerseRef(s, v);
    if (nxt && compareRef(nxt[0], nxt[1], activeRange.endS, activeRange.endV) <= 0) {
      resetAyahCounters();
      scheduleNext(() => playAyah(nxt[0], nxt[1], { scope: 'range', keepCounters: true }));
      return;
    }
    if (rangeRepeatsLeft === -1 || rangeRepeatsLeft > 0) {
      if (rangeRepeatsLeft > 0) rangeRepeatsLeft--;
      resetAyahCounters();
      scheduleNext(() => playAyah(activeRange.startS, activeRange.startV, { scope: 'range', keepCounters: true }));
      return;
    }
    stopPlayback({ hideBar: false });
    return;
  }

  // scope === 'surah'
  const meta = getSurahMeta(s);
  if (meta && v < meta.verses) {
    resetAyahCounters();
    scheduleNext(() => playAyah(s, v + 1, { scope: 'surah', keepCounters: true }));
    return;
  }
  if (prefs.autoAdvanceSurah && s < 114) {
    resetAyahCounters();
    scheduleNext(() => playAyah(s + 1, 1, { scope: 'surah', keepCounters: true }));
    return;
  }
  if (rangeRepeatsLeft === -1 || rangeRepeatsLeft > 0) {
    if (rangeRepeatsLeft > 0) rangeRepeatsLeft--;
    resetAyahCounters();
    scheduleNext(() => playAyah(s, 1, { scope: 'surah', keepCounters: true }));
    return;
  }
  stopPlayback({ hideBar: false });
}

function pushNativeMedia() {
  const st = getState();
  if (!st.playingAyah) return;
  const [s, v] = st.playingAyah.split(':').map(Number);
  const meta = getSurahMeta(s);
  const prefs = getPrefs();
  const reciter = getReciter(st.audioPhase === 'secondary' ? prefs.secondaryReciterId : prefs.reciterId);
  updateNativeMediaState({
    surah: s, verse: v,
    surahName: meta ? meta.name : `Surah ${s}`,
    surahArabic: meta ? meta.arabic : '',
    reciterName: reciter.name,
    isPlaying: st.isAudioPlaying,
    positionMs: (audioEl.currentTime || 0) * 1000,
    durationMs: (audioEl.duration || 0) * 1000,
    playbackRate: prefs.playbackRate
  });
}

export function fmtAudioSec(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
