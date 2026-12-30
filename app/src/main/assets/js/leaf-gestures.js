// v5.0 Leaf Direct-Tracking Swipes (Arabic Book RTL + Flip), Corner Controls & Persistent Reveal

import { getPrefs, getState, setState, updatePrefs, prefersReducedMotion } from './store.js';
import { getPageData } from './db.js';
import { applyFontSizeCssVar, applyTajweedCssState, openPage, openSurah, renderLeaf, syncRevealHeader, togglePageCornerBookmark } from './leaf.js';
import { navigateTo } from './router.js';
import { toggleDrawer } from './contents.js';
import { openPageJumpDialog } from './home.js';
import { openQuickSettingsDialog } from './quick-settings.js';
import { openMargin } from './margin.js';
import { formatNum, t } from './i18n.js';
import { showToast } from './bridge.js';

let lastDoubleTapCheck = 0;
let autoScrollTimer = null;

export function stopSurahAutoScroll() {
  if (autoScrollTimer) {
    clearInterval(autoScrollTimer);
    autoScrollTimer = null;
  }
  document.getElementById('revealAutoScrollBtn')?.classList.remove('is-active');
  document.getElementById('surahCardAutoScrollBtn')?.classList.remove('is-active');
}

export function toggleSurahAutoScroll() {
  if (autoScrollTimer) {
    stopSurahAutoScroll();
    return false;
  }
  if (getPrefs().readingMode !== 'surah') return false;
  document.getElementById('revealAutoScrollBtn')?.classList.add('is-active');
  document.getElementById('surahCardAutoScrollBtn')?.classList.add('is-active');
  hideReveal();
  autoScrollTimer = setInterval(() => {
    if (getPrefs().readingMode !== 'surah' || getState().place !== 'leaf') {
      stopSurahAutoScroll();
      return;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      stopSurahAutoScroll();
      return;
    }
    window.scrollBy(0, 1);
  }, 36);
  return true;
}

export function showReveal() {
  const layer = document.getElementById('revealLayer');
  const stage = document.getElementById('place-leaf');
  if (!layer) return;
  layer.classList.add('is-open');
  layer.setAttribute('aria-hidden', 'false');
  if (stage) stage.classList.add('is-reveal-open');
  setState({ revealOpen: true }, 'reveal');
  syncRevealHeader();
}

export function hideReveal() {
  const layer = document.getElementById('revealLayer');
  const stage = document.getElementById('place-leaf');
  if (!layer) return;
  layer.classList.remove('is-open');
  layer.setAttribute('aria-hidden', 'true');
  if (stage) stage.classList.remove('is-reveal-open');
  setState({ revealOpen: false }, 'reveal');
}

function computeSwipeDelta(dx, prefs) {
  // Default Arabic book RTL: swiping right (dx > 0) turns forward (+1); swiping left goes back (-1).
  // When prefs.flipSwipe is true, swiping left (dx < 0) advances forward (+1).
  const arabicForward = dx > 0;
  return prefs.flipSwipe ? (arabicForward ? -1 : 1) : (arabicForward ? 1 : -1);
}

function commitHorizontalTurn(dx, dt, viewport, prefs) {
  const w = window.innerWidth || 360;
  const velocity = Math.abs(dx) / Math.max(16, dt);
  const shouldCommit = Math.abs(dx) >= w * 0.18 || velocity >= 0.32;
  const delta = computeSwipeDelta(dx, prefs);

  if (prefs.readingMode === 'surah') {
    const nextSurah = prefs.currentSurah + delta;
    if (shouldCommit && nextSurah >= 1 && nextSurah <= 114) {
      if (getState().revealOpen) hideReveal();
      openSurah(nextSurah);
    }
    return;
  }

  const target = prefs.currentPage + delta;
  if (shouldCommit && target >= 1 && target <= 604) {
    if (getState().revealOpen) hideReveal();
    const exitX = dx > 0 ? w : -w;
    if (prefersReducedMotion()) {
      viewport.style.transform = '';
      openPage(target);
    } else {
      viewport.style.transform = `translateX(${exitX}px)`;
      setTimeout(() => {
        viewport.style.transition = 'none';
        viewport.style.transform = `translateX(${-exitX * 0.2}px)`;
        openPage(target);
        requestAnimationFrame(() => {
          viewport.style.transition = '';
          viewport.style.transform = '';
        });
      }, 190);
    }
  } else {
    viewport.style.transform = '';
  }
}

