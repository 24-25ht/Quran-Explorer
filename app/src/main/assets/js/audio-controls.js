// v5.5 Enhanced Audio Controls Dialog (with Multiple Reciters) & Persistent Legacy Audio Bar

import { getPrefs, getState, updatePrefs } from './store.js';
import { dataCache, getSurahMeta } from './db.js';
import { getAllReciters, getReciterMeta } from './catalog.js';
import { t, formatNum } from './i18n.js';
import { closeDialog, openModalShell, refreshOpenModalLayout, showToast } from './bridge.js';
import {
  fmtAudioSec, playNextAyah, playPrevAyah, playRange,
  seekAudioRatio, stopPlayback, togglePlayPause
} from './listen.js';

let barWired = false;

export function initLegacyAudioBar() {
  const bar = document.getElementById('legacyAudioBar');
  if (!bar || barWired) return;
  barWired = true;
  bar.innerHTML = `
    <div class="legacy-bar-top">
      <div class="legacy-bar-info">
        <div class="legacy-bar-title" id="legacyBarTitle"></div>
        <div class="legacy-bar-sub" id="legacyBarSub"></div>
      </div>
      <span class="legacy-bar-badge" id="legacyBarScope"></span>
      <button type="button" class="icon-btn legacy-bar-close" id="legacyBarCloseBtn" aria-label="Close player">
        <svg class="icon"><use href="#i-close"/></svg>
      </button>
    </div>
    <div class="legacy-bar-progress">
      <input type="range" min="0" max="100" value="0" id="legacyBarScrub" class="legacy-bar-scrub" aria-label="Seek">
      <span class="legacy-bar-time tabular" id="legacyBarTime">0:00 / 0:00</span>
    </div>
    <div class="legacy-bar-controls">
      <button type="button" class="icon-btn" id="legacyBarPrevBtn" aria-label="Previous ayah"><svg class="icon"><use href="#i-prev"/></svg></button>
      <button type="button" class="btn-accent legacy-bar-play" id="legacyBarPlayBtn" data-testid="legacy-bar-play-btn"><svg class="icon"><use href="#i-play"/></svg><span id="legacyBarPlayTxt"></span></button>
      <button type="button" class="icon-btn legacy-bar-stop" id="legacyBarStopBtn" data-testid="legacy-bar-stop-btn" aria-label="Stop"><svg class="icon"><use href="#i-stop"/></svg></button>
      <button type="button" class="icon-btn" id="legacyBarNextBtn" aria-label="Next ayah"><svg class="icon"><use href="#i-next"/></svg></button>
      <button type="button" class="icon-btn" id="legacyBarCtrlBtn" data-testid="legacy-bar-controls-btn" aria-label="Audio controls"><svg class="icon"><use href="#i-sliders"/></svg></button>
    </div>`;

  bar.querySelector('#legacyBarPrevBtn').addEventListener('click', playPrevAyah);
  bar.querySelector('#legacyBarPlayBtn').addEventListener('click', togglePlayPause);
  bar.querySelector('#legacyBarStopBtn').addEventListener('click', () => stopPlayback({ hideBar: false }));
  bar.querySelector('#legacyBarNextBtn').addEventListener('click', playNextAyah);
  bar.querySelector('#legacyBarCloseBtn').addEventListener('click', () => stopPlayback({ hideBar: true }));
  bar.querySelector('#legacyBarCtrlBtn').addEventListener('click', () => openAudioControlsDialog(getPrefs().currentSurah));
  bar.querySelector('#legacyBarScrub').addEventListener('input', (e) => seekAudioRatio(Number(e.target.value) / 100));
  syncLegacyAudioBar();
}

