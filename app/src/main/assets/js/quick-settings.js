// v5.5 Quick Settings Panel on Viewport-Safe Grid Modal + Embedded Appearance Studio Controls

import { getPrefs, updatePrefs } from './store.js';
import { t } from './i18n.js';
import { applyThemeToDomAndNative, closeDialog, openModalShell, refreshOpenModalLayout, showToast } from './bridge.js';
import { renderAppearanceStudio } from './appearance.js';
import { getReciterMeta, getTafsirMeta, getTranslationMeta } from './catalog.js';
import { openCatalog } from './catalog-view.js';
import { navigateTo } from './router.js';
import { toggleSurahAutoScroll } from './leaf-gestures.js';
import { openAudioControlsDialog } from './audio-controls.js';

export function renderQuickSettingsContent(container, { onAfterChange = null, onClose = null, showFullLink = true } = {}) {
  if (!container) return;
  const prefs = getPrefs();
  container.innerHTML = '';

  const rerender = (reason) => {
    renderQuickSettingsContent(container, { onAfterChange, onClose, showFullLink });
    refreshOpenModalLayout();
    if (onAfterChange) onAfterChange(reason);
  };

  // Reading View Mode: Ayah by Ayah vs Mushaf Book
  container.appendChild(mkGroupLabel(t('settingsMode')));
  const modeStrip = document.createElement('div');
  modeStrip.className = 'chip-strip';
  for (const [id, label] of [['surah', t('ayahByAyah')], ['leaf', t('mushafPage')]]) {
    const b = mkChipBtn(label, prefs.readingMode === id, () => {
      updatePrefs({ readingMode: id }, 'quick-mode');
      rerender('mode');
    });
    b.setAttribute('data-testid', `qs-mode-${id}`);
    modeStrip.appendChild(b);
  }
  container.appendChild(modeStrip);

  // Embedded Custom Appearance Studio (Polarity x Surface x Accent x Size x Tajweed x Spacing)
  const studioWrap = document.createElement('div');
  renderAppearanceStudio(studioWrap, {
    showPreview: false,
    onChange: (reason) => {
      refreshOpenModalLayout();
      if (onAfterChange) onAfterChange(reason);
    }
  });
  container.appendChild(studioWrap);

  // Script & Translation Visibility
  container.appendChild(mkGroupLabel(`${t('settingsScript')} & ${t('showTranslation')}`));
  const scriptStrip = document.createElement('div');
  scriptStrip.className = 'chip-strip';
  for (const [id, label] of [['uthmani', 'Uthmani'], ['indopak', 'IndoPak']]) {
    scriptStrip.appendChild(mkChipBtn(label, prefs.arabicScript === id, () => {
      updatePrefs({ arabicScript: id }, 'script');
      rerender('script');
    }));
  }
  scriptStrip.appendChild(mkChipBtn(
    `${t('showTranslation')}: ${prefs.showTransInSurah ? t('on') : t('off')}`,
    !!prefs.showTransInSurah,
    () => {
      updatePrefs({ showTransInSurah: !getPrefs().showTransInSurah }, 'trans-surah');
      rerender('trans-surah');
    }
  ));
  container.appendChild(scriptStrip);

  // Language, Tafsir & Reciter Quick Switchers (everywhere!)
  container.appendChild(mkGroupLabel(t('preferredChoices')));

  // Translation quick chips + full catalog
  const trQuick = document.createElement('div');
  trQuick.className = 'chip-strip';
  for (const [id, label] of [['en.saheeh', 'EN'], ['bn.bengali', 'BN'], ['ur.jalandhry', 'UR']]) {
    trQuick.appendChild(mkChipBtn(label, prefs.translation === id, () => {
      updatePrefs({ translation: id, showTransInSurah: true }, 'quick-trans');
      rerender('quick-trans');
    }));
  }
  const trMeta = getTranslationMeta(prefs.translation);
  container.appendChild(mkPickerRow(t('settingsTranslation'), `${trMeta.lang} — ${trMeta.name}`, 'qs-pick-translation', () => {
    if (onClose) onClose();
    openCatalog('translations', { returnToSetup: false });
  }));
  container.appendChild(trQuick);

  // Tafsir quick chips + full catalog
  const tfQuick = document.createElement('div');
  tfQuick.className = 'chip-strip';
  for (const [slug, label] of [['en-tafisr-ibn-kathir', 'EN Ibn Kathir'], ['bn-tafseer-ibn-e-kaseer', 'BN Ibn Kathir'], ['ur-tafseer-ibn-e-kaseer', 'UR Ibn Kathir'], ['ar-tafsir-ibn-kathir', 'AR']]) {
    tfQuick.appendChild(mkChipBtn(label, prefs.tafsirSlug === slug, () => {
      updatePrefs({ tafsirSlug: slug }, 'tafsir');
      rerender('tafsir');
    }));
  }
  const tfMeta = getTafsirMeta(prefs.tafsirSlug);
  container.appendChild(mkPickerRow(t('catTafsir'), `${tfMeta.lang} — ${tfMeta.name}`, 'qs-pick-tafsir', () => {
    if (onClose) onClose();
    openCatalog('tafsirs', { returnToSetup: false });
  }));
  container.appendChild(tfQuick);

  // Reciter quick chips + full catalog
  const recQuick = document.createElement('div');
  recQuick.className = 'chip-strip';
  for (const [id, label] of [['ar.alafasy', 'Alafasy'], ['ar.husary', 'Husary'], ['ar.abdulbasitmurattal', 'Abdul Basit'], ['ar.sudais', 'Sudais']]) {
    recQuick.appendChild(mkChipBtn(label, prefs.reciterId === id, () => {
      updatePrefs({ reciterId: id }, 'reciter');
      rerender('reciter');
    }));
  }
  const recMeta = getReciterMeta(prefs.reciterId);
  container.appendChild(mkPickerRow(t('settingsReciter'), `${recMeta.name}${recMeta.style ? ` (${recMeta.style})` : ''}`, 'qs-pick-reciter', () => {
    if (onClose) onClose();
    openCatalog('reciters', { returnToSetup: false });
  }));
  container.appendChild(recQuick);

  // Swipe Direction, Fit & Launch Screen
  container.appendChild(mkGroupLabel(t('navLeaf')));
  const navRow = document.createElement('div');
  navRow.className = 'chip-strip';
  navRow.appendChild(mkChipBtn(
    prefs.flipSwipe ? t('swipeLtrShort') : t('swipeRtlShort'),
    !!prefs.flipSwipe,
    () => { updatePrefs({ flipSwipe: !getPrefs().flipSwipe }, 'flip-swipe'); rerender('flip'); }
  ));
  navRow.appendChild(mkChipBtn(
    prefs.fitPageNoScroll !== false ? t('fitPageShort') : 'Scroll',
    prefs.fitPageNoScroll !== false,
    () => { updatePrefs({ fitPageNoScroll: !(getPrefs().fitPageNoScroll !== false) }, 'fit-page'); rerender('fit-page'); }
  ));
  navRow.appendChild(mkChipBtn(
    `Start: ${prefs.startOnHome !== false ? t('navHome') : t('navLeaf')}`,
    prefs.startOnHome !== false,
    () => { updatePrefs({ startOnHome: getPrefs().startOnHome === false }, 'start-home'); rerender('start'); }
  ));
  const autoScrollBtn = mkChipBtn(t('autoScroll'), false, () => {
    if (getPrefs().readingMode !== 'surah') {
      updatePrefs({ readingMode: 'surah' }, 'quick-mode');
    }
    if (onClose) onClose();
    setTimeout(() => { toggleSurahAutoScroll(); }, 60);
  });
  autoScrollBtn.setAttribute('data-testid', 'qs-autoscroll-btn');
  navRow.appendChild(autoScrollBtn);
  const audioCtrlBtn = mkChipBtn(t('audioControls'), !!prefs.multiReciterEnabled, () => {
    if (onClose) onClose();
    openAudioControlsDialog(getPrefs().currentSurah);
  });
  audioCtrlBtn.setAttribute('data-testid', 'qs-audio-controls-btn');
  navRow.appendChild(audioCtrlBtn);
  container.appendChild(navRow);

  if (showFullLink) {
    const foot = document.createElement('div');
    foot.className = 'qs-footer-row';
    const fullBtn = document.createElement('button');
    fullBtn.type = 'button';
    fullBtn.className = 'btn-text';
    fullBtn.textContent = t('moreSettings');
    fullBtn.addEventListener('click', () => {
      if (onClose) onClose();
      navigateTo('settings');
    });
    foot.appendChild(fullBtn);
    container.appendChild(foot);
  }
}