export function initLeafGestures() {
  const stage = document.getElementById('place-leaf');
  const viewport = document.getElementById('leafViewport');
  if (!stage || !viewport) return;

  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let startTime = 0;
  let lockedAxis = null; // 'x' | 'y' | null
  let tracking = false;

  stage.addEventListener('pointerdown', (e) => {
    if (autoScrollTimer && !e.target.closest('#revealAutoScrollBtn, #surahCardAutoScrollBtn')) stopSurahAutoScroll();
    if (getState().marginAyah || getState().drawerOpen) return;
    if (e.target.closest('button, a, input, select, textarea, label, .reveal-strip, .leaf-corner-dock, .script-notice')) return;
    const w = window.innerWidth || 360;
    if (e.clientX < 8 || e.clientX > w - 8) return;

    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
    startTime = Date.now();
    lockedAxis = null;
    tracking = true;
  });

  stage.addEventListener('pointermove', (e) => {
    if (!tracking) return;
    lastX = e.clientX;
    lastY = e.clientY;
    const prefs = getPrefs();
    const dx = lastX - startX;
    const dy = lastY - startY;

    if (!lockedAxis) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > 1.15 * Math.abs(dy)) {
        lockedAxis = 'x';
        if (prefs.readingMode === 'leaf') viewport.classList.add('is-dragging');
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      } else if (Math.abs(dy) > 12) {
        lockedAxis = 'y';
        tracking = false;
        return;
      } else {
        return;
      }
    }

    if (lockedAxis === 'x' && prefs.readingMode === 'leaf') {
      const page = prefs.currentPage;
      const delta = computeSwipeDelta(dx, prefs);
      let effectiveDx = dx;
      if ((page <= 1 && delta < 0) || (page >= 604 && delta > 0)) {
        effectiveDx = dx * 0.25;
      }
      viewport.style.transform = `translateX(${effectiveDx}px)`;
    }
  });

  const finishDrag = (e) => {
    if (!tracking) return;
    tracking = false;
    viewport.classList.remove('is-dragging');
    try {
      if (stage.hasPointerCapture && stage.hasPointerCapture(e.pointerId)) {
        stage.releasePointerCapture(e.pointerId);
      }
    } catch (_) {}

    const prefs = getPrefs();
    const dt = Math.max(16, Date.now() - startTime);
    const dx = (e.clientX || lastX) - startX;
    const dy = (e.clientY || lastY) - startY;
    const w = window.innerWidth || 360;

    if (lockedAxis === 'x') {
      commitHorizontalTurn(dx, dt, viewport, prefs);
      return;
    }

    if (Math.hypot(dx, dy) < 12 && !e.target.closest('.reveal-strip, .leaf-corner-dock, button')) {
      const now = Date.now();
      if (e.target.closest('.ayah-unit')) {
        if (now - lastDoubleTapCheck < 350) {
          lastDoubleTapCheck = 0;
          return;
        }
        lastDoubleTapCheck = now;
      }

      if (getState().revealOpen) {
        hideReveal();
        return;
      }

      if (prefs.readingMode === 'surah') {
        return;
      }

      const relX = (e.clientX || lastX) / w;
      if (relX >= 0.24 && relX <= 0.76) {
        showReveal();
      } else {
        const tapDelta = prefs.flipSwipe ? (relX < 0.24 ? -1 : 1) : (relX < 0.24 ? 1 : -1);
        const target = prefs.currentPage + tapDelta;
        if (target >= 1 && target <= 604) openPage(target);
      }
    }
  };

  stage.addEventListener('pointerup', finishDrag);
  stage.addEventListener('pointercancel', (e) => {
    if (!tracking) return;
    const dx = lastX - startX;
    const dt = Math.max(16, Date.now() - startTime);
    const prefs = getPrefs();
    tracking = false;
    viewport.classList.remove('is-dragging');
    if (lockedAxis === 'x') {
      commitHorizontalTurn(dx, dt, viewport, prefs);
    } else {
      viewport.style.transform = '';
    }
  });

  document.getElementById('pageBookmarkRibbon')?.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePageCornerBookmark();
  });

  document.getElementById('leafHomeBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    hideReveal();
    navigateTo('home');
  });

  document.getElementById('leafMenuBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    showReveal();
  });

  bindRevealActions();
}

function stepLeaf(delta) {
  const prefs = getPrefs();
  if (prefs.readingMode === 'surah') {
    const nextSurah = Math.max(1, Math.min(114, (prefs.currentSurah || 1) + delta));
    if (nextSurah !== prefs.currentSurah) openSurah(nextSurah);
  } else {
    const nextPage = Math.max(1, Math.min(604, (prefs.currentPage || 1) + delta));
    if (nextPage !== prefs.currentPage) openPage(nextPage);
  }
}

