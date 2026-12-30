// v5.5 Khatmah Planner, WBW & Rich Tafsir Study Hub, Tajweed & Waqf Guide

import { getPrefs, updatePrefs } from './store.js';
import { dataCache, dbClearStore, dbGet, dbGetAll, getSurahMeta, pageOf } from './db.js';
import { getDefaultTafsirForPrefs, getTafsirMeta } from './catalog.js';
import { t, formatNum } from './i18n.js';
import { navigateTo } from './router.js';
import { openCatalog } from './catalog-view.js';
import { renderRichTafsir } from './tafsir-format.js';
import { applyTajweedCssState, openPage } from './leaf.js';
import { sanitizeArabic } from './leaf-markup.js';
import { openMargin } from './margin.js';
import { playAyah } from './listen.js';
import { fetchOrGetTafsirAyah, fetchOrGetTranslation, fetchOrGetWords } from './online-data.js';
import { showDialog, showToast } from './bridge.js';

let studySurah = 1;
let studyVerse = 1;
let studyRenderSeq = 0;
const studyWordAudio = new Audio();

export async function renderPlannerPlace() {
  const root = document.getElementById('plannerRoot');
  if (!root) return;
  const prefs = getPrefs();
  const goalDays = Math.max(7, Math.min(365, Number(prefs.plannerDays) || 30));
  const logs = await dbGetAll('readingLog');
  const visitedSet = new Set(logs.map((l) => Number(l.page)).filter((p) => p >= 1 && p <= 604));
  const visitedCount = visitedSet.size;
  const pct = Math.min(100, Math.round((visitedCount / 604) * 100));
  const remaining = Math.max(0, 604 - visitedCount);
  const perDay = Math.max(1, Math.ceil(604 / goalDays));
  const perPrayer = (perDay / 5).toFixed(1);

  let nextUnread = 1;
  for (let p = 1; p <= 604; p++) {
    if (!visitedSet.has(p)) { nextUnread = p; break; }
  }

  root.innerHTML = '';
  const hero = document.createElement('div');
  hero.className = 'home-hero home-continue-card';
  hero.innerHTML = `
    <div class="home-hero-kicker">${t('navPlanner')}</div>
    <div class="home-hero-surah tabular">${formatNum(visitedCount)} / ${formatNum(604)} ${t('pageLabel')} (${formatNum(pct)}%)</div>
    <div class="home-progress-track"><div class="home-progress-fill" style="width:${pct}%"></div></div>
    <div class="home-hero-meta tabular">${t('plannerPagesPerDay')}: ${formatNum(perDay)} · ${t('plannerPagesPerPrayer')}: ${perPrayer} · Remaining: ${formatNum(remaining)}</div>`;

  const btns = document.createElement('div');
  btns.className = 'home-hero-actions';
  btns.append(
    mkBtn(`${t('continueReading')} (${formatNum(prefs.currentPage)})`, 'btn-accent', () => openPage(prefs.currentPage)),
    mkBtn(`${t('plannerNextUnread')} (${formatNum(nextUnread)})`, 'btn-line', () => openPage(nextUnread))
  );
  hero.appendChild(btns);
  root.appendChild(hero);

  root.appendChild(mkHead(t('plannerTargetDays')));
  const chips = document.createElement('div');
  chips.className = 'chip-strip';
  chips.style.marginBlock = '12px';
  for (const d of [7, 15, 30, 60, 90]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `chip-btn tabular${goalDays === d ? ' is-active' : ''}`;
    b.textContent = `${formatNum(d)} days`;
    b.addEventListener('click', () => { updatePrefs({ plannerDays: d }, 'planner'); renderPlannerPlace(); });
    chips.appendChild(b);
  }
  root.appendChild(chips);

  const summaryList = document.createElement('div');
  summaryList.className = 'ruled-list';
  summaryList.append(
    mkInfoRow(t('plannerPagesPerDay'), `${formatNum(perDay)} ${t('pageLabel')}`),
    mkInfoRow(t('plannerPagesPerPrayer'), `${perPrayer} ${t('pageLabel')}`),
    mkInfoRow(t('plannerVisited'), `${formatNum(visitedCount)} / ${formatNum(604)}`),
    mkInfoRow('Current Leaf Position', `${t('pageLabel')} ${formatNum(prefs.currentPage)}`)
  );
  root.appendChild(summaryList);

  const resetWrap = document.createElement('div');
  resetWrap.style.marginTop = '16px';
  resetWrap.appendChild(mkBtn('Reset Reading Progress', 'btn-line', () => {
    showDialog({
      title: 'Reset Reading Progress',
      body: 'Clears your visited-pages count while keeping bookmarks and prayer records.',
      confirmLabel: t('delete'),
      cancelLabel: t('close'),
      onConfirm: async () => {
        await dbClearStore('readingLog');
        renderPlannerPlace();
        showToast('Reading log cleared');
      }
    });
  }));
  root.appendChild(resetWrap);
}