export function syncLegacyAudioBar() {
  const bar = document.getElementById('legacyAudioBar');
  const leafPlace = document.getElementById('place-leaf');
  if (!bar) return;
  const st = getState();
  const prefs = getPrefs();
  const shouldShow = st.place === 'leaf' && prefs.readingMode === 'surah' && !!st.audioBarVisible;
  bar.hidden = !shouldShow;
  if (leafPlace) leafPlace.classList.toggle('has-audio-bar', shouldShow);
  if (!shouldShow) return;

  const key = st.playingAyah || `${prefs.currentSurah}:${prefs.currentVerse}`;
  const [s, v] = key.split(':').map(Number);
  const meta = getSurahMeta(s);
  const prim = getReciterMeta(prefs.reciterId);
  const sec = getReciterMeta(prefs.secondaryReciterId || 'en.ibrahimwalk');

  const titleEl = bar.querySelector('#legacyBarTitle');
  const subEl = bar.querySelector('#legacyBarSub');
  const scopeEl = bar.querySelector('#legacyBarScope');
  const playUse = bar.querySelector('#legacyBarPlayBtn use');
  const playTxt = bar.querySelector('#legacyBarPlayTxt');

  if (titleEl) titleEl.textContent = `${meta ? meta.name : `Surah ${s}`} ${s}:${v}`;
  if (subEl) {
    if (prefs.multiReciterEnabled) {
      const phaseLbl = st.audioPhase === 'secondary' ? sec.name : prim.name;
      subEl.textContent = prefs.multiReciterOrder === 'tr-only'
        ? sec.name
        : `${phaseLbl} · Dual`;
    } else {
      subEl.textContent = prim.name;
    }
  }
  if (scopeEl) {
    const scope = st.playbackScope || 'single';
    scopeEl.textContent = scope === 'surah' ? 'Surah' : (scope === 'range' ? 'Range' : 'Ayah');
  }
  if (playUse) playUse.setAttribute('href', st.isAudioPlaying ? '#i-pause' : '#i-play');
  if (playTxt) playTxt.textContent = st.isAudioPlaying ? t('pauseAyah') : t('playAyah');
  syncLegacyAudioBarTime();
  syncSurahHeaderAudioButtons();
}

export function syncSurahHeaderAudioButtons() {
  const playBtn = document.getElementById('surahHeaderPlayBtn');
  const stopBtn = document.getElementById('surahHeaderStopBtn');
  const st = getState();
  if (playBtn) {
    const btnSurah = Number(playBtn.dataset.surah || 0);
    const activeSurah = st.playingAyah ? Number(st.playingAyah.split(':')[0]) : 0;
    const isPlayingThisSurah = !!st.isAudioPlaying && activeSurah === btnSurah;
    const isPausedThisSurah = !st.isAudioPlaying && !!st.playingAyah && activeSurah === btnSurah;
    const useEl = playBtn.querySelector('use');
    const txtEl = playBtn.querySelector('span');
    if (useEl) useEl.setAttribute('href', isPlayingThisSurah ? '#i-pause' : '#i-play');
    if (txtEl) txtEl.textContent = isPlayingThisSurah ? t('pauseAyah') : (isPausedThisSurah ? t('resume') : t('playSurah'));
  }
  if (stopBtn) {
    stopBtn.hidden = !st.playingAyah && !st.isAudioPlaying;
  }
}

export function syncLegacyAudioBarTime() {
  const bar = document.getElementById('legacyAudioBar');
  if (!bar || bar.hidden) return;
  const st = getState();
  const scrub = bar.querySelector('#legacyBarScrub');
  const timeEl = bar.querySelector('#legacyBarTime');
  if (scrub && st.audioDuration > 0) scrub.value = String(Math.round((st.audioPosition / st.audioDuration) * 100));
  if (timeEl) timeEl.textContent = `${fmtAudioSec(st.audioPosition)} / ${fmtAudioSec(st.audioDuration)}`;
}

function mkLabel(txt) {
  const el = document.createElement('div');
  el.className = 'qs-group-label';
  el.textContent = txt;
  return el;
}

