// v5.5 Listen Place UI (extracted from listen.js to keep modules <= 400 lines)

import { getPrefs, getState, updatePrefs } from './store.js';
import { getSurahMeta } from './db.js';
import { t, formatNum } from './i18n.js';
import { navigateTo } from './router.js';
import {
  RECITERS, fmtAudioSec, getReciter, playAyah, playNextAyah, playPrevAyah,
  seekAudioRatio, setAudioRate, stopPlayback, togglePlayPause
} from './listen.js';
import { openAudioControlsDialog } from './audio-controls.js';

export function syncListenTimeUi() {
  const st = getState();
  const scrub = document.getElementById('listenScrub');
  const timeEl = document.getElementById('listenTime');
  if (scrub && st.audioDuration > 0) scrub.value = String(Math.round((st.audioPosition / st.audioDuration) * 100));
  if (timeEl) timeEl.textContent = `${fmtAudioSec(st.audioPosition)} / ${fmtAudioSec(st.audioDuration)}`;
}

export function renderListenPlace() {
  const root = document.getElementById('listenRoot');
  if (!root) return;
  const prefs = getPrefs();
  const st = getState();
  const [s, v] = (st.playingAyah || `${prefs.currentSurah}:${prefs.currentVerse}`).split(':').map(Number);
  const meta = getSurahMeta(s);
  const reciter = getReciter(prefs.reciterId);
  root.innerHTML = '';

  const nowDiv = document.createElement('div');
  nowDiv.className = 'player-now';
  nowDiv.innerHTML = `
    <div class="ruled-row-title">${meta ? meta.name : ''} · ${t('versesLabel')} ${formatNum(v)}</div>
    <div class="ruled-row-sub">${reciter.name}${prefs.multiReciterEnabled ? ` + ${getReciter(prefs.secondaryReciterId).name}` : ''}</div>
    <input id="listenScrub" class="player-scrubber" type="range" min="0" max="100" value="${st.audioDuration ? Math.round((st.audioPosition / st.audioDuration) * 100) : 0}" aria-label="Seek">
    <div class="ledger-more-row">
      <span id="listenTime" class="ruled-row-meta tabular">${fmtAudioSec(st.audioPosition)} / ${fmtAudioSec(st.audioDuration)}</span>
      <div class="chip-strip">
        <button id="listenControlsBtn" class="btn-text" type="button">${t('audioControls')}</button>
        <button id="listenLibraryBtn" class="btn-text" type="button">${t('navLibrary')}</button>
      </div>
    </div>
    <div class="player-controls">
      <button id="listenPrevBtn" class="icon-btn" type="button" aria-label="Previous ayah"><svg class="icon"><use href="#i-prev"/></svg></button>
      <button id="listenPlayBtn" class="btn-accent" type="button">${st.isAudioPlaying ? t('pauseAyah') : t('playAyah')}</button>
      <button id="listenStopBtn" class="btn-line" type="button">${t('stopAudio')}</button>
      <button id="listenNextBtn" class="icon-btn" type="button" aria-label="Next ayah"><svg class="icon"><use href="#i-next"/></svg></button>
    </div>`;
  root.appendChild(nowDiv);
  document.getElementById('listenPrevBtn')?.addEventListener('click', playPrevAyah);
  document.getElementById('listenPlayBtn')?.addEventListener('click', togglePlayPause);
  document.getElementById('listenStopBtn')?.addEventListener('click', () => stopPlayback());
  document.getElementById('listenNextBtn')?.addEventListener('click', playNextAyah);
  document.getElementById('listenControlsBtn')?.addEventListener('click', () => openAudioControlsDialog(s));
  document.getElementById('listenLibraryBtn')?.addEventListener('click', () => navigateTo('library'));
  document.getElementById('listenScrub')?.addEventListener('input', (e) => seekAudioRatio(Number(e.target.value) / 100));

  const ctrlHead = document.createElement('div');
  ctrlHead.className = 'section-head';
  ctrlHead.textContent = `${t('settingsSpeed')} & ${t('settingsRepeat')}`;
  root.appendChild(ctrlHead);
  const speedStrip = document.createElement('div');
  speedStrip.className = 'chip-strip';
  speedStrip.style.marginTop = '12px';
  for (const r of [0.5, 0.75, 1.0, 1.25, 1.5, 2.0]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `chip-btn tabular${Number(prefs.playbackRate) === r ? ' is-active' : ''}`;
    b.textContent = `${r}x`;
    b.addEventListener('click', () => { updatePrefs({ playbackRate: r }, 'speed'); setAudioRate(r); renderListenPlace(); });
    speedStrip.appendChild(b);
  }
  root.appendChild(speedStrip);

  const recHead = document.createElement('div');
  recHead.className = 'section-head';
  recHead.textContent = t('settingsReciter');
  root.appendChild(recHead);
  const list = document.createElement('div');
  list.className = 'ruled-list';
  for (const rec of RECITERS) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'ruled-row';
    row.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-title">${rec.name}</div><div class="ruled-row-sub">${rec.arabic} · ${rec.style}</div></span><span class="ruled-row-meta">${rec.id === prefs.reciterId ? t('on') : ''}</span>`;
    row.addEventListener('click', () => {
      updatePrefs({ reciterId: rec.id }, 'reciter');
      if (st.isAudioPlaying) playAyah(s, v, { scope: st.playbackScope || 'single' });
      else renderListenPlace();
    });
    list.appendChild(row);
  }
  root.appendChild(list);
}