function bindRevealActions() {
  document.getElementById('revealHomeBtn')?.addEventListener('click', () => {
    hideReveal();
    navigateTo('home');
  });

  document.getElementById('revealContentsBtn')?.addEventListener('click', () => {
    hideReveal();
    toggleDrawer(true);
  });

  document.getElementById('revealTitle')?.addEventListener('click', () => {
    if (getPrefs().readingMode === 'surah') {
      hideReveal();
      toggleDrawer(true, 'surahs');
    } else {
      openPageJumpDialog();
    }
  });

  document.getElementById('revealPageJumpBtn')?.addEventListener('click', () => {
    if (getPrefs().readingMode === 'surah') {
      hideReveal();
      toggleDrawer(true, 'surahs');
    } else {
      openPageJumpDialog();
    }
  });

  document.getElementById('revealPrevPageBtn')?.addEventListener('click', () => stepLeaf(-1));
  document.getElementById('revealNextPageBtn')?.addEventListener('click', () => stepLeaf(1));

  const slider = document.getElementById('revealPageSlider');
  const jumpBtn = document.getElementById('revealPageJumpBtn');
  slider?.addEventListener('input', () => {
    if (!jumpBtn) return;
    const max = getPrefs().readingMode === 'surah' ? 114 : 604;
    jumpBtn.textContent = `${formatNum(Number(slider.value) || 1)} / ${formatNum(max)}`;
  });
  slider?.addEventListener('change', () => {
    const val = Number(slider.value) || 1;
    if (getPrefs().readingMode === 'surah') openSurah(val);
    else openPage(val);
  });

  document.getElementById('revealFontMinusBtn')?.addEventListener('click', () => {
    const next = Math.max(15, (getPrefs().arabicSize || 28) - 2);
    updatePrefs({ arabicSize: next }, 'size');
    applyFontSizeCssVar(next);
    renderLeaf();
  });

  document.getElementById('revealFontPlusBtn')?.addEventListener('click', () => {
    const prefs = getPrefs();
    const next = Math.min(34, (prefs.arabicSize || 28) + 2);
    updatePrefs({ arabicSize: next }, 'size');
    applyFontSizeCssVar(next);
    renderLeaf();
    if (prefs.readingMode === 'leaf' && prefs.fitPageNoScroll !== false) {
      showToast('Max size is capped by Fit to Page');
    }
  });

  document.getElementById('revealFitBtn')?.addEventListener('click', () => {
    const next = !(getPrefs().fitPageNoScroll !== false);
    updatePrefs({ fitPageNoScroll: next }, 'fit-page');
    showToast(next ? (t('fitNoScroll') || 'Fit to Page (No Scroll)') : (t('comfortableScroll') || 'Comfortable Scroll'));
  });

  document.getElementById('revealTajweedBtn')?.addEventListener('click', () => {
    const next = !getPrefs().tajweed;
    updatePrefs({ tajweed: next }, 'tajweed');
    applyTajweedCssState(next);
    renderLeaf();
    showToast(`${t('settingsTajweed')}: ${next ? t('on') : t('off')}`);
  });

  document.getElementById('revealModeBtn')?.addEventListener('click', () => {
    stopSurahAutoScroll();
    const prefs = getPrefs();
    const nextMode = prefs.readingMode === 'leaf' ? 'surah' : 'leaf';
    updatePrefs({ readingMode: nextMode }, 'mode');
    renderLeaf();
  });

  document.getElementById('revealAutoScrollBtn')?.addEventListener('click', () => {
    toggleSurahAutoScroll();
  });

  document.getElementById('revealListenBtn')?.addEventListener('click', () => {
    hideReveal();
    navigateTo('listen');
  });

  document.getElementById('revealStudyBtn')?.addEventListener('click', () => {
    const prefs = getPrefs();
    const pd = getPageData(prefs.currentPage);
    const key = prefs.readingMode === 'surah'
      ? `${prefs.currentSurah || 1}:${prefs.currentVerse || 1}`
      : ((pd && pd.ayahs && pd.ayahs[0]) || '1:1');
    hideReveal();
    openMargin(key, null, 'overview');
  });

  document.getElementById('revealAppearanceBtn')?.addEventListener('click', () => {
    hideReveal();
    openQuickSettingsDialog();
  });

  document.getElementById('revealSearchBtn')?.addEventListener('click', () => {
    hideReveal();
    navigateTo('search');
  });

  document.getElementById('revealBookmarksBtn')?.addEventListener('click', () => {
    hideReveal();
    toggleDrawer(true, 'saved');
  });
}
