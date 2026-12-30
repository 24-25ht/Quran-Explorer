// v5.5 Full-Height 5-Step First-Launch Setup Wizard with Draft Preservation & Catalog Redirect Flow

import { getPrefs, getState, setState, subscribe, updatePrefs } from './store.js';
import { t, formatNum } from './i18n.js';
import { applyThemeToDomAndNative, closeDialog, openModalShell, showToast } from './bridge.js';
import { navigateTo } from './router.js';
import { getReciterMeta, getTafsirMeta, getTranslationMeta } from './catalog.js';
import { openCatalog, setSetupReturnHandler } from './catalog-view.js';
import { startSelectedDownloadQueue } from './downloads.js';
import { applyFontSizeCssVar, applyTajweedCssState } from './leaf-markup.js';
import { WIZARD_TOTAL_STEPS, buildWizardStepBody } from './onboarding-steps.js';

const SETUP_WIZARD_VERSION = 2;
let activeGpsUnsub = null;

setSetupReturnHandler((opts) => showOfflineInstallGuideDialog(opts));

export function maybeShowOnboarding() {
  const prefs = getPrefs();
  const oldBackdrop = document.getElementById('onboardingBackdrop');
  if (oldBackdrop) oldBackdrop.hidden = true;

  if (!prefs.onboardingDone) {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (/Dhaka|Kolkata/i.test(tz) && prefs.translation === 'en.saheeh') {
      updatePrefs({ translation: 'bn.bengali', tafsirSlug: 'bn-tafsir-abu-bakr-zakaria' }, 'onboarding-region');
    }
  }
  if (!prefs.offlinePromptSeen || Number(prefs.setupWizardVersion || 0) < SETUP_WIZARD_VERSION) {
    showOfflineInstallGuideDialog({ isFirstLaunch: true, resumeDraft: false });
  }
}