function mkChips(items) {
  const row = document.createElement('div');
  row.className = 'chip-strip';
  for (const [label, active, onClick, testId] of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `chip-btn${active ? ' is-active' : ''}`;
    if (testId) b.setAttribute('data-testid', testId);
    b.textContent = label;
    b.addEventListener('click', onClick);
    row.appendChild(b);
  }
  return row;
}

function mkSurahSelect(selected, label, onChange) {
  const sel = document.createElement('select');
  sel.className = 'select-line ac-range-select';
  sel.setAttribute('aria-label', label);
  for (const s of dataCache.surahs) {
    const o = document.createElement('option');
    o.value = String(s.n);
    o.textContent = `${formatNum(s.n)}. ${s.name}`;
    if (s.n === selected) o.selected = true;
    sel.appendChild(o);
  }
  sel.addEventListener('change', () => onChange(Number(sel.value) || 1));
  return sel;
}

function mkReciterSelect(selectedId, { transFirst = false, ariaLabel } = {}, onChange) {
  const sel = document.createElement('select');
  sel.className = 'select-line ac-full-select';
  sel.setAttribute('aria-label', ariaLabel || t('settingsReciter'));
  const all = [...getAllReciters()];
  if (transFirst) {
    all.sort((a, b) => (a.category === 'translation' ? -1 : 1) - (b.category === 'translation' ? -1 : 1));
  }
  for (const r of all) {
    const o = document.createElement('option');
    o.value = r.id;
    o.textContent = `${r.name}${r.style ? ` (${r.style})` : ''}`;
    if (r.id === selectedId) o.selected = true;
    sel.appendChild(o);
  }
  sel.addEventListener('change', () => onChange(sel.value));
  return sel;
}

