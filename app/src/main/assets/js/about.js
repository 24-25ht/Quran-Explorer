// v5.5 Redesigned About Place: Brand Emblem Hero, Live Stats, Release Highlights & Verified Sources

import { dataCache, dbGetAll, exportUserDataJson } from './db.js';
import { getAllReciters, getAllTafsirs, getAllTranslations, getTafsirLanguages, getTranslationLanguages } from './catalog.js';
import { t, formatNum } from './i18n.js';
import { showToast } from './bridge.js';
import { navigateTo } from './router.js';
import { showOfflineInstallGuideDialog } from './onboarding.js';

export async function renderAboutPlace() {
  const root = document.getElementById('aboutRoot');
  if (!root) return;
  const counts = (dataCache.meta && dataCache.meta.counts) || { surahs: 114, verses: 6236, pages: 604 };
  const [bookmarks, logs] = await Promise.all([
    dbGetAll('bookmarks'),
    dbGetAll('readingLog')
  ]);
  const visitedPages = new Set(logs.map((l) => Number(l.page)).filter((p) => p >= 1 && p <= 604)).size;

  root.innerHTML = '';

  // Brand Hero Card
  const hero = document.createElement('section');
  hero.className = 'about-hero-card';
  hero.innerHTML = `
    <div class="about-emblem-ring"><svg class="about-emblem-svg"><use href="#i-brand"/></svg></div>
    <h2 class="about-brand-title">${t('appTitle')}</h2>
    <div class="about-brand-ar" dir="rtl">القرآن الكريم</div>
    <div class="about-version-pill tabular">Version 5.5 · Build 30</div>
    <p class="about-tagline">A calm, customizable Quran reader and study companion built for offline dependability and deep global scholarship.</p>`;

  const stats = document.createElement('div');
  stats.className = 'about-stats-grid';
  for (const [val, lbl] of [
    [formatNum(counts.pages), 'Pages'],
    [formatNum(getTranslationLanguages().length), 'Languages'],
    [formatNum(getAllTafsirs().length), 'Tafsirs'],
    [formatNum(getAllReciters().length), 'Reciters']
  ]) {
    const cell = document.createElement('div');
    cell.className = 'about-stat-cell';
    cell.innerHTML = `<div class="about-stat-val tabular">${val}</div><div class="about-stat-lbl">${lbl}</div>`;
    stats.appendChild(cell);
  }
  hero.appendChild(stats);

  const actRow = document.createElement('div');
  actRow.className = 'about-actions-row';
  actRow.append(
    mkBtn(t('howToOfflineBtn'), 'btn-accent', () => showOfflineInstallGuideDialog({ isFirstLaunch: false })),
    mkBtn(t('exportData'), 'btn-line', async () => {
      const json = await exportUserDataJson();
      const blob = new Blob([json], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `quran-explorer-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      showToast('Backup exported');
    })
  );
  hero.appendChild(actRow);
  root.appendChild(hero);

  // Your Library Snapshot
  const personal = document.createElement('section');
  personal.className = 'about-card';
  personal.appendChild(mkCardHead('Your Reading Snapshot'));
  const snapRow = document.createElement('div');
  snapRow.className = 'about-chip-row';
  snapRow.append(
    mkPill(`${formatNum(visitedPages)} / 604 pages visited`),
    mkPill(`${formatNum(bookmarks.length)} saved bookmarks`),
    mkPill(`${formatNum(getAllTranslations().length)} translations indexed`),
    mkPill(`${formatNum(getTafsirLanguages().length)} tafsir languages`)
  );
  personal.appendChild(snapRow);
  root.appendChild(personal);

  // Release Highlights (v5.5)
  const relCard = document.createElement('section');
  relCard.className = 'about-card';
  relCard.appendChild(mkCardHead('What is New in v5.5'));
  const highlights = [
    ['Viewport-Safe Modals', 'Rebuilt every popup, setup wizard, picker, and Quick Settings panel on a strict grid layout so nothing ever clips.'],
    ['Custom Appearance Studio', 'Combine Auto / Light / Dark polarity with 6 surface palettes (including Sepia Dark & Dry Leaf Dark) and 6 accent colors.'],
    ['Global Verified Catalog', 'Searchable Library covering 66 translation languages, 155 Tafsir editions, and 55 reciters including Murattal, Mujawwad, Muallim, Warsh & English read-along.'],
    ['Enhanced Audio & Multi-Reciter', 'Single-ayah playback stops cleanly after one verse; Recite Surah runs the full chapter with Pause, Stop, Range, Repeats, Delay, persistent bar, and Alafasy + Ibrahim Walk dual mode.'],
    ['Book-Grade Tafsir Reader', 'Structured headings, readable paragraphs, bullet lists, and inline calligraphic RTL Arabic quotes across Study Sheet and WBW & Tafsir.'],
    ['Uthmani & Tajweed Repair', 'Replaced 1,561 legacy dotted-circle glyphs (U+0672), restored Surah 32:3 markup, and paired ayah rosettes to prevent orphan verse numbers.']
  ];
  const relList = document.createElement('div');
  relList.className = 'about-highlight-list';
  for (const [title, body] of highlights) {
    const item = document.createElement('div');
    item.className = 'about-highlight-item';
    item.innerHTML = `<div class="about-highlight-title"></div><div class="about-highlight-body"></div>`;
    item.querySelector('.about-highlight-title').textContent = title;
    item.querySelector('.about-highlight-body').textContent = body;
    relList.appendChild(item);
  }
  relCard.appendChild(relList);
  root.appendChild(relCard);

  // Verified Sources & Scholarship
  const srcCard = document.createElement('section');
  srcCard.className = 'about-card';
  srcCard.appendChild(mkCardHead('Scholarly Sources & Data Licenses'));
  const sources = [
    ['Quran Foundation API v4', 'KFGQPC Uthmani & Tajweed text, 126 translations across 66 languages, and structured HTML Tafsir.'],
    ['spa5k/tafsir_api (Open CDN)', '155 classical and contemporary Tafsir editions across 33 languages cached locally on demand.'],
    ['EveryAyah Audio Archive', '55 verified verse-by-verse audio streams spanning Murattal, Mujawwad, Muallim, Warsh, and Read-Along translations.'],
    ['Bundled Core Editions', 'Sahih International (English) and Dr. Abu Bakr Muhammad Zakaria (Bangla) bundled for 100% offline reading.']
  ];
  const srcList = document.createElement('div');
  srcList.className = 'about-highlight-list';
  for (const [name, desc] of sources) {
    const row = document.createElement('div');
    row.className = 'about-highlight-item';
    row.innerHTML = `<div class="about-highlight-title"></div><div class="about-highlight-body"></div>`;
    row.querySelector('.about-highlight-title').textContent = name;
    row.querySelector('.about-highlight-body').textContent = desc;
    srcList.appendChild(row);
  }
  srcCard.appendChild(srcList);
  root.appendChild(srcCard);

  // Typography Badges
  const typoCard = document.createElement('section');
  typoCard.className = 'about-card';
  typoCard.appendChild(mkCardHead('Typography (SIL OFL)'));
  const tRow = document.createElement('div');
  tRow.className = 'about-chip-row';
  for (const f of ['Uthmanic Hafs', 'Amiri', 'IndoPak Nastaleeq', 'Source Serif 4', 'IBM Plex Sans', 'Noto Serif Bengali', 'Noto Nastaliq Urdu']) {
    tRow.appendChild(mkPill(f));
  }
  typoCard.appendChild(tRow);
  root.appendChild(typoCard);

  // Links Card
  const linkCard = document.createElement('section');
  linkCard.className = 'about-card';
  const repoLink = document.createElement('a');
  repoLink.className = 'ruled-row';
  repoLink.href = 'https://github.com/24-25ht/Quran-Explorer';
  repoLink.target = '_blank';
  repoLink.rel = 'noopener noreferrer';
  repoLink.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-title">Source Repository</div><div class="ruled-row-sub">github.com/24-25ht/Quran-Explorer</div></span><span class="ruled-row-meta">Open</span>`;
  const libBtn = document.createElement('button');
  libBtn.type = 'button';
  libBtn.className = 'ruled-row';
  libBtn.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-title">${t('navLibrary')}</div><div class="ruled-row-sub">Browse translations, Tafsirs, and reciters</div></span><span class="ruled-row-meta">Browse</span>`;
  libBtn.addEventListener('click', () => navigateTo('library'));
  linkCard.append(repoLink, libBtn);
  root.appendChild(linkCard);
}

function mkCardHead(text) {
  const h = document.createElement('h3');
  h.className = 'about-card-head';
  h.textContent = text;
  return h;
}

function mkPill(text) {
  const s = document.createElement('span');
  s.className = 'about-info-pill';
  s.textContent = text;
  return s;
}

function mkBtn(label, cls, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}