function mkPickerRow(label, value, testId, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'setup-picker-row';
  b.setAttribute('data-testid', testId);
  b.innerHTML = `<span class="setup-picker-main"><div class="setup-picker-lbl"></div><div class="setup-picker-val"></div></span><span class="setup-picker-cta">${t('browseCatalog')} &rsaquo;</span>`;
  b.querySelector('.setup-picker-lbl').textContent = label;
  b.querySelector('.setup-picker-val').textContent = value;
  b.addEventListener('click', onClick);
  return b;
}

export function openQuickSettingsDialog() {
  const body = document.createElement('div');
  body.className = 'dialog-scroll-body';
  renderQuickSettingsContent(body, {
    showFullLink: true,
    onClose: () => closeDialog()
  });
  openModalShell({
    title: t('quickSettings'),
    bodyEl: body,
    wide: true
  });
}

export function cycleQuickTheme() {
  const cur = getPrefs().themePolarity || 'auto';
  const next = cur === 'dark' ? 'light' : 'dark';
  updatePrefs({ themePolarity: next }, 'theme');
  applyThemeToDomAndNative({ polarity: next });
  showToast(next === 'dark' ? 'Dark' : 'Light');
}

function mkGroupLabel(text) {
  const el = document.createElement('div');
  el.className = 'qs-group-label';
  el.textContent = text;
  return el;
}

function mkChipBtn(label, active, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `chip-btn${active ? ' is-active' : ''}`;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}
