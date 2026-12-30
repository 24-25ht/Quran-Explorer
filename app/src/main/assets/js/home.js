// v5.5 Branded Home Place: Emblem Masthead, Continue Reading + Active Picks, Prayer Strip, Feature Grid (No Redundant Search) & Landmarks

import { getPrefs, updatePrefs } from './store.js';
import { dataCache, dbGetAll, getPageData, getSurahMeta, pageOf } from './db.js';
import { getAllReciters, getAllTafsirs, getReciterMeta, getTafsirMeta, getTranslationLanguages, getTranslationMeta } from './catalog.js';
import { t, formatNum } from './i18n.js';
import { navigateTo } from './router.js';
import { openPage, openSurah } from './leaf.js';
import { sanitizeArabic } from './leaf-markup.js';
import { toggleDrawer } from './contents.js';
import { closeDialog, openModalShell } from './bridge.js';
import { calculateSolarTimings } from './ledger-calc.js';
import { playAyah } from './listen.js';

export function openPageJumpDialog() {
  const prefs = getPrefs();
  const body = document.createElement('div');
  body.className = 'dialog-scroll-body';

  const hint = document.createElement('p');
  hint.className = 'empty-state-body';
  hint.textContent = t('enterPagePrompt');

  const input = document.createElement('input');
  input.type = 'number';
  input.min = '1';
  input.max = '604';
  input.inputMode = 'numeric';
  input.className = 'input-line tabular';
  input.value = String(prefs.currentPage || 1);
  input.setAttribute('aria-label', t('jumpToPage'));

  const submit = () => {
    const num = Math.max(1, Math.min(604, Math.round(Number(input.value) || 1)));
    closeDialog();
    openPage(num);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  });
  body.append(hint, input);

  const foot = document.createElement('div');
  foot.className = 'dialog-actions';
  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-line';
  cancelBtn.textContent = t('close');
  cancelBtn.addEventListener('click', () => closeDialog());
  const goBtn = document.createElement('button');
  goBtn.type = 'button';
  goBtn.className = 'btn-accent';
  goBtn.textContent = t('go');
  goBtn.addEventListener('click', submit);
  foot.append(cancelBtn, goBtn);

  openModalShell({ title: t('jumpToPage'), bodyEl: body, footerEl: foot });
  setTimeout(() => { input.focus(); input.select(); }, 50);
}