export function showOfflineInstallGuideDialog({ isFirstLaunch = false, resumeDraft = false } = {}) {
  const cur = getPrefs();
  const existing = resumeDraft && getState().setupDraft ? getState().setupDraft : null;

  const draft = existing ? { ...existing } : {
    step: 0,
    uiLang: cur.uiLang || 'en',
    themePolarity: cur.themePolarity || 'auto',
    themeSurface: cur.themeSurface || 'sepia',
    themeAccent: cur.themeAccent || 'terracotta',
    arabicScript: cur.arabicScript || 'uthmani',
    arabicSize: cur.arabicSize || 28,
    arabicLeading: cur.arabicLeading || 1.85,
    tajweed: !!cur.tajweed,
    showTransInSurah: cur.showTransInSurah !== false,
    startOnHome: cur.startOnHome !== false,
    readingMode: cur.readingMode === 'leaf' ? 'leaf' : 'surah',
    fitPageNoScroll: cur.fitPageNoScroll !== false,
    flipSwipe: !!cur.flipSwipe,
    translation: cur.translation || 'en.saheeh',
    tafsirSlug: cur.tafsirSlug || 'en-tafisr-ibn-kathir',
    reciterId: cur.reciterId || 'ar.alafasy',
    playbackRate: cur.playbackRate || 1.0,
    repeatMode: cur.repeatMode || 'off',
    prayerArea: cur.prayerArea || null,
    asrSchool: (cur.prayerArea && cur.prayerArea.asrSchool) || 'standard',
    plannerDays: cur.plannerDays || 30,
    dlIndopak: cur.arabicScript === 'indopak',
    dlTrans: true,
    dlWbw: false,
    dlTafsir: false,
    dlAudio: false
  };

  let currentStep = Math.max(0, Math.min(WIZARD_TOTAL_STEPS - 1, Number(draft.step) || 0));

  const saveDraft = () => {
    draft.step = currentStep;
    setState({ setupDraft: { ...draft } }, 'setup');
  };

  const applyAllPrefs = () => {
    updatePrefs({
      uiLang: draft.uiLang,
      themePolarity: draft.themePolarity,
      themeSurface: draft.themeSurface,
      themeAccent: draft.themeAccent,
      arabicScript: draft.arabicScript,
      arabicSize: draft.arabicSize,
      arabicLeading: draft.arabicLeading,
      tajweed: draft.tajweed,
      showTransInSurah: draft.showTransInSurah,
      startOnHome: draft.startOnHome,
      readingMode: draft.readingMode,
      fitPageNoScroll: draft.fitPageNoScroll !== false,
      flipSwipe: draft.flipSwipe,
      translation: draft.translation,
      tafsirSlug: draft.tafsirSlug,
      reciterId: draft.reciterId,
      playbackRate: draft.playbackRate,
      repeatMode: draft.repeatMode,
      prayerArea: draft.prayerArea,
      plannerDays: draft.plannerDays,
      offlinePromptSeen: true,
      onboardingDone: true,
      setupWizardVersion: SETUP_WIZARD_VERSION
    }, 'quick-mode');
    applyThemeToDomAndNative({
      polarity: draft.themePolarity,
      surface: draft.themeSurface,
      accent: draft.themeAccent
    });
    applyFontSizeCssVar(draft.arabicSize);
    applyTajweedCssState(draft.tajweed);
    document.documentElement.style.setProperty('--arabic-leading', String(draft.arabicLeading));
    setState({ setupDraft: null, catalogReturnToSetup: false }, 'setup');
  };

  const buildDownloadQueue = () => {
    const trMeta = getTranslationMeta(draft.translation);
    const tfMeta = getTafsirMeta(draft.tafsirSlug);
    const recMeta = getReciterMeta(draft.reciterId);
    const queue = [];
    if (draft.arabicScript === 'indopak' && draft.dlIndopak !== false) {
      queue.push({ id: 'script:indopak', kind: 'script', key: 'indopak', title: 'IndoPak Nastaleeq Script', total: 114 });
    }
    if (!trMeta.bundled && draft.dlTrans !== false) {
      queue.push({ id: `trans:${trMeta.id}`, kind: 'translation', key: trMeta.id, title: `${trMeta.lang} — ${trMeta.name}`, total: 114 });
    }
    if (draft.dlWbw) {
      queue.push({ id: 'wbw:all', kind: 'wbw', key: 'all', title: 'Word-by-Word Gloss (All 114 Surahs)', total: 114 });
    }
    if (draft.dlTafsir) {
      queue.push({ id: `tafsir:${tfMeta.slug}`, kind: 'tafsir', key: tfMeta.slug, title: tfMeta.name, total: 114 });
    }
    if (draft.dlAudio) {
      queue.push({ id: `reciter:${recMeta.id}`, kind: 'reciter', key: recMeta.id, title: `${recMeta.name} Audio`, total: 114 });
    }
    return queue;
  };

  const cleanupGpsSub = () => {
    if (activeGpsUnsub) {
      activeGpsUnsub();
      activeGpsUnsub = null;
    }
  };
  cleanupGpsSub();

  const redirectToPicker = (mode) => {
    cleanupGpsSub();
    saveDraft();
    closeDialog();
    openCatalog(mode, { returnToSetup: true });
  };

  const renderStep = () => {
    saveDraft();
    const body = buildWizardStepBody(currentStep, draft, {
      rerender: renderStep,
      redirectToPicker,
      goToStep: (idx) => {
        currentStep = Math.max(0, Math.min(WIZARD_TOTAL_STEPS - 1, idx));
        renderStep();
      }
    });

    const foot = document.createElement('div');
    if (currentStep < WIZARD_TOTAL_STEPS - 1) {
      foot.className = 'wizard-foot-row';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'btn-line';
      backBtn.setAttribute('data-testid', 'wizard-back-btn');
      backBtn.textContent = currentStep === 0 ? t('skip') : 'Back';
      backBtn.addEventListener('click', () => {
        if (currentStep === 0) {
          cleanupGpsSub();
          applyAllPrefs();
          closeDialog();
          if (isFirstLaunch) showToast(t('offlineHowToSteps'));
        } else {
          currentStep -= 1;
          renderStep();
        }
      });
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn-accent';
      nextBtn.setAttribute('data-testid', 'wizard-next-btn');
      nextBtn.textContent = t('next');
      nextBtn.addEventListener('click', () => {
        currentStep += 1;
        renderStep();
      });
      foot.append(backBtn, nextBtn);
    } else {
      foot.className = 'dialog-actions-stack';
      const queue = buildDownloadQueue();
      const finishBtn = document.createElement('button');
      finishBtn.type = 'button';
      finishBtn.className = 'btn-accent';
      finishBtn.setAttribute('data-testid', 'prompt-install-all-btn');
      finishBtn.textContent = queue.length ? `${t('downloadSelected')} (${formatNum(queue.length)})` : 'Save & Start Reading';
      finishBtn.addEventListener('click', () => {
        cleanupGpsSub();
        const toRun = buildDownloadQueue();
        applyAllPrefs();
        closeDialog();
        if (toRun.length) {
          navigateTo('library');
          startSelectedDownloadQueue(toRun);
        } else {
          showToast(t('bundledReady'));
          if (draft.startOnHome === false) navigateTo('leaf');
        }
      });
      const row = document.createElement('div');
      row.className = 'wizard-foot-row';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'btn-line';
      backBtn.setAttribute('data-testid', 'wizard-back-btn');
      backBtn.textContent = 'Back';
      backBtn.addEventListener('click', () => {
        currentStep -= 1;
        renderStep();
      });
      const onlineBtn = document.createElement('button');
      onlineBtn.type = 'button';
      onlineBtn.className = 'btn-line';
      onlineBtn.setAttribute('data-testid', 'prompt-use-online-btn');
      onlineBtn.textContent = isFirstLaunch ? t('useOnlineNow') : t('close');
      onlineBtn.addEventListener('click', () => {
        cleanupGpsSub();
        applyAllPrefs();
        closeDialog();
        if (isFirstLaunch) showToast(t('offlineHowToSteps'));
        if (draft.startOnHome === false) navigateTo('leaf');
      });
      row.append(backBtn, onlineBtn);
      foot.append(finishBtn, row);
    }

    openModalShell({
      title: t('setupPopupTitle'),
      stepMeta: `Step ${formatNum(currentStep + 1)} of ${formatNum(WIZARD_TOTAL_STEPS)}`,
      progress: { current: currentStep, total: WIZARD_TOTAL_STEPS },
      bodyEl: body,
      footerEl: foot,
      wide: true,
      full: true,
      dismissOnBackdrop: false,
      onClose: () => {
        cleanupGpsSub();
        updatePrefs({ offlinePromptSeen: true, onboardingDone: true, setupWizardVersion: SETUP_WIZARD_VERSION }, 'onboarding-done');
        setState({ setupDraft: null, catalogReturnToSetup: false }, 'setup');
      }
    });
  };

  activeGpsUnsub = subscribe((_st, reason) => {
    if (reason === 'prayer-gps') {
      const gpsArea = getPrefs().prayerArea;
      if (gpsArea) {
        draft.prayerArea = { ...gpsArea };
        draft.asrSchool = gpsArea.asrSchool || draft.asrSchool;
        if (currentStep === 3) renderStep();
      }
    }
  });

  renderStep();
}
