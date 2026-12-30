// v5.0 The Leaf Renderer (Madani 604 Pages + Surah Vertical Stream + Dynamic Fit)

import { getPrefs, getState, setState, updatePrefs, prefersReducedMotion } from './store.js';
import { dataCache, dbDelete, dbGet, dbPut, getPageData, getSurahMeta, loadTajweedData, pageOf } from './db.js';
import { ensureIndopakForSurahs } from './online-data.js';
import { t, formatNum } from './i18n.js';
import { navigateTo, renderHeadCornerActions } from './router.js';
import { showToast } from './bridge.js';
import { BASMALAH_TEXT, applyFontSizeCssVar, applyTajweedCssState, buildAyahSpan, buildCartoucheEl, fitLeafToViewport, getDivisionMarker } from './leaf-markup.js';
import { renderSurahAyahByAyahStream } from './surah-view.js';

export { applyFontSizeCssVar, applyTajweedCssState };

let onOpenMarginCb = null;
let onPlaySurahCb = null;
let onAutoScrollCb = null;
let onAllSurahsCb = null;
let leafRenderSeq = 0;
let suppressNextPlaceEnterRender = false;
let leafResizeBound = false;
let leafResizeTimer = null;
export function setLeafMarginHandler(fn) { onOpenMarginCb = fn; }
export function setSurahPlayHandler(fn) { onPlaySurahCb = fn; }
export function setSurahAutoScrollHandler(fn) { onAutoScrollCb = fn; }
export function setSurahAllSurahsHandler(fn) { onAllSurahsCb = fn; }

export async function renderLeaf() {
  if (suppressNextPlaceEnterRender) {
    suppressNextPlaceEnterRender = false;
    return;
  }
  const seq = ++leafRenderSeq;
  const prefs = getPrefs();
  const leafStage = document.getElementById('place-leaf');
  const viewport = document.getElementById('leafViewport');
  const surahStream = document.getElementById('surahStream');
  const pageMark = document.getElementById('pageMark');
  const ribbon = document.getElementById('pageBookmarkRibbon');
  const cornerDock = document.getElementById('leafCornerDock');
  const head = document.getElementById('runningHead');
  const headHomeBtn = document.getElementById('headHomeBtn');
  if (!leafStage || !viewport || !surahStream || !pageMark) return;

  leafStage.classList.toggle('tj-on', !!prefs.tajweed);
  applyFontSizeCssVar(prefs.arabicSize);

  let tjMap = null;
  if (prefs.tajweed && prefs.arabicScript !== 'indopak') {
    tjMap = await loadTajweedData();
    if (seq !== leafRenderSeq) return;
  }

  if (prefs.readingMode === 'surah') {
    viewport.hidden = true;
    pageMark.hidden = true;
    if (ribbon) ribbon.hidden = true;
    if (cornerDock) cornerDock.hidden = true;
    surahStream.hidden = false;
    if (getState().place === 'leaf' && head) {
      head.hidden = false;
      if (headHomeBtn) headHomeBtn.hidden = false;
      renderHeadCornerActions();
    }
    await renderSurahAyahByAyahStream(surahStream, prefs.currentSurah, tjMap, {
      onPlaySurah: onPlaySurahCb,
      onOpenMargin: onOpenMarginCb,
      onSwitchToPage: (p, vk) => openPage(p, vk),
      onOpenSurah: (s, v) => openSurah(s, v),
      onToggleAutoScroll: onAutoScrollCb,
      onOpenAllSurahs: onAllSurahsCb,
      isStale: () => seq !== leafRenderSeq
    });
    if (seq !== leafRenderSeq) return;
  } else {
    surahStream.hidden = true;
    viewport.hidden = false;
    pageMark.hidden = true;
    if (ribbon) ribbon.hidden = false;
    if (cornerDock) cornerDock.hidden = false;
    if (getState().place === 'leaf' && head) head.hidden = true;
    await renderSingleLeafPage(viewport, pageMark, prefs.currentPage, tjMap, () => seq !== leafRenderSeq);
    if (seq !== leafRenderSeq) return;
    await syncPageCornerRibbon(prefs.currentPage);
  }
  syncRevealHeader();
  recordReadingVisit(prefs.currentPage, prefs.currentSurah);
}