export async function renderHomePlace() {
  const root = document.getElementById('homeRoot');
  if (!root) return;
  const prefs = getPrefs();
  const pageData = getPageData(prefs.currentPage) || { page: 1, juz: 1, hizb: 1, ayahs: ['1:1'] };
  const firstKey = pageData.ayahs && pageData.ayahs[0] ? pageData.ayahs[0] : `${prefs.currentSurah}:1`;
  const surahNum = Number(firstKey.split(':')[0]) || prefs.currentSurah || 1;
  const surahMeta = getSurahMeta(surahNum);
  const logs = await dbGetAll('readingLog');
  const visitedCount = new Set(logs.map((l) => Number(l.page)).filter((p) => p >= 1 && p <= 604)).size;
  const pct = Math.min(100, Math.round((Math.max(visitedCount, prefs.currentPage) / 604) * 100));

  root.innerHTML = '';

  // Branded Masthead with Geometric Emblem
  const mast = document.createElement('div');
  mast.className = 'home-masthead';
  const left = document.createElement('div');
  left.className = 'home-brand-left';
  left.innerHTML = `
    <span class="home-brand-badge"><svg aria-hidden="true"><use href="#i-brand"/></svg></span>
    <div>
      <div class="home-title">${t('appTitle')}</div>
      <div class="home-brand-tagline">Offline & Global Study Companion</div>
    </div>`;
  const hAr = document.createElement('div');
  hAr.className = 'home-ar-sub';
  hAr.setAttribute('dir', 'rtl');
  hAr.textContent = 'القرآن الكريم';
  mast.append(left, hAr);
  root.appendChild(mast);

  const div = document.createElement('div');
  div.className = 'ornament-divider';
  div.innerHTML = '<span class="ornament-divider-line"></span><svg class="ornament-divider-star" aria-hidden="true"><use href="#i-star"/></svg><span class="ornament-divider-line"></span>';
  root.appendChild(div);

  // Continue Reading Card (preferred reading mode glowing first on the left)
  const trMeta = getTranslationMeta(prefs.translation);
  const recMeta = getReciterMeta(prefs.reciterId);
  const tfMeta = getTafsirMeta(prefs.tafsirSlug);
  const preferredMode = prefs.readingMode === 'leaf' ? 'leaf' : 'surah';
  const lastAyahNum = prefs.currentVerse || 1;

  const hero = document.createElement('section');
  hero.className = 'home-hero home-continue-card';
  hero.setAttribute('data-testid', 'home-continue-card');
  hero.innerHTML = `
    <div class="home-hero-kicker">${t('continueReading')}</div>
    <div class="home-hero-surah">${surahMeta ? `${formatNum(surahMeta.n)}. ${surahMeta.name} · ${surahMeta.arabic}` : `${t('surahLabel')} ${formatNum(surahNum)}`}</div>
    <div class="home-hero-meta tabular">${t('versesLabel')} ${formatNum(lastAyahNum)} · ${t('pageLabel')} ${formatNum(pageData.page)} / ${formatNum(604)} · ${t('juzLabel')} ${formatNum(pageData.juz || 1)} · ${formatNum(pct)}%</div>
    <div class="home-progress-track"><div class="home-progress-fill" style="width:${pct}%"></div></div>`;

  const activePills = document.createElement('div');
  activePills.className = 'home-active-pills';
  const scriptPill = prefs.arabicScript === 'indopak' ? 'IndoPak' : 'Uthmani';
  for (const txt of [scriptPill, trMeta.lang, tfMeta.name.split('(')[0].trim(), recMeta.name.split(' ').slice(-1)[0]]) {
    const sp = document.createElement('span');
    sp.className = 'home-meta-pill';
    sp.textContent = txt;
    activePills.appendChild(sp);
  }
  hero.appendChild(activePills);

  const heroBtns = document.createElement('div');
  heroBtns.className = 'home-hero-actions';

  const openSurahBtn = document.createElement('button');
  openSurahBtn.type = 'button';
  openSurahBtn.className = preferredMode === 'surah' ? 'btn-accent btn-mode-glow' : 'btn-line';
  openSurahBtn.setAttribute('data-testid', 'home-open-surah');
  openSurahBtn.setAttribute('data-preferred', preferredMode === 'surah' ? 'true' : 'false');
  openSurahBtn.textContent = t('ayahByAyah');
  openSurahBtn.addEventListener('click', () => {
    updatePrefs({ readingMode: 'surah' }, 'mode');
    openSurah(surahNum, lastAyahNum);
  });

  const openLeafBtn = document.createElement('button');
  openLeafBtn.type = 'button';
  openLeafBtn.className = preferredMode === 'leaf' ? 'btn-accent btn-mode-glow' : 'btn-line';
  openLeafBtn.setAttribute('data-testid', 'home-open-leaf');
  openLeafBtn.setAttribute('data-preferred', preferredMode === 'leaf' ? 'true' : 'false');
  openLeafBtn.textContent = t('mushafPage');
  openLeafBtn.addEventListener('click', () => {
    updatePrefs({ readingMode: 'leaf' }, 'mode');
    openPage(prefs.currentPage);
  });

  const audioBtn = document.createElement('button');
  audioBtn.type = 'button';
  audioBtn.className = 'btn-line';
  audioBtn.textContent = t('playAyah');
  audioBtn.addEventListener('click', () => playAyah(surahNum, lastAyahNum, { revealOnLeaf: false }));

  if (preferredMode === 'leaf') heroBtns.append(openLeafBtn, openSurahBtn, audioBtn);
  else heroBtns.append(openSurahBtn, openLeafBtn, audioBtn);
  hero.appendChild(heroBtns);
  root.appendChild(hero);

  // Live Next Prayer Summary Row
  const prayerRow = document.createElement('button');
  prayerRow.type = 'button';
  prayerRow.className = 'home-prayer-strip';
  if (prefs.prayerArea) {
    const timings = calculateSolarTimings(new Date(), prefs.prayerArea);
    const list = [
      ['fajr', timings.fajr],
      ['dhuhr', timings.dhuhr],
      ['asr', timings.asr],
      ['maghrib', timings.maghrib],
      ['isha', timings.isha]
    ];
    const next = list.find(([, dt]) => dt.getTime() > Date.now()) || ['fajr', new Date(timings.fajr.getTime() + 86400000)];
    const timeStr = next[1].toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    prayerRow.innerHTML = `
      <span class="ruled-row-main">
        <div class="ruled-row-title">${t(next[0])} · ${timeStr}</div>
        <div class="ruled-row-sub">${prefs.prayerArea.cityName} · ${t('navPrayer')}</div>
      </span>
      <span class="ruled-row-meta">${t('todaysPrayers')}</span>`;
  } else {
    prayerRow.innerHTML = `
      <span class="ruled-row-main">
        <div class="ruled-row-title">${t('navPrayer')}</div>
        <div class="ruled-row-sub">${t('prayerNoAreaBody')}</div>
      </span>
      <span class="ruled-row-meta">${t('setArea')}</span>`;
  }
  prayerRow.addEventListener('click', () => navigateTo('prayer'));
  root.appendChild(prayerRow);

  // Quiet Daily Reflection Verse (100% real bundled Quran text)
  const verseKeys = ['94:5', '13:28', '2:286', '65:3', '2:152', '39:53', '29:69', '16:97', '3:139', '55:13'];
  const dayIdx = Math.floor(Date.now() / 86400000) % verseKeys.length;
  const rKey = verseKeys[dayIdx];
  const rEntry = dataCache.uthmani[rKey];
  if (rEntry) {
    const [rs, rv] = rKey.split(':').map(Number);
    const rMeta = getSurahMeta(rs);
    const rTr = (prefs.translation === 'bn.bengali' ? dataCache.bn[rKey] : dataCache.en[rKey]) || dataCache.en[rKey] || '';
    const vCard = document.createElement('button');
    vCard.type = 'button';
    vCard.className = 'home-verse-card';
    vCard.setAttribute('data-testid', 'home-verse-card');
    vCard.innerHTML = `<div class="home-verse-head"><span>Daily Ayah</span><span class="tabular"></span></div><div class="home-verse-ar" dir="rtl"></div><div class="home-verse-tr"></div>`;
    vCard.querySelector('.home-verse-head > span:last-child').textContent = `${rMeta ? rMeta.name : rs} ${rKey}`;
    vCard.querySelector('.home-verse-ar').textContent = sanitizeArabic(rEntry.t);
    vCard.querySelector('.home-verse-tr').textContent = rTr;
    vCard.addEventListener('click', () => {
      if (prefs.readingMode === 'surah') openSurah(rs, rv);
      else openPage(pageOf(rs, rv), rKey);
    });
    root.appendChild(vCard);
  }

  // Balanced 10-Tile Feature Grid (Search now lives permanently in top bar!)
  const grid = document.createElement('div');
  grid.className = 'home-feature-grid';
  const tiles = [
    [t('allSurahs'), '114 Surahs index', 'i-book', 'home-surahs-btn', () => toggleDrawer(true, 'surahs')],
    [t('allJuz'), '30 Juz & 60 Hizb', 'i-star', 'home-juz-btn', () => toggleDrawer(true, 'juz')],
    [t('jumpToPage'), 'Madani pages 1-604', 'i-sliders', 'home-page-jump-btn', () => openPageJumpDialog()],
    [t('navPlanner'), `${formatNum(visitedCount)}/604 visited`, 'i-clock', 'home-nav-planner', () => navigateTo('planner')],
    [t('navStudy'), `${formatNum(getAllTafsirs().length)} Tafsirs & WBW`, 'i-trans', 'home-nav-study', () => navigateTo('study')],
    [t('navListen'), `${formatNum(getAllReciters().length)} reciters & styles`, 'i-play', 'home-nav-listen', () => navigateTo('listen')],
    [t('navTajweed'), 'Color rules & Waqf', 'i-theme', 'home-nav-tajweed', () => navigateTo('tajweed')],
    [t('navLibrary'), `${formatNum(getTranslationLanguages().length)} languages & packs`, 'i-download', 'home-nav-library', () => navigateTo('library')],
    [t('revealBookmarks'), 'Pages, Ayat & history', 'i-bookmark', 'home-bookmarks-btn', () => toggleDrawer(true, 'saved')],
    [t('navSettings'), 'Appearance Studio', 'i-settings', 'home-nav-settings', () => navigateTo('settings')]
  ];
  for (const [title, sub, iconId, testId, handler] of tiles) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'home-feature-tile';
    b.setAttribute('data-testid', testId);
    b.innerHTML = `<div class="home-feature-top"><span class="home-feature-title"></span><span class="home-tile-icon-well"><svg class="icon"><use href="#${iconId}"/></svg></span></div><div class="home-feature-sub"></div>`;
    b.querySelector('.home-feature-title').textContent = title;
    b.querySelector('.home-feature-sub').textContent = sub;
    b.addEventListener('click', handler);
    grid.appendChild(b);
  }
  root.appendChild(grid);

  // Landmarks
  root.appendChild(mkHead(t('quickLandmarks')));
  const lmList = document.createElement('div');
  lmList.className = 'ruled-list';
  const landmarks = [
    ['Al-Fatihah', '1:1', 1, () => openPage(1, '1:1')],
    ['Ayat al-Kursi', '2:255', 42, () => openPage(42, '2:255')],
    ['Surah Al-Kahf', '18:1', 293, () => openPage(293, '18:1')],
    ['Surah Ya-Sin', '36:1', 440, () => openPage(440, '36:1')],
    ['Surah Al-Mulk', '67:1', 562, () => openPage(562, '67:1')]
  ];
  for (const [name, key, page, handler] of landmarks) {
    lmList.appendChild(mkRow(name, `${key} · ${t('pageLabel')} ${formatNum(page)}`, `${t('pageLabel')} ${formatNum(page)}`, handler));
  }
  lmList.appendChild(mkRow(t('navAbout'), 'Version 5.5 (Build 30) · Sources & Highlights', '', () => navigateTo('about')));
  root.appendChild(lmList);
}

function mkHead(text) {
  const h = document.createElement('div');
  h.className = 'section-head';
  h.textContent = text;
  return h;
}

function mkRow(title, sub, meta, onClick) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'ruled-row';
  row.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-title"></div><div class="ruled-row-sub"></div></span><span class="ruled-row-meta tabular"></span>`;
  row.querySelector('.ruled-row-title').textContent = title;
  row.querySelector('.ruled-row-sub').textContent = sub;
  row.querySelector('.ruled-row-meta').textContent = meta ? `${meta} ›` : '›';
  row.addEventListener('click', onClick);
  return row;
}
