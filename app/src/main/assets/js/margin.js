// v5.5 The Margin: Study Sheet with WBW Gloss, Word Audio & Book-Grade Rich Tafsir Reader

import { getPrefs, getState, setState, updatePrefs } from './store.js';
import { dataCache, dbDelete, dbGet, dbPut, getSurahMeta, pageOf } from './db.js';
import { getDefaultTafsirForPrefs, getTafsirMeta } from './catalog.js';
import { t, formatNum } from './i18n.js';
import { navigateTo } from './router.js';
import { showToast } from './bridge.js';
import { playAyah, togglePlayPause } from './listen.js';
import { openCatalog } from './catalog-view.js';
import { renderRichTafsir } from './tafsir-format.js';
import { buildMarginOverview } from './margin-overview.js';
import { fetchOrGetTafsirAyah, fetchOrGetWords } from './online-data.js';

let returnFocusEl = null;
const wordAudio = new Audio();
let wordBlobUrl = null;
let playingWordsAbort = false;
let marginRenderSeq = 0;

let activeMarginTab = 'overview';

function syncMarginHeight() {
  const sheet = document.getElementById('marginSheet');
  const body = document.getElementById('marginBody');
  if (!sheet || !sheet.classList.contains('is-open')) return;
  const vh = Math.max(360, Math.round(window.innerHeight || document.documentElement.clientHeight || 640));
  const expanded = sheet.classList.contains('is-expanded');
  const ratio = expanded ? 0.92 : (activeMarginTab === 'overview' ? 0.66 : 0.84);
  const targetH = Math.round(vh * ratio);
  sheet.style.height = `${targetH}px`;
  sheet.style.maxHeight = `${Math.round(vh * 0.94)}px`;
  if (body) {
    const handle = document.getElementById('marginHandle');
    const head = sheet.querySelector('.margin-head');
    const tabs = document.getElementById('marginTabs');
    const chromeH = (handle ? handle.offsetHeight : 0) + (head ? head.offsetHeight : 0) + (tabs ? tabs.offsetHeight : 0);
    const avail = Math.max(160, targetH - chromeH);
    body.style.height = `${avail}px`;
    body.style.maxHeight = `${avail}px`;
  }
}

export function initMarginSheet() {
  const sheet = document.getElementById('marginSheet');
  const scrim = document.getElementById('marginScrim');
  const handle = document.getElementById('marginHandle');
  const closeBtn = document.getElementById('marginCloseBtn');
  if (!sheet || !scrim || !handle) return;

  scrim.addEventListener('click', closeMargin);
  closeBtn?.addEventListener('click', closeMargin);
  window.addEventListener('resize', syncMarginHeight);

  let startY = 0;
  let dragging = false;
  let deltaY = 0;

  handle.addEventListener('pointerdown', (e) => {
    startY = e.clientY;
    deltaY = 0;
    dragging = true;
    sheet.classList.add('is-dragging');
    try { handle.setPointerCapture(e.pointerId); } catch (_) {}
  });
  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    deltaY = e.clientY - startY;
    if (deltaY > 0) sheet.style.transform = `translateY(${deltaY}px)`;
  });
  handle.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    sheet.classList.remove('is-dragging');
    sheet.style.transform = '';
    if (deltaY < -50) {
      sheet.classList.add('is-expanded');
      setState({ marginExpanded: true }, 'margin');
      syncMarginHeight();
    } else if (deltaY > 90) {
      if (getState().marginExpanded) {
        sheet.classList.remove('is-expanded');
        setState({ marginExpanded: false }, 'margin');
        syncMarginHeight();
      } else {
        closeMargin();
      }
    }
  });
}

function renderMarginTabs(focusTab, onSelect) {
  const tabsEl = document.getElementById('marginTabs');
  if (!tabsEl) return;
  tabsEl.innerHTML = '';
  const items = [
    ['overview', t('marginOverview') || 'Verse'],
    ['wbw', t('marginWords') || 'Words'],
    ['tafsir', t('marginTafsir') || 'Tafsir']
  ];
  for (const [id, label] of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.role = 'tab';
    b.className = `margin-tab-btn${focusTab === id ? ' is-active' : ''}`;
    b.setAttribute('aria-selected', focusTab === id ? 'true' : 'false');
    b.setAttribute('data-testid', `margin-tab-${id}`);
    b.textContent = label;
    b.addEventListener('click', () => onSelect(id));
    tabsEl.appendChild(b);
  }
}