async function syncPageCornerRibbon(pageNum) {
  const ribbon = document.getElementById('pageBookmarkRibbon');
  if (!ribbon) return;
  const pd = getPageData(pageNum);
  const firstKey = (pd && pd.ayahs[0]) || '1:1';
  const rec = await dbGet('bookmarks', `page_${pageNum}`) || await dbGet('bookmarks', firstKey);
  ribbon.classList.toggle('is-marked', !!(rec && rec.isPageMark));
}

export async function togglePageCornerBookmark() {
  const pageNum = getPrefs().currentPage;
  const pd = getPageData(pageNum);
  const firstKey = (pd && pd.ayahs[0]) || '1:1';
  const pageBmId = `page_${pageNum}`;
  const existing = await dbGet('bookmarks', pageBmId);
  if (existing) {
    await dbDelete('bookmarks', pageBmId);
    showToast(t('pageUnmarked'));
  } else {
    await dbPut('bookmarks', {
      key: pageBmId,
      ayahKey: firstKey,
      page: pageNum,
      isPageMark: true,
      createdAt: Date.now()
    });
    showToast(t('pageMarked'));
  }
  await syncPageCornerRibbon(pageNum);
}

async function renderSingleLeafPage(viewport, pageMark, pageNum, tjMap, isStale = () => false) {
  const prefs = getPrefs();
  const pageData = getPageData(pageNum);
  if (!pageData) return;

  let indopakMissing = false;
  let customScriptMap = null;
  if (prefs.arabicScript === 'indopak') {
    const surahsOnPage = [...new Set(pageData.ayahs.map((k) => Number(k.split(':')[0])))];
    customScriptMap = await ensureIndopakForSurahs(surahsOnPage);
    if (isStale()) return;
    if (!customScriptMap || !customScriptMap[pageData.ayahs[0]]) {
      indopakMissing = true;
    }
  }

  pageMark.textContent = `${t('pageLabel')} ${formatNum(pageData.page)} / ${formatNum(604)}`;

  const frame = document.createElement('div');
  frame.className = 'mushaf-double-frame';
  const innerFrame = document.createElement('div');
  innerFrame.className = 'mushaf-inner-frame';

  const col = document.createElement('div');
  col.className = 'leaf-column';

  const divText = getDivisionMarker(pageData.page);
  const firstSurah = getSurahMeta(Number(pageData.ayahs[0].split(':')[0]));
  const mark = document.createElement('div');
  mark.className = 'margin-division-mark';
  const left = document.createElement('span');
  left.className = 'tabular';
  left.textContent = divText || `${t('juzLabel')} ${formatNum(pageData.juz || 1)} · ${t('hizbLabel')} ${formatNum(pageData.hizb || 1)}`;
  const star = document.createElement('span');
  star.className = 'leaf-head-star';
  star.innerHTML = '<svg class="ornament-star-svg" aria-hidden="true"><use href="#i-star"/></svg>';
  const right = document.createElement('span');
  right.className = 'leaf-head-surah';
  right.textContent = firstSurah ? `${firstSurah.arabic} · ${firstSurah.name}` : '';
  mark.append(left, star, right);
  col.appendChild(mark);

  const bodyZone = document.createElement('div');
  bodyZone.className = 'leaf-body-zone';
  const flowEl = document.createElement('div');
  flowEl.className = 'leaf-inner-flow';

  if (indopakMissing) {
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
    flowEl.appendChild(notice);
  } else {
    let textBlock = null;
    const ensureBlock = () => {
      if (!textBlock) {
        textBlock = document.createElement('div');
        textBlock.className = 'leaf-text';
        textBlock.dataset.script = prefs.arabicScript;
        flowEl.appendChild(textBlock);
      }
      return textBlock;
    };

    for (const vk of pageData.ayahs) {
      const [, vNum] = vk.split(':').map(Number);
      const sNum = Number(vk.split(':')[0]);
      if (vNum === 1) {
        textBlock = null;
        const meta = getSurahMeta(sNum);
        if (meta) flowEl.appendChild(buildCartoucheEl(meta, null));
        if (sNum !== 1 && sNum !== 9) {
          const bas = document.createElement('div');
          bas.className = 'basmalah-line';
          bas.textContent = BASMALAH_TEXT;
          flowEl.appendChild(bas);
        }
      }
      const entry = dataCache.uthmani[vk];
      if (!entry) continue;
      const content = customScriptMap ? (customScriptMap[vk] || entry.t) : (tjMap && tjMap[vk] ? tjMap[vk] : entry.t);
      const isTj = !customScriptMap && !!(tjMap && tjMap[vk]);
      ensureBlock().appendChild(buildAyahSpan(vk, content, isTj, entry));
    }
  }
  bodyZone.appendChild(flowEl);
  col.appendChild(bodyZone);

  const footer = document.createElement('div');
  footer.className = 'leaf-page-footer tabular';
  footer.innerHTML = `<span class="ornament-rule"></span><span class="leaf-page-medallion"><svg class="ornament-star-svg" aria-hidden="true"><use href="#i-star"/></svg><span></span><svg class="ornament-star-svg" aria-hidden="true"><use href="#i-star"/></svg></span><span class="ornament-rule"></span>`;
  footer.querySelector('.leaf-page-medallion > span').textContent = `${t('pageLabel')} ${formatNum(pageData.page)} / ${formatNum(604)}`;
  col.appendChild(footer);

  innerFrame.appendChild(col);
  frame.appendChild(innerFrame);
  viewport.innerHTML = '';
  viewport.classList.remove('is-scrollable', 'is-fit-locked');
  viewport.appendChild(frame);
  const runFit = () => fitLeafToViewport(viewport, getPrefs().arabicSize, getPrefs().fitPageNoScroll !== false);
  runFit();
  requestAnimationFrame(() => { if (!isStale()) runFit(); });
  setTimeout(() => { if (!isStale()) runFit(); }, 120);
  setTimeout(() => { if (!isStale()) runFit(); }, 380);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { if (!isStale()) runFit(); }).catch(() => {});
  }
  if (!leafResizeBound) {
    leafResizeBound = true;
    const onResize = () => {
      clearTimeout(leafResizeTimer);
      leafResizeTimer = setTimeout(() => {
        const vp = document.getElementById('leafViewport');
        if (vp && getState().place === 'leaf' && getPrefs().readingMode === 'leaf') fitLeafToViewport(vp, getPrefs().arabicSize, getPrefs().fitPageNoScroll !== false);
      }, 90);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
  }
}

