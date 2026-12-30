// v5.5 Settings Place: Full Custom Appearance Studio + Catalog Shortcuts + Reading & Backup Controls

import { getPrefs, updatePrefs } from './store.js';
import { exportUserDataJson } from './db.js';
import { getReciterMeta, getTafsirMeta, getTranslationMeta } from './catalog.js';
import { t, setUiLanguage } from './i18n.js';
import { showToast } from './bridge.js';
import { renderAppearanceStudio } from './appearance.js';
import { openCatalog } from './catalog-view.js';
import { navigateTo } from './router.js';
import { showOfflineInstallGuideDialog } from './onboarding.js';

let legendOpen = false;

export function renderSettingsPlace() {
  const root = document.getElementById('settingsRoot');
  if (!root) return;
  const prefs = getPrefs();
  root.innerHTML = '';

  // 1. Custom Appearance Studio (Live Preview + Polarity x 6 Surfaces x 6 Accents x Size/Spacing/Tajweed)
  root.appendChild(mkHead(t('revealAppearance')));
  const studioWrap = document.createElement('div');
  renderAppearanceStudio(studioWrap, { showPreview: true });
  root.appendChild(studioWrap);

  // Tajweed legend accordion
  const legRow = document.createElement('button');
  legRow.type = 'button';
  legRow.className = 'ruled-row';
  legRow.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-title">${t('settingsTajweedLegend')}</div></span><span class="ruled-row-meta">${legendOpen ? '-' : '+'}</span>`;
  legRow.addEventListener('click', () => {
    legendOpen = !legendOpen;
    renderSettingsPlace();
  });
  root.appendChild(legRow);

  if (legendOpen) {
    const rules = [
      ['Ghunnah (Nasalization)', 'إِنَّ', 'tj-rule-ghunnah'],
      ['Ikhfa (Concealment)', 'مِن قَبْلُ', 'tj-rule-ikhfa'],
      ['Idgham (Assimilation)', 'مَن يَقُولُ', 'tj-rule-idgham'],
      ['Qalqalah (Echoing)', 'قُلْ هُوَ ٱللَّهُ أَحَدٌ', 'tj-rule-qalqalah'],
      ['Madd (Elongation)', 'ٱلضَّآلِّينَ', 'tj-rule-madd'],
      ['Lam Shamsiyah / Silent', 'ٱلرَّحْمَـٰنِ', 'tj-rule-lam']
    ];
    for (const [label, ar, cls] of rules) {
      const r = document.createElement('div');
      r.className = 'tajweed-legend-row';
      r.innerHTML = `<span class="ruled-row-sub">${label}</span><span class="tajweed-sample-ar ${cls}">${ar}</span>`;
      root.appendChild(r);
    }
  }

  // 2. Reading & Global Catalog Picks (Translation, Tafsir, Reciter)
  root.appendChild(mkHead(t('preferredChoices')));
  const trMeta = getTranslationMeta(prefs.translation);
  const tfMeta = getTafsirMeta(prefs.tafsirSlug);
  const recMeta = getReciterMeta(prefs.reciterId);

  const pickStack = document.createElement('div');
  pickStack.className = 'lib-gateway-stack';
  pickStack.append(
    mkPickerShortcut(t('settingsTranslation'), `${trMeta.lang} — ${trMeta.name}`, () => openCatalog('translations')),
    mkPickerShortcut(t('catTafsir'), `${tfMeta.lang} — ${tfMeta.name}`, () => openCatalog('tafsirs')),
    mkPickerShortcut(t('settingsReciter'), `${recMeta.name} (${recMeta.style || recMeta.category})`, () => openCatalog('reciters'))
  );
  root.appendChild(pickStack);

  // 3. Reading Behavior
  root.appendChild(mkHead(t('navLeaf')));
  const readList = document.createElement('div');
  readList.className = 'ruled-list';
  readList.appendChild(mkSelectRow(t('settingsScript'), prefs.arabicScript, [
    ['uthmani', 'Uthmani Hafs'],
    ['indopak', 'IndoPak Nastaleeq']
  ], (val) => updatePrefs({ arabicScript: val }, 'script')));

  readList.appendChild(mkToggleRow(t('settingsShowTransSurah'), prefs.showTransInSurah, (on) => {
    updatePrefs({ showTransInSurah: on }, 'trans-surah');
    renderSettingsPlace();
  }));
  readList.appendChild(mkToggleRow(t('settingsFlipSwipe'), prefs.flipSwipe, (on) => {
    updatePrefs({ flipSwipe: on }, 'flip-swipe');
    renderSettingsPlace();
  }));
  readList.appendChild(mkToggleRow(t('fitPageLabel'), prefs.fitPageNoScroll !== false, (on) => {
    updatePrefs({ fitPageNoScroll: on }, 'fit-page');
    renderSettingsPlace();
  }));
  readList.appendChild(mkToggleRow(t('startOnHome'), prefs.startOnHome !== false, (on) => {
    updatePrefs({ startOnHome: on }, 'start-home');
    renderSettingsPlace();
  }));
  readList.appendChild(mkSelectRow(t('settingsMode'), prefs.readingMode, [
    ['surah', t('ayahByAyah')],
    ['leaf', t('mushafPage')]
  ], (val) => updatePrefs({ readingMode: val }, 'mode')));
  readList.appendChild(mkSelectRow(t('settingsLanguage'), prefs.uiLang, [
    ['en', 'English'],
    ['bn', 'বাংলা'],
    ['ur', 'اردو']
  ], async (val) => {
    await setUiLanguage(val);
    renderSettingsPlace();
  }));
  root.appendChild(readList);

  // 4. Library, Setup Guide, Backup, About
  root.appendChild(mkHead(t('navAbout')));
  const navList = document.createElement('div');
  navList.className = 'ruled-list';
  navList.appendChild(mkNavRow(t('navLibrary'), () => navigateTo('library')));
  navList.appendChild(mkNavRow(t('setupWizardBtn'), () => showOfflineInstallGuideDialog({ isFirstLaunch: false })));
  navList.appendChild(mkNavRow(t('exportData'), async () => {
    const json = await exportUserDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `quran-explorer-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast('Backup exported');
  }));
  navList.appendChild(mkNavRow(t('navAbout'), () => navigateTo('about')));
  root.appendChild(navList);
}

function mkPickerShortcut(label, value, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'setup-picker-row';
  b.innerHTML = `<span class="setup-picker-main"><div class="setup-picker-lbl"></div><div class="setup-picker-val"></div></span><span class="setup-picker-cta">${t('browseCatalog')} &rsaquo;</span>`;
  b.querySelector('.setup-picker-lbl').textContent = label;
  b.querySelector('.setup-picker-val').textContent = value;
  b.addEventListener('click', onClick);
  return b;
}

function mkHead(text) {
  const h = document.createElement('div');
  h.className = 'section-head';
  h.textContent = text;
  return h;
}

function mkSelectRow(label, value, options, onChange) {
  const row = document.createElement('div');
  row.className = 'ruled-row';
  const left = document.createElement('span');
  left.className = 'ruled-row-main';
  left.innerHTML = `<div class="ruled-row-title"></div>`;
  left.querySelector('.ruled-row-title').textContent = label;
  const sel = document.createElement('select');
  sel.className = 'select-line';
  sel.setAttribute('aria-label', label);
  for (const [v, txt] of options) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = txt;
    if (v === value) o.selected = true;
    sel.appendChild(o);
  }
  sel.addEventListener('change', (e) => onChange(e.target.value));
  row.append(left, sel);
  return row;
}

function mkToggleRow(label, checked, onChange) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'ruled-row';
  row.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-title"></div></span><span class="ruled-row-meta">${checked ? t('on') : t('off')}</span>`;
  row.querySelector('.ruled-row-title').textContent = label;
  row.addEventListener('click', () => onChange(!checked));
  return row;
}

function mkNavRow(label, onClick) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'ruled-row';
  row.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-title"></div></span>`;
  row.querySelector('.ruled-row-title').textContent = label;
  row.addEventListener('click', onClick);
  return row;
}