export async function openMargin(ayahKey, triggerEl = null, focusSection = null) {
  const sheet = document.getElementById('marginSheet');
  const scrim = document.getElementById('marginScrim');
  if (!sheet || !scrim || !ayahKey) return;

  playingWordsAbort = true;
  wordAudio.pause();
  returnFocusEl = triggerEl || document.activeElement;
  activeMarginTab = focusSection === 'wbw' || focusSection === 'tafsir' ? focusSection : 'overview';
  const expand = activeMarginTab === 'tafsir' || activeMarginTab === 'wbw';
  setState({ marginAyah: ayahKey, marginExpanded: expand }, 'margin');
  sheet.classList.toggle('is-expanded', expand);
  sheet.classList.add('is-open');
  scrim.classList.add('is-open');
  sheet.setAttribute('aria-hidden', 'false');
  scrim.setAttribute('aria-hidden', 'false');
  syncMarginHeight();
  requestAnimationFrame(syncMarginHeight);

  const seq = ++marginRenderSeq;
  try {
    await renderMarginBody(ayahKey, seq, activeMarginTab);
  } catch (_) {
    const body = document.getElementById('marginBody');
    if (body && seq === marginRenderSeq) {
      const p = document.createElement('p');
      p.className = 'empty-state-body';
      p.textContent = t('tafsirLoadFailed');
      body.appendChild(p);
    }
  }
}

export function closeMargin() {
  marginRenderSeq++;
  playingWordsAbort = true;
  wordAudio.pause();
  const sheet = document.getElementById('marginSheet');
  const scrim = document.getElementById('marginScrim');
  if (!sheet || !scrim) return;

  sheet.classList.remove('is-open', 'is-expanded');
  sheet.style.height = '';
  sheet.style.maxHeight = '';
  sheet.style.transform = '';
  scrim.classList.remove('is-open');
  sheet.setAttribute('aria-hidden', 'true');
  scrim.setAttribute('aria-hidden', 'true');
  setState({ marginAyah: null, marginExpanded: false }, 'margin');
  if (returnFocusEl && typeof returnFocusEl.focus === 'function') {
    try { returnFocusEl.focus(); } catch (_) {}
  }
  returnFocusEl = null;
}

async function renderMarginBody(ayahKey, seq, focusTab = 'overview') {
  const [s, v] = String(ayahKey).split(':').map(Number);
  const meta = getSurahMeta(s);
  const entry = dataCache.uthmani[ayahKey];
  const p = pageOf(s, v);

  const refEl = document.getElementById('marginRef');
  if (refEl) {
    const revLbl = meta ? (meta.revelation === 'madinah' ? t('medinan') : t('meccan')) : '';
    const subTxt = `${t('verseStudyTitle') || 'Verse Study'} · ${t('juzLabel')} ${formatNum((entry && entry.j) || 1)}${revLbl ? ` · ${revLbl}` : ''}`;
    refEl.innerHTML = `<div class="margin-ref-title"></div><div class="margin-ref-sub"></div>`;
    refEl.querySelector('.margin-ref-title').textContent = `${meta ? meta.name : ''} ${s}:${v} · ${t('pageLabel')} ${formatNum(p)}`;
    refEl.querySelector('.margin-ref-sub').textContent = subTxt;
  }

  const body = document.getElementById('marginBody');
  if (!body) return;
  body.innerHTML = '';
  body.scrollTop = 0;

  const overviewWrap = buildMarginOverview(ayahKey, s, v, p, {
    seq,
    getSeq: () => marginRenderSeq,
    onClose: closeMargin,
    onNavigateAyah: (nextKey) => openMargin(nextKey, returnFocusEl, activeMarginTab)
  });

  const wbwSlot = document.createElement('div');
  const tafsirSlot = document.createElement('div');
  tafsirSlot.className = 'tafsir-block';

  const applyTab = (tabId) => {
    activeMarginTab = tabId;
    const expand = tabId === 'tafsir' || tabId === 'wbw';
    const sheet = document.getElementById('marginSheet');
    if (sheet) sheet.classList.toggle('is-expanded', expand);
    overviewWrap.hidden = tabId !== 'overview';
    wbwSlot.hidden = tabId !== 'wbw';
    tafsirSlot.hidden = tabId !== 'tafsir';
    body.scrollTop = 0;
    renderMarginTabs(tabId, applyTab);
    syncMarginHeight();
  };

  body.append(overviewWrap, wbwSlot, tafsirSlot);
  applyTab(focusTab);

  const wbwTask = renderWbwSection(wbwSlot, ayahKey, s, v, seq);
  const tafsirTask = renderTafsirSection(tafsirSlot, s, v, seq);
  await Promise.allSettled([wbwTask, tafsirTask]);
  syncMarginHeight();
}