export async function renderStudyPlace() {
  const root = document.getElementById('studyRoot');
  if (!root) return;
  const seq = ++studyRenderSeq;
  const prefs = getPrefs();
  if (!studySurah || studySurah < 1) studySurah = prefs.currentSurah || 1;
  const meta = getSurahMeta(studySurah) || dataCache.surahs[0];
  const maxV = meta ? meta.verses : 7;
  if (studyVerse < 1 || studyVerse > maxV) studyVerse = 1;
  const key = `${studySurah}:${studyVerse}`;
  const p = pageOf(studySurah, studyVerse);

  root.innerHTML = '';

  const controls = document.createElement('div');
  controls.className = 'study-picker-row';
  const surahSel = document.createElement('select');
  surahSel.className = 'select-line';
  surahSel.setAttribute('aria-label', t('surahLabel'));
  for (const s of dataCache.surahs) {
    const o = document.createElement('option');
    o.value = String(s.n);
    o.textContent = `${formatNum(s.n)}. ${s.name}`;
    if (s.n === studySurah) o.selected = true;
    surahSel.appendChild(o);
  }
  surahSel.addEventListener('change', () => { studySurah = Number(surahSel.value) || 1; studyVerse = 1; renderStudyPlace(); });

  const verseSel = document.createElement('select');
  verseSel.className = 'select-line tabular';
  verseSel.setAttribute('aria-label', t('versesLabel'));
  for (let i = 1; i <= maxV; i++) {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = `${t('versesLabel')} ${formatNum(i)}`;
    if (i === studyVerse) o.selected = true;
    verseSel.appendChild(o);
  }
  verseSel.addEventListener('change', () => { studyVerse = Number(verseSel.value) || 1; renderStudyPlace(); });
  controls.append(surahSel, verseSel);
  root.appendChild(controls);

  const navRow = document.createElement('div');
  navRow.className = 'ledger-more-row';
  navRow.append(
    mkBtn(`< ${t('prevPage').split(' ')[0]}`, 'btn-line', () => {
      if (studyVerse > 1) studyVerse--;
      else if (studySurah > 1) { studySurah--; studyVerse = getSurahMeta(studySurah)?.verses || 1; }
      renderStudyPlace();
    }),
    mkBtn(`${t('openReader')} (${formatNum(p)})`, 'btn-text', () => openPage(p, key)),
    mkBtn(`${t('nextPage').split(' ')[0]} >`, 'btn-line', () => {
      if (studyVerse < maxV) studyVerse++;
      else if (studySurah < 114) { studySurah++; studyVerse = 1; }
      renderStudyPlace();
    })
  );
  root.appendChild(navRow);

  const entry = dataCache.uthmani[key];
  const arDiv = document.createElement('div');
  arDiv.className = 'margin-arabic';
  arDiv.style.paddingBlock = '12px';
  arDiv.textContent = entry ? sanitizeArabic(entry.t) : '';
  root.appendChild(arDiv);

  const trDiv = document.createElement('div');
  trDiv.className = 'margin-translation';
  trDiv.textContent = t('loadingText');
  root.appendChild(trDiv);
  fetchOrGetTranslation(key, prefs.translation).then((trText) => {
    if (seq !== studyRenderSeq) return;
    trDiv.textContent = trText || t('notDownloaded');
  }).catch(() => {
    if (seq !== studyRenderSeq) return;
    trDiv.textContent = t('notDownloaded');
  });

  const actRow = document.createElement('div');
  actRow.className = 'margin-action-strip';
  actRow.append(
    mkBtn(t('playAyah'), 'btn-accent', () => playAyah(studySurah, studyVerse, { revealOnLeaf: false })),
    mkBtn('Open Study Sheet', 'btn-line', () => openMargin(key)),
    mkBtn(t('openLibrary'), 'btn-line', () => navigateTo('library'))
  );
  root.appendChild(actRow);

  // Word-by-Word
  root.appendChild(mkHead(t('wbwHeading')));
  const wbwSlot = document.createElement('div');
  wbwSlot.textContent = t('loadingText');
  root.appendChild(wbwSlot);

  const loadStudyWbw = async () => {
    wbwSlot.className = 'empty-state-body';
    wbwSlot.textContent = t('loadingText');
    let words = null;
    try { words = await fetchOrGetWords(key); } catch (_) { words = null; }
    if (seq !== studyRenderSeq) return;
    wbwSlot.innerHTML = '';
    if (!words || !words.length) {
      const msg = document.createElement('span');
      msg.textContent = `${t('wbwMissing')} `;
      wbwSlot.append(msg, mkBtn(t('retryLabel'), 'btn-text', () => loadStudyWbw()));
      return;
    }
    wbwSlot.className = 'wbw-list';
    for (const w of words) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'wbw-row';
      row.innerHTML = `<span class="wbw-ar"></span><span class="ruled-row-main"><div class="wbw-gloss"></div><div class="wbw-translit"></div></span><span class="ruled-row-meta tabular">${formatNum(w.idx)}</span>`;
      row.querySelector('.wbw-ar').textContent = w.ar;
      row.querySelector('.wbw-gloss').textContent = w.en;
      row.querySelector('.wbw-translit').textContent = w.tr;
      row.addEventListener('click', () => playStudyWord(studySurah, studyVerse, w.idx, row));
      wbwSlot.appendChild(row);
    }
  };

  // Rich Structured Tafsir Reader with active catalog edition + A-/A+ + Browse 155 Tafsirs
  const activeSlug = getDefaultTafsirForPrefs(prefs);
  const ed = getTafsirMeta(activeSlug);
  const tafCard = document.createElement('section');
  tafCard.className = 'about-card';
  tafCard.style.marginTop = '16px';

  const toolbar = document.createElement('div');
  toolbar.className = 'tafsir-toolbar';
  const titleWrap = document.createElement('div');
  titleWrap.innerHTML = `<div class="about-card-head" style="margin:0">${t('tafsirHeading')}</div><div class="ruled-row-meta"></div>`;
  titleWrap.querySelector('.ruled-row-meta').textContent = `${ed.lang} — ${ed.name}`;
  const sizeCtrls = document.createElement('div');
  sizeCtrls.className = 'qs-stepper';
  const stepSize = (delta) => {
    const next = Math.max(13, Math.min(24, (getPrefs().tafsirSize || 16) + delta));
    updatePrefs({ tafsirSize: next }, 'tafsir-size');
    document.documentElement.style.setProperty('--tafsir-size', `${next}px`);
  };
  sizeCtrls.append(
    mkBtn('A-', 'btn-line', () => stepSize(-1)),
    mkBtn('A+', 'btn-line', () => stepSize(1)),
    mkBtn(t('browseCatalog'), 'btn-line', () => openCatalog('tafsirs'))
  );
  toolbar.append(titleWrap, sizeCtrls);
  const prose = document.createElement('div');
  prose.className = 'tafsir-prose';
  prose.textContent = t('loadingText');
  tafCard.append(toolbar, prose);
  root.appendChild(tafCard);

  const loadStudyTafsir = async () => {
    let raw = '';
    try { raw = await fetchOrGetTafsirAyah(activeSlug, studySurah, studyVerse); } catch (_) { raw = ''; }
    if (seq !== studyRenderSeq) return;
    if (raw) {
      renderRichTafsir(prose, raw, { dir: ed.dir || 'ltr' });
    } else {
      prose.innerHTML = '';
      const msg = document.createElement('p');
      msg.className = 'empty-state-body';
      msg.textContent = t('tafsirLoadFailed');
      prose.append(msg, mkBtn(t('retryLabel'), 'btn-line', () => loadStudyTafsir()));
    }
  };
  await Promise.allSettled([loadStudyWbw(), loadStudyTafsir()]);
}