export function openAudioControlsDialog(defaultSurahNum = null) {
  const prefs = getPrefs();
  const sCur = Math.max(1, Math.min(114, Number(defaultSurahNum || prefs.currentSurah) || 1));
  const curMeta = getSurahMeta(sCur);
  const draft = {
    reciterId: prefs.reciterId || 'ar.alafasy',
    multiReciterEnabled: !!prefs.multiReciterEnabled,
    secondaryReciterId: prefs.secondaryReciterId || 'en.ibrahimwalk',
    multiReciterOrder: prefs.multiReciterOrder || 'ar-then-tr',
    startS: prefs.rangeStartSurah >= 1 ? prefs.rangeStartSurah : sCur,
    startV: Math.max(1, Number(prefs.rangeStart) || 1),
    endS: prefs.rangeEndSurah >= 1 ? prefs.rangeEndSurah : sCur,
    endV: Math.max(1, Number(prefs.rangeEnd) || (curMeta ? curMeta.verses : 7)),
    ayahRepeatCount: Number.isFinite(Number(prefs.ayahRepeatCount)) ? Number(prefs.ayahRepeatCount) : 1,
    rangeRepeatCount: Number.isFinite(Number(prefs.rangeRepeatCount)) ? Number(prefs.rangeRepeatCount) : 1,
    ayahDelaySec: Number(prefs.ayahDelaySec) || 0,
    playbackRate: Number(prefs.playbackRate) || 1.0,
    autoAdvanceSurah: !!prefs.autoAdvanceSurah
  };

  const clampV = (s, v) => {
    const m = getSurahMeta(s);
    return Math.max(1, Math.min(m ? m.verses : 1, Number(v) || 1));
  };
  draft.startV = clampV(draft.startS, draft.startV);
  draft.endV = clampV(draft.endS, draft.endV);

  const body = document.createElement('div');
  body.className = 'dialog-scroll-body';

  const persistDraft = () => {
    updatePrefs({
      reciterId: draft.reciterId,
      multiReciterEnabled: draft.multiReciterEnabled,
      secondaryReciterId: draft.secondaryReciterId,
      multiReciterOrder: draft.multiReciterOrder,
      rangeStartSurah: draft.startS,
      rangeStart: draft.startV,
      rangeEndSurah: draft.endS,
      rangeEnd: draft.endV,
      ayahRepeatCount: draft.ayahRepeatCount,
      rangeRepeatCount: draft.rangeRepeatCount,
      ayahDelaySec: draft.ayahDelaySec,
      playbackRate: draft.playbackRate,
      autoAdvanceSurah: draft.autoAdvanceSurah,
      repeatMode: draft.ayahRepeatCount === 0 ? 'ayah' : (draft.rangeRepeatCount !== 1 ? 'range' : 'off')
    }, 'audio-prefs');
  };

  const paint = () => {
    body.innerHTML = '';

    // 1. Primary Reciter
    body.appendChild(mkLabel(t('settingsReciter')));
    body.appendChild(mkReciterSelect(draft.reciterId, { ariaLabel: t('settingsReciter') }, (id) => {
      draft.reciterId = id;
      persistDraft();
    }));

    // 2. Multiple Reciters (Arabic + Translation — replaces Advanced Settings!)
    body.appendChild(mkLabel(t('multiReciter')));
    body.appendChild(mkChips([
      [`${t('off')}`, !draft.multiReciterEnabled, () => { draft.multiReciterEnabled = false; persistDraft(); paint(); }, 'ac-multi-off'],
      [`${t('on')} (${getReciterMeta(draft.reciterId).name.split(' ')[0]} + ${getReciterMeta(draft.secondaryReciterId).name.split(' ')[0]})`, draft.multiReciterEnabled, () => { draft.multiReciterEnabled = true; persistDraft(); paint(); }, 'ac-multi-on']
    ]));
    if (draft.multiReciterEnabled) {
      body.appendChild(mkLabel(t('secondaryReciter')));
      body.appendChild(mkReciterSelect(draft.secondaryReciterId, { transFirst: true, ariaLabel: t('secondaryReciter') }, (id) => {
        draft.secondaryReciterId = id;
        persistDraft();
        paint();
      }));
      body.appendChild(mkChips([
        [t('arabicThenTrans'), draft.multiReciterOrder !== 'tr-only', () => { draft.multiReciterOrder = 'ar-then-tr'; persistDraft(); paint(); }],
        [t('transOnly'), draft.multiReciterOrder === 'tr-only', () => { draft.multiReciterOrder = 'tr-only'; persistDraft(); paint(); }]
      ]));
    }

    // 3. Start & End Range
    body.appendChild(mkLabel(t('startRange')));
    const startRow = document.createElement('div');
    startRow.className = 'ac-range-row';
    const startAyah = document.createElement('input');
    startAyah.type = 'number';
    startAyah.min = '1';
    startAyah.max = String((getSurahMeta(draft.startS) || { verses: 7 }).verses);
    startAyah.value = String(draft.startV);
    startAyah.className = 'select-line tabular ac-ayah-num';
    startAyah.addEventListener('change', () => { draft.startV = clampV(draft.startS, startAyah.value); startAyah.value = String(draft.startV); persistDraft(); });
    startRow.append(mkSurahSelect(draft.startS, t('startRange'), (ns) => {
      draft.startS = ns;
      draft.startV = clampV(ns, 1);
      if (draft.endS < ns) { draft.endS = ns; draft.endV = (getSurahMeta(ns) || { verses: 7 }).verses; }
      persistDraft();
      paint();
    }), startAyah);
    body.appendChild(startRow);

    body.appendChild(mkLabel(t('endRange')));
    const endRow = document.createElement('div');
    endRow.className = 'ac-range-row';
    const endAyah = document.createElement('input');
    endAyah.type = 'number';
    endAyah.min = '1';
    endAyah.max = String((getSurahMeta(draft.endS) || { verses: 7 }).verses);
    endAyah.value = String(draft.endV);
    endAyah.className = 'select-line tabular ac-ayah-num';
    endAyah.addEventListener('change', () => { draft.endV = clampV(draft.endS, endAyah.value); endAyah.value = String(draft.endV); persistDraft(); });
    endRow.append(mkSurahSelect(draft.endS, t('endRange'), (ns) => {
      draft.endS = ns;
      draft.endV = (getSurahMeta(ns) || { verses: 7 }).verses;
      persistDraft();
      paint();
    }), endAyah);
    body.appendChild(endRow);

    // 4. Repeat Each Ayah
    body.appendChild(mkLabel(t('repeatEachAyah')));
    body.appendChild(mkChips([[t('off'), 1], ['2x', 2], ['3x', 3], ['5x', 5], ['10x', 10], ['∞', 0]].map(([lbl, n]) => [
      lbl, draft.ayahRepeatCount === n, () => { draft.ayahRepeatCount = n; persistDraft(); paint(); }
    ])));

    // 5. Repeat Range
    body.appendChild(mkLabel(t('repeatRange')));
    body.appendChild(mkChips([['1x', 1], ['2x', 2], ['3x', 3], ['5x', 5], ['∞', 0]].map(([lbl, n]) => [
      lbl, draft.rangeRepeatCount === n, () => { draft.rangeRepeatCount = n; persistDraft(); paint(); }
    ])));

    // 6. Delay Between Ayahs
    body.appendChild(mkLabel(t('delayBetweenAyahs')));
    body.appendChild(mkChips([0, 1, 2, 3, 5].map((sec) => [
      sec === 0 ? t('off') : `${sec}s`, draft.ayahDelaySec === sec, () => { draft.ayahDelaySec = sec; persistDraft(); paint(); }
    ])));

    // 7. Playback Speed
    body.appendChild(mkLabel(t('settingsSpeed')));
    body.appendChild(mkChips([0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => [
      `${rate}x`, draft.playbackRate === rate, () => { draft.playbackRate = rate; persistDraft(); paint(); }
    ])));

    // 8. Continue to Next Surah
    body.appendChild(mkLabel(t('autoAdvanceSurah')));
    body.appendChild(mkChips([
      [t('off'), !draft.autoAdvanceSurah, () => { draft.autoAdvanceSurah = false; persistDraft(); paint(); }],
      [t('on'), draft.autoAdvanceSurah, () => { draft.autoAdvanceSurah = true; persistDraft(); paint(); }]
    ]));

    refreshOpenModalLayout();
  };

  paint();

  const foot = document.createElement('div');
  foot.className = 'dialog-actions ac-modal-foot';
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn-text';
  resetBtn.textContent = t('resetLabel');
  resetBtn.addEventListener('click', () => {
    const m = getSurahMeta(sCur);
    Object.assign(draft, {
      reciterId: 'ar.alafasy', multiReciterEnabled: false, secondaryReciterId: 'en.ibrahimwalk',
      multiReciterOrder: 'ar-then-tr', startS: sCur, startV: 1, endS: sCur, endV: m ? m.verses : 7,
      ayahRepeatCount: 1, rangeRepeatCount: 1, ayahDelaySec: 0, playbackRate: 1.0, autoAdvanceSurah: false
    });
    persistDraft();
    paint();
    showToast(t('resetLabel'));
  });
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-line';
  closeBtn.textContent = t('close');
  closeBtn.addEventListener('click', () => closeDialog());
  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'btn-accent';
  playBtn.setAttribute('data-testid', 'ac-play-range-btn');
  playBtn.textContent = t('playRange');
  playBtn.addEventListener('click', () => {
    persistDraft();
    closeDialog();
    playRange(draft.startS, draft.startV, draft.endS, draft.endV);
  });
  foot.append(resetBtn, closeBtn, playBtn);

  openModalShell({
    title: t('audioControls'),
    bodyEl: body,
    footerEl: foot,
    wide: true
  });
}