function mkBtn(label, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn-line';
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

async function renderWbwSection(slot, ayahKey, s, v, seq) {
  slot.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'wbw-head';
  const title = document.createElement('div');
  title.className = 'section-head';
  title.style.cssText = 'border-bottom:none;padding-top:0';
  title.textContent = t('wbwHeading');
  head.appendChild(title);
  slot.appendChild(head);
  const loading = document.createElement('p');
  loading.className = 'empty-state-body';
  loading.textContent = t('loadingText');
  slot.appendChild(loading);
  const words = await fetchOrGetWords(ayahKey);
  if (seq !== marginRenderSeq) return;
  loading.remove();
  if (!words || !words.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.style.paddingBlock = '8px';
    const msg = document.createElement('p');
    msg.className = 'empty-state-body';
    msg.textContent = t('wbwMissing');
    const row = document.createElement('div');
    row.className = 'home-hero-actions';
    row.append(mkBtn(t('retryLabel'), () => renderWbwSection(slot, ayahKey, s, v, seq)), mkBtn(t('openLibrary'), () => { closeMargin(); navigateTo('library'); }));
    empty.append(msg, row);
    slot.appendChild(empty);
    return;
  }
  const list = document.createElement('div');
  list.className = 'wbw-list';
  head.appendChild(mkBtn(t('playAllWords'), () => playAllWords(s, v, words, list)));
  for (const w of words) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'wbw-row';
    row.dataset.widx = String(w.idx);
    row.innerHTML = `<span class="wbw-ar"></span><span class="ruled-row-main"><div class="wbw-gloss"></div><div class="wbw-translit"></div></span><span class="ruled-row-meta tabular">${formatNum(w.idx)}</span>`;
    row.querySelector('.wbw-ar').textContent = w.ar;
    row.querySelector('.wbw-gloss').textContent = w.en;
    row.querySelector('.wbw-translit').textContent = w.tr;
    row.addEventListener('click', () => playSingleWord(s, v, w.idx, row));
    list.appendChild(row);
  }
  slot.appendChild(list);
}

async function playSingleWord(s, v, wordIdx, rowEl) {
  playingWordsAbort = true;
  await triggerWordAudio(s, v, wordIdx, rowEl);
}

async function playAllWords(s, v, words, listEl) {
  playingWordsAbort = false;
  for (const w of words) {
    if (playingWordsAbort || !getState().marginAyah) break;
    if (!(await triggerWordAudio(s, v, w.idx, listEl.querySelector(`[data-widx="${w.idx}"]`), true))) break;
  }
}

async function triggerWordAudio(s, v, wordIdx, rowEl, waitFinish = false) {
  document.querySelectorAll('.wbw-row.is-word-playing').forEach((r) => r.classList.remove('is-word-playing'));
  document.querySelectorAll('.wbw-progress').forEach((p) => p.remove());
  let bar = null;
  if (rowEl) {
    rowEl.classList.add('is-word-playing');
    bar = document.createElement('span');
    bar.className = 'wbw-progress';
    rowEl.appendChild(bar);
  }
  const fname = `${String(s).padStart(3, '0')}_${String(v).padStart(3, '0')}_${String(wordIdx).padStart(3, '0')}.mp3`;
  let src = `https://audio.qurancdn.com/wbw/${fname}`;
  const cached = await dbGet('wbw_audio', `${s}_${v}_${wordIdx}`);
  if (cached && cached.blob) {
    if (wordBlobUrl) URL.revokeObjectURL(wordBlobUrl);
    wordBlobUrl = URL.createObjectURL(cached.blob);
    src = wordBlobUrl;
  }
  return new Promise((resolve) => {
    const cleanup = () => { if (rowEl) rowEl.classList.remove('is-word-playing'); if (bar) bar.remove(); };
    wordAudio.onended = () => { cleanup(); resolve(true); };
    wordAudio.onerror = () => { cleanup(); showToast(t('wbwAudioError')); resolve(false); };
    wordAudio.src = src;
    wordAudio.play().then(() => { if (!waitFinish) resolve(true); }).catch(() => { cleanup(); showToast(t('wbwAudioError')); resolve(false); });
  });
}

async function renderTafsirSection(wrap, s, v, seq) {
  wrap.innerHTML = '';
  const slug = getDefaultTafsirForPrefs(getPrefs());
  const ed = getTafsirMeta(slug);
  const head = document.createElement('div');
  head.className = 'tafsir-toolbar';
  const titleWrap = document.createElement('div');
  titleWrap.innerHTML = `<div class="section-head" style="border:none;padding:0">${t('tafsirHeading')}</div><div class="ruled-row-meta"></div>`;
  titleWrap.querySelector('.ruled-row-meta').textContent = `${ed.lang} — ${ed.name}`;
  const ctrls = document.createElement('div');
  ctrls.className = 'qs-stepper';
  const stepSize = (d) => {
    const next = Math.max(13, Math.min(24, (getPrefs().tafsirSize || 16) + d));
    updatePrefs({ tafsirSize: next }, 'tafsir-size');
    document.documentElement.style.setProperty('--tafsir-size', `${next}px`);
  };
  ctrls.append(mkBtn('A-', () => stepSize(-1)), mkBtn('A+', () => stepSize(1)), mkBtn(t('browseCatalog'), () => { closeMargin(); openCatalog('tafsirs'); }));
  head.append(titleWrap, ctrls);
  wrap.appendChild(head);
  const prose = document.createElement('div');
  prose.className = 'tafsir-prose';
  prose.textContent = t('loadingText');
  wrap.appendChild(prose);
  const rawText = await fetchOrGetTafsirAyah(slug, s, v);
  if (seq !== marginRenderSeq) return;
  if (rawText) { renderRichTafsir(prose, rawText, { dir: ed.dir || 'ltr' }); return; }
  prose.innerHTML = '';
  const msg = document.createElement('p');
  msg.className = 'empty-state-body';
  msg.textContent = t('tafsirLoadFailed');
  prose.append(msg, mkBtn(t('retryLabel'), () => renderTafsirSection(wrap, s, v, seq)));
}