async function playStudyWord(s, v, idx, rowEl) {
  document.querySelectorAll('.wbw-row.is-word-playing').forEach((r) => r.classList.remove('is-word-playing'));
  rowEl.classList.add('is-word-playing');
  const fname = `${String(s).padStart(3, '0')}_${String(v).padStart(3, '0')}_${String(idx).padStart(3, '0')}.mp3`;
  const cached = await dbGet('wbw_audio', `${s}_${v}_${idx}`);
  const src = cached && cached.blob ? URL.createObjectURL(cached.blob) : `https://audio.qurancdn.com/wbw/${fname}`;
  studyWordAudio.onended = () => rowEl.classList.remove('is-word-playing');
  studyWordAudio.onerror = () => { rowEl.classList.remove('is-word-playing'); showToast(t('wbwAudioError')); };
  studyWordAudio.src = src;
  studyWordAudio.play().catch(() => { rowEl.classList.remove('is-word-playing'); showToast(t('wbwAudioError')); });
}

export function renderTajweedPlace() {
  const root = document.getElementById('tajweedRoot');
  if (!root) return;
  const prefs = getPrefs();
  root.innerHTML = '';

  const toggleRow = document.createElement('div');
  toggleRow.className = 'ruled-row';
  const label = document.createElement('span');
  label.className = 'ruled-row-main';
  label.innerHTML = `<div class="ruled-row-title">${t('settingsTajweed')}</div><div class="ruled-row-sub">Enable color-coded rules inside the Mushaf Reader</div>`;
  toggleRow.append(label, mkBtn(prefs.tajweed ? t('on') : t('off'), prefs.tajweed ? 'btn-accent' : 'btn-line', () => {
    const next = !getPrefs().tajweed;
    updatePrefs({ tajweed: next }, 'tajweed');
    applyTajweedCssState(next);
    renderTajweedPlace();
  }));
  root.appendChild(toggleRow);

  root.appendChild(mkHead(t('settingsTajweedLegend')));
  for (const [desc, ar, cls] of [
    ['Ghunnah (Nasalization · 2 counts)', 'إِنَّ ٱللَّهَ', 'tj-rule-ghunnah'],
    ['Ikhfa (Concealment · soft nasal)', 'مِن قَبْلُ', 'tj-rule-ikhfa'],
    ['Idgham (Assimilation / Merging)', 'مَن يَقُولُ', 'tj-rule-idgham'],
    ['Qalqalah (Echoing bounce)', 'قُلْ هُوَ ٱللَّهُ أَحَدٌ', 'tj-rule-qalqalah'],
    ['Madd (Elongation · 2-6 counts)', 'وَلَا ٱلضَّآلِّينَ', 'tj-rule-madd'],
    ['Lam Shamsiyah / Silent letter', 'ٱلرَّحْمَـٰنِ', 'tj-rule-lam']
  ]) {
    const r = document.createElement('div');
    r.className = 'tajweed-legend-row';
    r.innerHTML = `<span class="ruled-row-sub">${desc}</span><span class="tajweed-sample-ar ${cls}">${ar}</span>`;
    root.appendChild(r);
  }

  root.appendChild(mkHead(t('waqfHeading')));
  const waqfList = document.createElement('div');
  waqfList.className = 'ruled-list';
  for (const [glyph, meaning] of [
    ['مـ', 'Waqf Lazim (Obligatory Stop) — Must pause here to preserve meaning.'],
    ['لا', 'Waqf Mamnu (Do Not Stop) — Keep reading without pausing.'],
    ['ج', 'Waqf Jaiz (Permissible Stop) — Equal choice to pause or continue.'],
    ['صلے', 'Al-Wasl Awla (Prefer Continuing) — Stopping is allowed, continuing is better.'],
    ['قلے', 'Al-Waqf Awla (Prefer Stopping) — Continuing is allowed, pausing is better.'],
    ['∴ ∴', 'Mu’anaqah (Embracing Pause) — Pause at one of the two marks, not both.']
  ]) {
    const row = document.createElement('div');
    row.className = 'ruled-row';
    row.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-sub"></div></span><span class="tajweed-sample-ar">${glyph}</span>`;
    row.querySelector('.ruled-row-sub').textContent = meaning;
    waqfList.appendChild(row);
  }
  root.appendChild(waqfList);
}

function mkHead(text) {
  const h = document.createElement('div');
  h.className = 'section-head';
  h.textContent = text;
  return h;
}
function mkBtn(label, cls, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}
function mkInfoRow(title, meta) {
  const row = document.createElement('div');
  row.className = 'ruled-row';
  row.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-title"></div></span><span class="ruled-row-meta tabular"></span>`;
  row.querySelector('.ruled-row-title').textContent = title;
  row.querySelector('.ruled-row-meta').textContent = meta;
  return row;
}