export function syncRevealHeader() {
  const prefs = getPrefs();
  const isSurah = prefs.readingMode === 'surah';
  const title = document.getElementById('revealTitle');
  const headTitle = document.getElementById('headTitle');
  const modeBtn = document.getElementById('revealModeBtn');
  const slider = document.getElementById('revealPageSlider');
  const jumpBtn = document.getElementById('revealPageJumpBtn');
  const fitBtn = document.getElementById('revealFitBtn');
  const tjBtn = document.getElementById('revealTajweedBtn');
  const scrollBtn = document.getElementById('revealAutoScrollBtn');
  const pd = getPageData(prefs.currentPage);
  const firstSurah = pd && pd.ayahs.length ? Number(pd.ayahs[0].split(':')[0]) : prefs.currentSurah;
  const sm = getSurahMeta(isSurah ? prefs.currentSurah : firstSurah);
  if (isSurah && getState().place === 'leaf' && headTitle) {
    headTitle.textContent = sm ? `${formatNum(sm.n)}. ${sm.name}` : t('ayahByAyah');
  }
  if (title) {
    title.textContent = isSurah
      ? `${sm ? sm.name : ''} · ${t('ayahByAyah')}`
      : `${sm ? sm.name : ''} · ${t('pageLabel')} ${formatNum(prefs.currentPage)} / ${formatNum(604)}`;
  }
  if (modeBtn) modeBtn.textContent = isSurah ? t('mushafPage') : t('ayahByAyah');
  if (slider) {
    slider.min = '1';
    slider.max = isSurah ? '114' : '604';
    slider.value = String((isSurah ? prefs.currentSurah : prefs.currentPage) || 1);
  }
  if (jumpBtn) {
    jumpBtn.textContent = isSurah
      ? `${formatNum(prefs.currentSurah || 1)} / ${formatNum(114)}`
      : `${formatNum(prefs.currentPage || 1)} / ${formatNum(604)}`;
  }
  if (fitBtn) {
    fitBtn.hidden = isSurah;
    fitBtn.textContent = t('fitPageShort') || 'Fit';
    fitBtn.classList.toggle('is-active', prefs.fitPageNoScroll !== false);
  }
  if (tjBtn) {
    tjBtn.textContent = t('tajweedShort');
    tjBtn.classList.toggle('is-active', !!prefs.tajweed);
  }
  if (scrollBtn) {
    scrollBtn.hidden = !isSurah;
    scrollBtn.textContent = t('autoScroll');
  }
}

