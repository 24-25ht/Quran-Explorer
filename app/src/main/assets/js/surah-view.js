// v5.0 Original Surah Ayah-by-Ayah Core View (Surah Card, Basmalah Card & Ayah Cards with Action Buttons)

import { getPrefs, getState, updatePrefs, prefersReducedMotion } from './store.js';
import { dataCache, dbDelete, dbGet, dbGetAll, dbPut, getSurahMeta } from './db.js';
import { ensureIndopakForSurahs, ensureTranslationForSurahs } from './online-data.js';
import { getTranslationMeta } from './catalog.js';
import { t, formatNum } from './i18n.js';
import { navigateTo } from './router.js';
import { showToast } from './bridge.js';
import { BASMALAH_TEXT, applyTajweedCssState, buildRosetteSvg, buildSurahHeaderBanner, sanitizeArabic } from './leaf-markup.js';
import { playAyah, stopPlayback, togglePlayPause } from './listen.js';
import { openAudioControlsDialog } from './audio-controls.js';

function getTranslationLabel(transId) {
  const meta = getTranslationMeta(transId);
  if (meta && meta.id === transId) return `${meta.lang.toUpperCase()} — ${meta.name}`;
  return 'ENGLISH TRANSLATION';
}

export async function renderSurahAyahByAyahStream(stream, surahNum, tjMap, callbacks = {}) {
  const { onPlaySurah, onOpenMargin, onSwitchToPage, onOpenSurah, onToggleAutoScroll, onOpenAllSurahs, isStale = () => false } = callbacks;
  const prefs = getPrefs();
  const st = getState();
  const meta = getSurahMeta(surahNum);
  if (!meta) return;

  const frag = document.createDocumentFragment();
  let customScriptMap = null;
  if (prefs.arabicScript === 'indopak') {
    customScriptMap = await ensureIndopakForSurahs([surahNum]);
    if (isStale()) return;
  }

  if (prefs.arabicScript === 'indopak' && (!customScriptMap || !customScriptMap[`${surahNum}:1`])) {
    const notice = document.createElement('div');
    notice.className = 'script-notice';
    const msg = document.createElement('p');
    msg.className = 'empty-state-body';
    msg.textContent = t('scriptMissingNotice');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-line';
    btn.textContent = t('downloadIndopak');
    btn.addEventListener('click', () => navigateTo('library'));
    notice.append(msg, btn);
    stream.innerHTML = '';
    stream.appendChild(notice);
    return;
  }

  const isBundledTrans = prefs.translation === 'en.saheeh' || prefs.translation === 'bn.bengali';
  const [bookmarks, customTransMap] = await Promise.all([
    dbGetAll('bookmarks'),
    !isBundledTrans ? ensureTranslationForSurahs(prefs.translation, [surahNum]) : Promise.resolve(new Map())
  ]);
  if (isStale()) return;
  const bookmarkSet = new Set(bookmarks.map((b) => b.key));

  const getTrans = (vk) => {
    if (prefs.translation === 'en.saheeh') return dataCache.en[vk] || '';
    if (prefs.translation === 'bn.bengali') return dataCache.bn[vk] || '';
    return customTransMap.get(vk) || '';
  };

  // Surah Range Metrics
  const firstEntry = dataCache.uthmani[`${surahNum}:1`] || { j: 1, h: 1, p: meta.pages[0] };
  const lastEntry = dataCache.uthmani[`${surahNum}:${meta.verses}`] || firstEntry;
  const juzText = firstEntry.j === lastEntry.j ? formatNum(firstEntry.j) : `${formatNum(firstEntry.j)}-${formatNum(lastEntry.j)}`;
  const hizbText = firstEntry.h === lastEntry.h ? formatNum(firstEntry.h) : `${formatNum(firstEntry.h)}-${formatNum(lastEntry.h)}`;
  const revLabel = meta.revelation === 'madinah' ? t('medinan') : t('meccan');

  // 1. Upgraded Surah Header Card with two side medallions (Surah # & Ayah count)
  const headCard = document.createElement('section');
  headCard.className = 'ayah-surah-card';
  headCard.setAttribute('data-testid', `surah-header-card-${surahNum}`);

  const banner = buildSurahHeaderBanner(meta, revLabel);
  const hSpan = document.createElement('div');
  hSpan.className = 'ayah-surah-submeta tabular';
  hSpan.textContent = `${t('juzLabel')} ${juzText} · ${t('hizbLabel')} ${hizbText} · ${t('pageLabel')} ${formatNum(meta.pages[0])}-${formatNum(meta.pages[1])}`;

  const playRow = document.createElement('div');
  playRow.className = 'ayah-surah-play-row';

  const activeS = st.playingAyah ? Number(st.playingAyah.split(':')[0]) : 0;
  const isPlayingThisSurah = !!st.isAudioPlaying && activeS === surahNum;
  const isPausedThisSurah = !st.isAudioPlaying && !!st.playingAyah && activeS === surahNum;

  const playSurahBtn = document.createElement('button');
  playSurahBtn.type = 'button';
  playSurahBtn.id = 'surahHeaderPlayBtn';
  playSurahBtn.dataset.surah = String(surahNum);
  playSurahBtn.className = 'btn-accent ayah-surah-play';
  playSurahBtn.setAttribute('data-testid', `surah-play-${surahNum}`);
  playSurahBtn.innerHTML = `<svg class="icon"><use href="${isPlayingThisSurah ? '#i-pause' : '#i-play'}"/></svg><span>${isPlayingThisSurah ? t('pauseAyah') : (isPausedThisSurah ? t('resume') : t('playSurah'))}</span>`;
  playSurahBtn.addEventListener('click', () => {
    const curSt = getState();
    const curActiveS = curSt.playingAyah ? Number(curSt.playingAyah.split(':')[0]) : 0;
    if (curActiveS === surahNum && curSt.playingAyah) {
      togglePlayPause();
    } else if (onPlaySurah) {
      onPlaySurah(surahNum);
    }
  });

  const stopSurahBtn = document.createElement('button');
  stopSurahBtn.type = 'button';
  stopSurahBtn.id = 'surahHeaderStopBtn';
  stopSurahBtn.className = 'btn-line ayah-surah-stop';
  stopSurahBtn.setAttribute('data-testid', 'surah-stop-btn');
  stopSurahBtn.setAttribute('aria-label', t('stopAudio'));
  stopSurahBtn.hidden = !st.playingAyah && !st.isAudioPlaying;
  stopSurahBtn.innerHTML = `<svg class="icon"><use href="#i-stop"/></svg><span>${t('stopAudio')}</span>`;
  stopSurahBtn.addEventListener('click', () => stopPlayback({ hideBar: false }));
  playRow.append(playSurahBtn, stopSurahBtn);

  const actionGrid = document.createElement('div');
  actionGrid.className = 'ayah-surah-grid';

  const savedBtn = mkHeaderActionBtn('i-download', t('savedOffline'), false, () => navigateTo('library'));
  const tjBtn = mkHeaderActionBtn('i-theme', `${t('tajweedShort')}: ${prefs.tajweed ? t('on') : t('off')}`, !!prefs.tajweed, () => {
    const next = !getPrefs().tajweed;
    updatePrefs({ tajweed: next }, 'quick-tajweed');
    applyTajweedCssState(next);
  });
  const audioCtrlBtn = mkHeaderActionBtn('i-sliders', t('audioControls'), !!prefs.multiReciterEnabled, () => {
    openAudioControlsDialog(surahNum);
  });
  audioCtrlBtn.id = 'surahCardAudioCtrlBtn';
  audioCtrlBtn.setAttribute('data-testid', 'surah-audio-controls-btn');
  const mushafBtn = mkHeaderActionBtn('i-book', t('mushafPage'), false, () => {
    if (onSwitchToPage) onSwitchToPage(meta.pages[0], `${surahNum}:1`);
  });
  const allSurahsBtn = mkHeaderActionBtn('i-menu', t('allSurahs'), false, () => {
    if (onOpenAllSurahs) onOpenAllSurahs();
  });

  actionGrid.append(savedBtn, tjBtn, audioCtrlBtn, mushafBtn);

  // Change Surah + Jump to Ayah controls
  const jumpWrap = document.createElement('div');
  jumpWrap.className = 'ayah-surah-jump-wrap';

  const changeLbl = document.createElement('div');
  changeLbl.className = 'qs-group-label';
  changeLbl.textContent = t('changeSurah');
  const surahSel = document.createElement('select');
  surahSel.className = 'select-line';
  surahSel.setAttribute('aria-label', t('changeSurah'));
  for (const s of dataCache.surahs) {
    const opt = document.createElement('option');
    opt.value = String(s.n);
    opt.textContent = `${formatNum(s.n)}. ${s.name} (${s.arabic})`;
    if (s.n === surahNum) opt.selected = true;
    surahSel.appendChild(opt);
  }
  surahSel.addEventListener('change', () => {
    if (onOpenSurah) onOpenSurah(Number(surahSel.value) || 1, 1);
  });

  const jumpLbl = document.createElement('div');
  jumpLbl.className = 'qs-group-label';
  jumpLbl.textContent = t('jumpToAyah');
  const jumpRow = document.createElement('div');
  jumpRow.className = 'ayah-jump-row';
  const ayahInput = document.createElement('input');
  ayahInput.type = 'number';
  ayahInput.min = '1';
  ayahInput.max = String(meta.verses);
  ayahInput.value = String(prefs.currentSurah === surahNum ? (prefs.currentVerse || 1) : 1);
  ayahInput.className = 'select-line tabular ayah-jump-input';
  ayahInput.setAttribute('aria-label', t('jumpToAyah'));
  const goBtn = document.createElement('button');
  goBtn.type = 'button';
  goBtn.className = 'btn-accent';
  goBtn.textContent = t('go');

  const jumpToVerse = () => {
    const targetV = Math.max(1, Math.min(meta.verses, Math.round(Number(ayahInput.value) || 1)));
    const targetCard = stream.querySelector(`.ayah-card[data-key="${surahNum}:${targetV}"]`);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
      targetCard.classList.add('is-highlighted');
      setTimeout(() => targetCard.classList.remove('is-highlighted'), 1800);
    }
  };
  goBtn.addEventListener('click', jumpToVerse);
  ayahInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      jumpToVerse();
    }
  });
  jumpRow.append(ayahInput, goBtn, allSurahsBtn);
  jumpWrap.append(changeLbl, surahSel, jumpLbl, jumpRow);

  headCard.append(banner, hSpan, playRow, actionGrid, jumpWrap);
  frag.appendChild(headCard);

  // 2. Basmalah Card
  if (surahNum !== 1 && surahNum !== 9) {
    const basCard = document.createElement('div');
    basCard.className = 'ayah-basmalah-card';
    const basAr = document.createElement('div');
    basAr.className = 'basmalah-line';
    basAr.textContent = BASMALAH_TEXT;
    const basTr = document.createElement('div');
    basTr.className = 'ayah-basmalah-tr';
    basTr.textContent = getTrans('1:1') || 'In the name of Allah, the Entirely Merciful, the Especially Merciful';
    basCard.append(basAr, basTr);
    frag.appendChild(basCard);
  }

  // 3. Original Ayah Cards (1..verses)
  const transLabel = getTranslationLabel(prefs.translation);
  const copyLabel = t('copy');
  const copiedLabel = t('copied');
  const bmMarkedToast = t('bookmarked');
  const bmRemovedToast = t('pageUnmarked');

  for (let v = 1; v <= meta.verses; v++) {
    const vk = `${surahNum}:${v}`;
    const entry = dataCache.uthmani[vk];
    if (!entry) continue;

    const card = document.createElement('article');
    card.className = 'ayah-card';
    card.dataset.key = vk;
    card.setAttribute('data-testid', `ayah-${surahNum}-${v}`);
    if (st.playingAyah === vk) card.classList.add('is-playing');
    if (st.highlightedAyah === vk) card.classList.add('is-highlighted');

    // Card Header Row: Badge + Ref + 6 Signature Buttons
    const top = document.createElement('div');
    top.className = 'ayah-card-head';
    const left = document.createElement('div');
    left.className = 'ayah-card-title-group';
    left.innerHTML = `<span class="ayah-num-badge tabular"></span><span class="ayah-card-ref tabular"></span>`;
    left.querySelector('.ayah-num-badge').textContent = formatNum(v);
    left.querySelector('.ayah-card-ref').textContent = `${meta.name} ${surahNum}:${v}`;

    const actions = document.createElement('div');
    actions.className = 'ayah-card-actions';

    const repeatBtn = mkIconAction('i-repeat', t('repeatAyah'), prefs.repeatMode === 'ayah' && st.playingAyah === vk, () => {
      if (getPrefs().repeatMode === 'ayah' && getState().playingAyah === vk) {
        updatePrefs({ repeatMode: 'off' }, 'repeat');
        repeatBtn.classList.remove('is-active');
        showToast(`${t('settingsRepeat')}: ${t('off')}`);
      } else {
        updatePrefs({ repeatMode: 'ayah' }, 'repeat');
        repeatBtn.classList.add('is-active');
        playAyah(surahNum, v, { scope: 'single', revealOnLeaf: false });
        showToast(`${t('repeatAyah')} (${vk})`);
      }
    });

    const isPlayingThis = st.playingAyah === vk && st.isAudioPlaying;
    const playBtn = mkIconAction(isPlayingThis ? 'i-pause' : 'i-play', t('playAyah'), true, () => {
      if (getState().playingAyah === vk) togglePlayPause();
      else playAyah(surahNum, v, { scope: 'single', revealOnLeaf: false });
    }, 'ayah-play-btn');
    playBtn.setAttribute('data-play-key', vk);

    const wbwBtn = document.createElement('button');
    wbwBtn.type = 'button';
    wbwBtn.className = 'ayah-action-btn ayah-wbw-btn';
    wbwBtn.setAttribute('aria-label', t('wbwShort'));
    wbwBtn.setAttribute('data-testid', `ayah-wbw-${surahNum}-${v}`);
    wbwBtn.textContent = 'A';
    wbwBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (onOpenMargin) onOpenMargin(vk, card, 'wbw');
    });

    const tafsirBtn = mkIconAction('i-book', t('tafsirHeading'), false, (e) => {
      if (e) e.stopPropagation();
      if (onOpenMargin) onOpenMargin(vk, card, 'tafsir');
    });
    tafsirBtn.setAttribute('data-testid', `ayah-tafsir-${surahNum}-${v}`);

    const bmBtn = mkIconAction('i-bookmark', t('bookmark'), bookmarkSet.has(vk), async () => {
      const existing = await dbGet('bookmarks', vk);
      if (existing) {
        await dbDelete('bookmarks', vk);
        bmBtn.classList.remove('is-active');
        showToast(bmRemovedToast);
      } else {
        await dbPut('bookmarks', { key: vk, ayahKey: vk, page: entry.p, createdAt: Date.now() });
        bmBtn.classList.add('is-active');
        showToast(bmMarkedToast);
      }
    });

    const trText = getTrans(vk);
    const copyBtn = mkIconAction('i-copy', copyLabel, false, async () => {
      try { await navigator.clipboard.writeText(`${sanitizeArabic(entry.t)}\n\n${trText}\n(${meta.name} ${vk})`); } catch (_) {}
      showToast(copiedLabel);
    });

    actions.append(repeatBtn, playBtn, wbwBtn, tafsirBtn, bmBtn, copyBtn);
    top.append(left, actions);

    // Arabic Text
    const arDiv = document.createElement('div');
    arDiv.className = 'ayah-card-ar';
    arDiv.dataset.script = prefs.arabicScript;
    arDiv.setAttribute('dir', 'rtl');
    const content = sanitizeArabic(customScriptMap ? (customScriptMap[vk] || entry.t) : (tjMap && tjMap[vk] ? tjMap[vk] : entry.t));
    if (!customScriptMap && tjMap && tjMap[vk]) {
      const tmp = document.createElement('span');
      tmp.innerHTML = content;
      arDiv.appendChild(tmp);
    } else {
      arDiv.appendChild(document.createTextNode(content));
    }
    if (entry.s && !String(content || '').includes('۩')) {
      const saj = document.createElement('span');
      saj.className = 'sajdah-glyph';
      saj.setAttribute('aria-label', 'Sajdah');
      saj.textContent = '۩';
      arDiv.appendChild(saj);
    }
    arDiv.appendChild(buildRosetteSvg(v));
    card.append(top, arDiv);

    // Translation Box
    if (prefs.showTransInSurah !== false) {
      const trBox = document.createElement('div');
      trBox.className = 'ayah-card-trans';
      trBox.innerHTML = `<div class="ayah-card-trans-label"></div><div class="ayah-card-trans-text"></div>`;
      trBox.querySelector('.ayah-card-trans-label').textContent = transLabel;
      trBox.querySelector('.ayah-card-trans-text').textContent = trText || t('notDownloaded');
      card.appendChild(trBox);
    }

    // Card Footer Meta
    const foot = document.createElement('div');
    foot.className = 'ayah-card-meta tabular';
    const metaInfo = document.createElement('span');
    metaInfo.textContent = `${t('juzLabel')} ${formatNum(entry.j)} · ${t('hizbLabel')} ${formatNum(entry.h)} · ${t('pageLabel')} ${formatNum(entry.p)}`;
    const pageBtn = document.createElement('button');
    pageBtn.type = 'button';
    pageBtn.className = 'btn-text ayah-page-link';
    pageBtn.textContent = `${t('openPageBtn')} ${formatNum(entry.p)}`;
    pageBtn.addEventListener('click', () => { if (onSwitchToPage) onSwitchToPage(entry.p, vk); });
    foot.append(metaInfo, pageBtn);
    card.appendChild(foot);
    frag.appendChild(card);
  }

  // 4. Prev / Next Surah Footer
  const navEnd = document.createElement('div');
  navEnd.className = 'surah-end-card';
  if (surahNum > 1) {
    const pm = getSurahMeta(surahNum - 1);
    navEnd.appendChild(mkNavSurahBtn(`< ${pm ? pm.name : surahNum - 1}`, 'btn-line', () => onOpenSurah && onOpenSurah(surahNum - 1, 1)));
  }
  if (surahNum < 114) {
    const nm = getSurahMeta(surahNum + 1);
    navEnd.appendChild(mkNavSurahBtn(`${nm ? nm.name : surahNum + 1} >`, 'btn-accent', () => onOpenSurah && onOpenSurah(surahNum + 1, 1)));
  }
  frag.appendChild(navEnd);
  if (isStale()) return;
  stream.innerHTML = '';
  stream.appendChild(frag);
}

function mkNavSurahBtn(label, cls, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

function mkHeaderActionBtn(iconId, label, active, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `ayah-surah-btn${active ? ' is-active' : ''}`;
  b.innerHTML = `<svg class="icon"><use href="#${iconId}"/></svg><span></span>`;
  b.querySelector('span').textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

function mkIconAction(iconId, label, active, onClick, extraCls = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `ayah-action-btn ${extraCls}${active ? ' is-active' : ''}`.trim();
  b.setAttribute('aria-label', label);
  b.innerHTML = `<svg class="icon"><use href="#${iconId}"/></svg>`;
  b.addEventListener('click', onClick);
  return b;
}
