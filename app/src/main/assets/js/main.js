// v5.5 Application Entrypoint & Lifecycle Boot

import { getPrefs, getState, setState, subscribe } from './store.js';
import { loadFrozenAssets, openDatabase } from './db.js';
import { loadCatalogData } from './catalog.js';
import { loadI18n } from './i18n.js';
import { applyThemeToDomAndNative, initInsetsBridge, initThemeBridge, signalAppReady } from './bridge.js';
import { initBackHandler, navigateTo, registerRouterHooks } from './router.js';
import { renderHomePlace } from './home.js';
import { bindAyahClickTriggers, renderLeaf, setLeafMarginHandler, setSurahAllSurahsHandler, setSurahAutoScrollHandler, setSurahPlayHandler, syncLeafPlayingAyah } from './leaf.js';
import { hideReveal, initLeafGestures, showReveal, stopSurahAutoScroll, toggleSurahAutoScroll } from './leaf-gestures.js';
import { initContentsDrawer, toggleDrawer } from './contents.js';
import { closeMargin, initMarginSheet, openMargin } from './margin.js';
import { hideAudioBar, initAudioEngine, playSurah } from './listen.js';
import { renderListenPlace, syncListenTimeUi } from './listen-view.js';
import { initLegacyAudioBar, syncLegacyAudioBar, syncLegacyAudioBarTime, syncSurahHeaderAudioButtons } from './audio-controls.js';
import { renderLibraryPlace } from './library.js';
import { renderCatalogPlace } from './catalog-view.js';
import { clearLedgerTimer, initNativeLocationHandler, renderLedgerPlace } from './ledger.js';
import { renderSearchPlace } from './search.js';
import { renderSettingsPlace } from './settings.js';
import { renderAboutPlace } from './about.js';
import { renderPlannerPlace, renderStudyPlace, renderTajweedPlace } from './features.js';
import { maybeShowOnboarding } from './onboarding.js';

async function boot() {
  initInsetsBridge();
  initThemeBridge();
  initBackHandler();
  initNativeLocationHandler();

  await Promise.all([
    openDatabase(),
    loadFrozenAssets(),
    loadCatalogData(),
    loadI18n(getPrefs().uiLang)
  ]);

  setState({ dataReady: true }, 'boot');

  initAudioEngine();
  initLegacyAudioBar();
  initContentsDrawer();
  initMarginSheet();
  initLeafGestures();
  bindAyahClickTriggers();
  setLeafMarginHandler((ayahKey, el, section) => openMargin(ayahKey, el, section));
  setSurahPlayHandler((surahNum) => playSurah(surahNum, 1));
  setSurahAutoScrollHandler(() => toggleSurahAutoScroll());
  setSurahAllSurahsHandler(() => toggleDrawer(true, 'surahs'));

  registerRouterHooks({
    onCloseMargin: closeMargin,
    onCloseReveal: hideReveal,
    onCloseDrawer: () => toggleDrawer(false),
    onPlaceLeave: (prev) => {
      if (prev === 'prayer') clearLedgerTimer();
      if (prev === 'leaf') { stopSurahAutoScroll(); hideAudioBar(); }
    },
    onPlaceEnter: (place) => {
      syncLegacyAudioBar();
      if (place === 'home') renderHomePlace();
      else if (place === 'leaf') renderLeaf();
      else if (place === 'listen') renderListenPlace();
      else if (place === 'prayer') renderLedgerPlace();
      else if (place === 'library') renderLibraryPlace();
      else if (place === 'catalog') renderCatalogPlace();
      else if (place === 'search') renderSearchPlace();
      else if (place === 'settings') renderSettingsPlace();
      else if (place === 'about') renderAboutPlace();
      else if (place === 'planner') renderPlannerPlace();
      else if (place === 'study') renderStudyPlace();
      else if (place === 'tajweed') renderTajweedPlace();
    }
  });

  subscribe((st, reason) => {
    if (reason === 'audio-time') {
      syncLegacyAudioBarTime();
      syncListenTimeUi();
      return;
    }
    if (reason === 'audio-play' || reason === 'audio-pause' || reason === 'audio-stop' || reason === 'audio-target' || reason === 'audio-bar' || reason === 'audio-prefs') {
      syncLeafPlayingAyah(st.playingAyah);
      syncLegacyAudioBar();
      syncSurahHeaderAudioButtons();
      if (st.place === 'listen' && (reason === 'audio-play' || reason === 'audio-pause' || reason === 'audio-stop')) renderListenPlace();
      return;
    }
    const refreshReasons = new Set([
      'script', 'trans-surah', 'i18n', 'quick-mode', 'quick-trans',
      'quick-tajweed', 'quick-size', 'quick-theme', 'mode', 'trans',
      'tajweed', 'size', 'tafsir', 'reciter', 'fit-page'
    ]);
    if (refreshReasons.has(reason)) {
      if (reason === 'mode' || reason === 'quick-mode') {
        stopSurahAutoScroll();
        if (getPrefs().readingMode !== 'surah') hideAudioBar();
      }
      if (st.place === 'leaf') renderLeaf();
      if (st.place === 'home' && reason !== 'theme') renderHomePlace();
      if (reason === 'i18n') {
        renderLeaf();
        renderHomePlace();
      }
      syncLegacyAudioBar();
    }
  });

  await renderLeaf();
  const startPlace = getPrefs().startOnHome === false ? 'leaf' : 'home';
  if (startPlace === 'home') await renderHomePlace();
  navigateTo(startPlace, { pushHistory: false });
  if (startPlace === 'leaf') showReveal();

  if (document.fonts && document.fonts.ready) {
    try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]); } catch (_) {}
  }

  applyThemeToDomAndNative();
  signalAppReady();
  maybeShowOnboarding();
}

boot().catch((err) => {
  console.error('Boot failure:', err);
  signalAppReady();
});