export function openPage(pageNum, highlightAyahKey = null) {
  const targetPage = Math.max(1, Math.min(604, Number(pageNum) || 1));
  const pd = getPageData(targetPage);
  const firstKey = highlightAyahKey || (pd && pd.ayahs[0]) || '1:1';
  const [s, v] = firstKey.split(':').map(Number);

  updatePrefs({ readingMode: 'leaf', currentPage: targetPage, currentSurah: s || 1, currentVerse: v || 1 }, 'nav');
  setState({ highlightedAyah: highlightAyahKey || null }, 'highlight');
  suppressNextPlaceEnterRender = true;
  navigateTo('leaf');
  suppressNextPlaceEnterRender = false;
  renderLeaf().then(() => {
    if (highlightAyahKey) {
      setTimeout(() => {
        setState({ highlightedAyah: null }, 'highlight-clear');
        document.querySelectorAll('.ayah-unit.is-highlighted').forEach((el) => el.classList.remove('is-highlighted'));
      }, 2000);
    }
  });
}

export function openSurah(surahNum, verseNum = 1) {
  const s = Math.max(1, Math.min(114, Number(surahNum) || 1));
  const v = Math.max(1, Number(verseNum) || 1);
  const p = pageOf(s, v);
  updatePrefs({ readingMode: 'surah', currentSurah: s, currentVerse: v, currentPage: p }, 'nav');
  suppressNextPlaceEnterRender = true;
  navigateTo('leaf');
  suppressNextPlaceEnterRender = false;
  renderLeaf().then(() => {
    if (v > 1) {
      const target = document.querySelector(`[data-key="${s}:${v}"]`);
      if (target) target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    }
  });
}

export function syncLeafPlayingAyah(ayahKey) {
  const isPlayingAudio = getState().isAudioPlaying;
  document.querySelectorAll('.ayah-unit.is-playing, .ayah-card.is-playing').forEach((el) => el.classList.remove('is-playing'));
  document.querySelectorAll('.ayah-play-btn use').forEach((u) => u.setAttribute('href', '#i-play'));
  if (!ayahKey) return;
  document.querySelectorAll(`.ayah-unit[data-key="${ayahKey}"], .ayah-card[data-key="${ayahKey}"]`).forEach((el) => {
    el.classList.add('is-playing');
    if (getPrefs().readingMode === 'surah' && el.classList.contains('ayah-card')) {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    }
  });
  const useEl = document.querySelector(`.ayah-play-btn[data-play-key="${ayahKey}"] use`);
  if (useEl) useEl.setAttribute('href', isPlayingAudio ? '#i-pause' : '#i-play');
}

export function bindAyahClickTriggers() {
  const stage = document.getElementById('place-leaf');
  if (!stage) return;
  let lastTapKey = null;
  let lastTapTs = 0;
  let lpTimer = null;
  let lpTriggered = false;

  stage.addEventListener('pointerdown', (e) => {
    const unit = e.target.closest('.ayah-unit');
    if (!unit) return;
    lpTriggered = false;
    const key = unit.dataset.key;
    lpTimer = setTimeout(() => {
      lpTriggered = true;
      if (onOpenMarginCb && key) onOpenMarginCb(key, unit);
    }, 420);
  });

  const clearLp = () => {
    clearTimeout(lpTimer);
    lpTimer = null;
  };
  stage.addEventListener('pointermove', clearLp, { passive: true });
  stage.addEventListener('pointercancel', clearLp);

  stage.addEventListener('pointerup', (e) => {
    clearLp();
    if (lpTriggered) return;
    const unit = e.target.closest('.ayah-unit');
    if (!unit) return;
    const key = unit.dataset.key;
    const now = Date.now();
    if (lastTapKey === key && now - lastTapTs < 340) {
      lastTapKey = null;
      if (onOpenMarginCb && key) onOpenMarginCb(key, unit);
    } else {
      lastTapKey = key;
      lastTapTs = now;
    }
  });
}

function recordReadingVisit(page, surah) {
  const id = `p_${page}`;
  dbPut('readingLog', { id, page, surah, ts: Date.now() });
}
