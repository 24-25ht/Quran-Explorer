// v5.5 Full Setup Wizard Step Renderers (Steps 1-5 covering every app preference)

import { t, formatNum, setUiLanguage } from './i18n.js';
import { applyThemeToDomAndNative, refreshOpenModalLayout, requestCoarseLocation, resolvePolarity } from './bridge.js';
import { ACCENTS, SURFACES } from './appearance.js';
import { applyFontSizeCssVar, applyTajweedCssState } from './leaf-markup.js';
import { getReciterMeta, getTafsirMeta, getTranslationMeta } from './catalog.js';
import { COUNTRIES, METHODS } from './ledger-calc.js';
import {
  mkCheckRow, mkChip, mkChipRow, mkLabel, mkMetaSpan,
  mkRedirectRow, mkSeg, mkStepHead
} from './onboarding-ui.js';

export const WIZARD_TOTAL_STEPS = 5;

export function buildWizardStepBody(step, draft, ctx) {
  const wrap = document.createElement('div');
  wrap.className = 'dialog-scroll-body';

  if (step === 0) renderLookStep(wrap, draft, ctx);
  else if (step === 1) renderReadingStep(wrap, draft, ctx);
  else if (step === 2) renderScholarshipStep(wrap, draft, ctx);
  else if (step === 3) renderPrayerGoalStep(wrap, draft, ctx);
  else renderSummaryStep(wrap, draft, ctx);

  return wrap;
}

function renderLookStep(wrap, draft, { rerender }) {
  wrap.appendChild(mkStepHead('Language & Appearance', 'Choose your app language, light/dark mode, paper surface, and accent color.'));

  // Live preview card
  const effPol = resolvePolarity(draft.themePolarity);
  const surfObj = SURFACES.find((s) => s.id === draft.themeSurface) || SURFACES[0];
  const accObj = ACCENTS.find((a) => a.id === draft.themeAccent) || ACCENTS[0];
  const prev = document.createElement('div');
  prev.className = 'appearance-preview';
  prev.innerHTML = `
    <div class="appearance-preview-meta">${effPol === 'dark' ? 'Dark' : 'Light'} · ${surfObj.label} · ${accObj.label}</div>
    <div class="appearance-preview-ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>
    <div class="appearance-preview-tr">In the name of Allah, the Entirely Merciful, the Especially Merciful.</div>
    <div class="appearance-preview-bar"><span class="appearance-preview-pill">${draft.arabicScript === 'indopak' ? 'IndoPak' : 'Uthmani'}</span></div>`;
  wrap.appendChild(prev);

  // Interface language
  wrap.appendChild(mkLabel(t('settingsLanguage')));
  const langSeg = document.createElement('div');
  langSeg.className = 'segmented-3';
  for (const [code, label] of [['en', 'English'], ['bn', 'বাংলা'], ['ur', 'اردو']]) {
    const b = mkSeg(label, draft.uiLang === code, `wizard-lang-${code}`, async () => {
      draft.uiLang = code;
      await setUiLanguage(code);
      rerender();
    });
    langSeg.appendChild(b);
  }
  wrap.appendChild(langSeg);

  // Polarity
  wrap.appendChild(mkLabel(t('appearanceMode')));
  const polSeg = document.createElement('div');
  polSeg.className = 'segmented-3';
  for (const [id, label] of [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']]) {
    polSeg.appendChild(mkSeg(label, draft.themePolarity === id, `wizard-pol-${id}`, () => {
      draft.themePolarity = id;
      applyThemeToDomAndNative({ polarity: id, surface: draft.themeSurface, accent: draft.themeAccent });
      rerender();
    }));
  }
  wrap.appendChild(polSeg);

  // Surface Palette (works in BOTH Light and Dark)
  wrap.appendChild(mkLabel(t('appearanceSurface')));
  const surfGrid = document.createElement('div');
  surfGrid.className = 'surface-swatch-grid';
  for (const s of SURFACES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `surface-swatch swatch-surface-${s.id}${draft.themeSurface === s.id ? ' is-active' : ''}`;
    b.setAttribute('data-p', effPol);
    b.setAttribute('data-testid', `wizard-surface-${s.id}`);
    b.innerHTML = `<span class="surface-swatch-ar">ق</span><span class="surface-swatch-lbl">${s.label}</span>`;
    b.addEventListener('click', () => {
      draft.themeSurface = s.id;
      applyThemeToDomAndNative({ polarity: draft.themePolarity, surface: s.id, accent: draft.themeAccent });
      rerender();
    });
    surfGrid.appendChild(b);
  }
  wrap.appendChild(surfGrid);

  // Accent Color
  wrap.appendChild(mkLabel(t('appearanceAccent')));
  const accGrid = document.createElement('div');
  accGrid.className = 'accent-swatch-grid';
  for (const a of ACCENTS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `accent-swatch-btn${draft.themeAccent === a.id ? ' is-active' : ''}`;
    b.setAttribute('data-testid', `wizard-accent-${a.id}`);
    b.innerHTML = `<span class="accent-dot swatch-accent-${a.id}"></span><span class="accent-lbl">${a.label}</span>`;
    b.addEventListener('click', () => {
      draft.themeAccent = a.id;
      applyThemeToDomAndNative({ polarity: draft.themePolarity, surface: draft.themeSurface, accent: a.id });
      rerender();
    });
    accGrid.appendChild(b);
  }
  wrap.appendChild(accGrid);
}

function renderReadingStep(wrap, draft, { rerender }) {
  wrap.appendChild(mkStepHead('Script & Reading Experience', 'Customize how the Quran text renders, how pages swipe, and where the app opens.'));

  const isLeaf = draft.readingMode === 'leaf';
  const isIndo = draft.arabicScript === 'indopak';
  const sim = document.createElement('div');
  sim.className = `appearance-preview wizard-reading-sim${isLeaf ? ' is-leaf-sim' : ' is-ayah-sim'}`;
  sim.setAttribute('data-testid', 'wizard-step2-sim');
  const simMeta = document.createElement('div');
  simMeta.className = 'appearance-preview-meta';
  simMeta.textContent = `${isLeaf ? t('mushafPage') : t('ayahByAyah')} · ${isIndo ? 'IndoPak' : 'Uthmani'} · ${draft.flipSwipe ? 'LTR' : 'RTL'} · ${isLeaf ? (draft.fitPageNoScroll !== false ? 'Fit' : 'Scroll') : (draft.showTransInSurah ? 'With Trans.' : 'Arabic Only')}`;
  const simFrame = document.createElement('div');
  simFrame.className = isLeaf ? 'wizard-sim-leaf-box' : 'wizard-sim-ayah-box';
  if (isLeaf) {
    simFrame.innerHTML = `<div class="wizard-sim-leaf-head"><span>Juz 1</span><span>Al-Fatihah</span></div>`;
  }
  const simAr = document.createElement('div');
  simAr.className = `appearance-preview-ar${draft.tajweed ? ' tj-on' : ''}`;
  simAr.setAttribute('dir', 'rtl');
  if (isIndo) simAr.style.fontFamily = "'IndoPakNastaleeq','Amiri',serif";
  const scaledPx = Math.max(15, Math.min(26, Math.round((draft.arabicSize || 28) * 0.78)));
  simAr.style.fontSize = `${scaledPx}px`;
  simAr.style.lineHeight = String(draft.arabicLeading || 1.85);
  if (draft.tajweed && !isIndo) {
    simAr.innerHTML = `ٱلْحَمْدُ لِلَّهِ رَ<tajweed class="idgham_ghunnah">بِّ</tajweed> ٱلْعَـٰلَ<tajweed class="madda_permissible">مِي</tajweed>نَ`;
  } else {
    simAr.textContent = 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ';
  }
  simFrame.appendChild(simAr);
  if (!isLeaf && draft.showTransInSurah) {
    const simTr = document.createElement('div');
    simTr.className = 'appearance-preview-tr';
    simTr.textContent = 'All praise is due to Allah, Lord of the worlds.';
    simFrame.appendChild(simTr);
  }
  const simBar = document.createElement('div');
  simBar.className = 'appearance-preview-bar';
  const simPill = document.createElement('span');
  simPill.className = 'appearance-preview-pill';
  simPill.textContent = `Opens: ${draft.startOnHome !== false ? t('navHome') : t('navLeaf')}`;
  simBar.appendChild(simPill);
  sim.append(simMeta, simFrame, simBar);
  wrap.appendChild(sim);

  wrap.appendChild(mkLabel(t('settingsScript')));
  wrap.appendChild(mkChipRow([[`Uthmani (${t('bundled')})`, !isIndo, 'wizard-script-uthmani', () => { draft.arabicScript = 'uthmani'; rerender(); }], [`IndoPak Nastaleeq (${t('download')})`, isIndo, 'wizard-script-indopak', () => { draft.arabicScript = 'indopak'; draft.dlIndopak = true; rerender(); }]]));
  wrap.appendChild(mkLabel(t('settingsMode')));
  wrap.appendChild(mkChipRow([[t('ayahByAyah'), !isLeaf, 'wizard-mode-surah', () => { draft.readingMode = 'surah'; rerender(); }], [t('mushafPage'), isLeaf, 'wizard-mode-leaf', () => { draft.readingMode = 'leaf'; rerender(); }]]));
  wrap.appendChild(mkLabel(t('swipeDirection')));
  wrap.appendChild(mkChipRow([[t('arabicRtl'), !draft.flipSwipe, 'wizard-swipe-rtl', () => { draft.flipSwipe = false; rerender(); }], [t('flippedLtr'), !!draft.flipSwipe, 'wizard-swipe-ltr', () => { draft.flipSwipe = true; rerender(); }]]));
  wrap.appendChild(mkLabel(t('fitPageLabel')));
  wrap.appendChild(mkChipRow([[t('fitNoScroll'), draft.fitPageNoScroll !== false, 'wizard-fit-on', () => { draft.fitPageNoScroll = true; rerender(); }], [t('comfortableScroll'), draft.fitPageNoScroll === false, 'wizard-fit-off', () => { draft.fitPageNoScroll = false; rerender(); }]]));
  wrap.appendChild(mkLabel(`${t('settingsArabicSize')} & ${t('tajweedShort')}`));
  const typoRow = document.createElement('div');
  typoRow.className = 'qs-inline-row';
  const stepper = document.createElement('div');
  stepper.className = 'qs-stepper';
  stepper.append(
    mkChip('A-', false, 'wizard-size-minus', () => { draft.arabicSize = Math.max(15, (draft.arabicSize || 28) - 2); applyFontSizeCssVar(draft.arabicSize); rerender(); }),
    mkMetaSpan(`${formatNum(draft.arabicSize || 28)}px`),
    mkChip('A+', false, 'wizard-size-plus', () => { draft.arabicSize = Math.min(34, (draft.arabicSize || 28) + 2); applyFontSizeCssVar(draft.arabicSize); rerender(); })
  );
  const tjChip = mkChip(`${t('tajweedShort')}: ${draft.tajweed ? t('on') : t('off')}`, !!draft.tajweed, 'wizard-tajweed', () => { draft.tajweed = !draft.tajweed; applyTajweedCssState(draft.tajweed); rerender(); });
  typoRow.append(stepper, tjChip);
  wrap.appendChild(typoRow);

  const leadRow = document.createElement('div');
  leadRow.className = 'slider-row';
  const leadLbl = mkMetaSpan(`Spacing ${(Number(draft.arabicLeading) || 1.85).toFixed(2)}`);
  const leadRange = document.createElement('input');
  leadRange.type = 'range';
  leadRange.min = '1.5'; leadRange.max = '2.4'; leadRange.step = '0.05';
  leadRange.value = String(draft.arabicLeading || 1.85);
  leadRange.className = 'reveal-page-slider';
  leadRange.addEventListener('input', () => {
    const val = Number(leadRange.value) || 1.85;
    draft.arabicLeading = val;
    document.documentElement.style.setProperty('--arabic-leading', String(val));
    leadLbl.textContent = `Spacing ${val.toFixed(2)}`;
    simAr.style.lineHeight = String(val);
  });
  leadRow.append(leadLbl, leadRange);
  wrap.appendChild(leadRow);

  wrap.appendChild(mkLabel(t('showTranslation')));
  wrap.appendChild(mkChipRow([[`${t('showTranslation')}: ${t('on')}`, !!draft.showTransInSurah, 'wizard-trans-on', () => { draft.showTransInSurah = true; rerender(); }], [`${t('showTranslation')}: ${t('off')}`, !draft.showTransInSurah, 'wizard-trans-off', () => { draft.showTransInSurah = false; rerender(); }]]));
  wrap.appendChild(mkLabel(t('startOnHome')));
  wrap.appendChild(mkChipRow([[t('navHome'), draft.startOnHome !== false, 'wizard-start-home', () => { draft.startOnHome = true; rerender(); }], [t('navLeaf'), draft.startOnHome === false, 'wizard-start-leaf', () => { draft.startOnHome = false; rerender(); }]]));
}

function renderScholarshipStep(wrap, draft, { rerender, redirectToPicker }) {
  wrap.appendChild(mkStepHead('Translation, Tafsir & Audio', 'Pick from the full searchable global catalog. You will return right back to this step.'));

  const trMeta = getTranslationMeta(draft.translation);
  const tfMeta = getTafsirMeta(draft.tafsirSlug);
  const recMeta = getReciterMeta(draft.reciterId);

  wrap.appendChild(mkLabel(t('preferredChoices')));
  wrap.appendChild(mkRedirectRow(
    t('settingsTranslation'),
    `${trMeta.lang} — ${trMeta.name}`,
    'setup-pick-translation',
    () => redirectToPicker('translations')
  ));
  wrap.appendChild(mkRedirectRow(
    t('catTafsir'),
    `${tfMeta.lang} — ${tfMeta.name}`,
    'setup-pick-tafsir',
    () => redirectToPicker('tafsirs')
  ));
  wrap.appendChild(mkRedirectRow(
    t('settingsReciter'),
    `${recMeta.name} (${recMeta.style || recMeta.category})`,
    'setup-pick-reciter',
    () => redirectToPicker('reciters')
  ));

  wrap.appendChild(mkLabel(t('settingsSpeed')));
  wrap.appendChild(mkChipRow([0.75, 1.0, 1.25, 1.5].map((rate) => [
    `${rate}x`, Number(draft.playbackRate || 1.0) === rate, `wizard-rate-${String(rate).replace('.', '_')}`,
    () => { draft.playbackRate = rate; rerender(); }
  ])));

  wrap.appendChild(mkLabel(t('settingsRepeat')));
  wrap.appendChild(mkChipRow([
    ['Off', 'off'], ['1x', '1'], ['3x', '3'], ['5x', '5'], ['Loop Ayah', 'ayah']
  ].map(([lbl, val]) => [
    lbl, String(draft.repeatMode || 'off') === val, `wizard-repeat-${val}`,
    () => { draft.repeatMode = val; rerender(); }
  ])));
}

function renderPrayerGoalStep(wrap, draft, { rerender }) {
  wrap.appendChild(mkStepHead('Prayer Times & Khatmah Goal', 'Optionally set your city for local prayer times and pick a daily Quran reading pace.'));

  const area = draft.prayerArea;
  const status = document.createElement('p');
  status.className = 'empty-state-body';
  status.textContent = area
    ? `Selected: ${area.cityName}${area.country ? `, ${area.country}` : ''} (${area.asrSchool === 'hanafi' ? 'Hanafi Asr' : 'Standard Asr'})`
    : 'No area selected yet. You can set it now or skip and set it later in Prayer.';
  wrap.appendChild(status);

  const gpsBtn = document.createElement('button');
  gpsBtn.type = 'button';
  gpsBtn.className = 'btn-line';
  gpsBtn.style.width = '100%';
  gpsBtn.setAttribute('data-testid', 'wizard-use-gps');
  gpsBtn.textContent = t('useMyArea');
  gpsBtn.addEventListener('click', () => {
    requestCoarseLocation();
  });
  wrap.appendChild(gpsBtn);

  const selStack = document.createElement('div');
  selStack.className = 'wizard-select-stack';
  const countrySel = document.createElement('select');
  countrySel.className = 'select-line';
  countrySel.setAttribute('aria-label', t('chooseCountry'));
  const noneOpt = document.createElement('option');
  noneOpt.value = '';
  noneOpt.textContent = 'Set prayer area later (Optional)';
  countrySel.appendChild(noneOpt);
  for (const c of COUNTRIES) {
    const o = document.createElement('option');
    o.value = c.code;
    o.textContent = c.name;
    countrySel.appendChild(o);
  }
  const citySel = document.createElement('select');
  citySel.className = 'select-line';
  citySel.setAttribute('aria-label', t('chooseCity'));

  const syncCities = (keepCity = null) => {
    const c = COUNTRIES.find((x) => x.code === countrySel.value);
    citySel.innerHTML = '';
    citySel.hidden = !c;
    if (!c) return;
    for (const ct of c.cities) {
      const o = document.createElement('option');
      o.value = ct.name;
      o.textContent = ct.name;
      citySel.appendChild(o);
    }
    if (keepCity && c.cities.some((x) => x.name === keepCity)) citySel.value = keepCity;
  };
  const applyManualArea = () => {
    const c = COUNTRIES.find((x) => x.code === countrySel.value);
    if (!c) { draft.prayerArea = null; return; }
    const ct = c.cities.find((x) => x.name === citySel.value) || c.cities[0];
    const m = METHODS[c.method] || METHODS.mwl;
    draft.prayerArea = {
      countryCode: c.code, country: c.name, cityName: ct.name,
      lat: ct.lat, lon: ct.lon, tz: ct.tz,
      methodId: c.method, asrSchool: draft.asrSchool || m.asr, isGps: false
    };
    draft.asrSchool = draft.prayerArea.asrSchool;
  };
  if (area && area.countryCode && COUNTRIES.some((c) => c.code === area.countryCode)) {
    countrySel.value = area.countryCode;
  }
  syncCities(area ? area.cityName : null);
  countrySel.addEventListener('change', () => { syncCities(); applyManualArea(); rerender(); });
  citySel.addEventListener('change', () => { applyManualArea(); rerender(); });
  selStack.append(countrySel, citySel);
  wrap.appendChild(selStack);

  wrap.appendChild(mkLabel(t('asrSchoolLabel')));
  wrap.appendChild(mkChipRow([
    [t('asrStandard'), (draft.asrSchool || 'standard') === 'standard', 'wizard-asr-std', () => {
      draft.asrSchool = 'standard';
      if (draft.prayerArea) draft.prayerArea = { ...draft.prayerArea, asrSchool: 'standard' };
      rerender();
    }],
    [t('asrHanafi'), draft.asrSchool === 'hanafi', 'wizard-asr-hanafi', () => {
      draft.asrSchool = 'hanafi';
      if (draft.prayerArea) draft.prayerArea = { ...draft.prayerArea, asrSchool: 'hanafi' };
      rerender();
    }]
  ]));

  wrap.appendChild(mkLabel(t('plannerTargetDays')));
  const days = Number(draft.plannerDays) || 30;
  wrap.appendChild(mkChipRow([7, 15, 30, 60, 90].map((d) => [
    `${formatNum(d)}d`, days === d, `wizard-goal-${d}`, () => { draft.plannerDays = d; rerender(); }
  ])));
  const ppd = Math.ceil(604 / days);
  const ppp = Math.max(1, Math.ceil(ppd / 5));
  wrap.appendChild(mkMetaSpan(`${t('plannerPagesPerDay')}: ~${formatNum(ppd)} · ${t('plannerPagesPerPrayer')}: ~${formatNum(ppp)}`));
}

function renderSummaryStep(wrap, draft, { goToStep }) {
  const trMeta = getTranslationMeta(draft.translation);
  const tfMeta = getTafsirMeta(draft.tafsirSlug);
  const recMeta = getReciterMeta(draft.reciterId);
  const surfObj = SURFACES.find((s) => s.id === draft.themeSurface) || SURFACES[0];
  const accObj = ACCENTS.find((a) => a.id === draft.themeAccent) || ACCENTS[0];

  wrap.appendChild(mkStepHead('Review & Offline Downloads', 'Tap any row to jump back and change it. Uthmani, English, and Bangla are already bundled offline.'));

  const sum = document.createElement('div');
  sum.className = 'wizard-summary-list';
  const rows = [
    ['Look', `${draft.themePolarity} · ${surfObj.label} · ${accObj.label}`, 0],
    [t('settingsLanguage'), draft.uiLang.toUpperCase(), 0],
    [t('settingsScript'), draft.arabicScript === 'indopak' ? 'IndoPak Nastaleeq' : 'Uthmani', 1],
    [t('settingsMode'), `${draft.readingMode === 'leaf' ? t('mushafPage') : t('ayahByAyah')} · ${draft.flipSwipe ? 'LTR' : 'RTL'} · ${draft.fitPageNoScroll !== false ? t('fitPageShort') : 'Scroll'}`, 1],
    [t('settingsTranslation'), `${trMeta.lang} — ${trMeta.name}`, 2],
    [t('catTafsir'), `${tfMeta.lang} — ${tfMeta.name}`, 2],
    [t('settingsReciter'), recMeta.name, 2],
    [t('setArea'), draft.prayerArea ? draft.prayerArea.cityName : 'Set later', 3],
    [t('plannerTargetDays'), `${formatNum(draft.plannerDays || 30)} days`, 3]
  ];
  for (const [lbl, val, targetStep] of rows) {
    const r = document.createElement('button');
    r.type = 'button';
    r.className = 'wizard-summary-row';
    r.innerHTML = `<span class="wizard-summary-lbl"></span><span class="wizard-summary-val"></span>`;
    r.querySelector('.wizard-summary-lbl').textContent = lbl;
    r.querySelector('.wizard-summary-val').textContent = val;
    r.addEventListener('click', () => goToStep(targetStep));
    sum.appendChild(r);
  }
  wrap.appendChild(sum);

  wrap.appendChild(mkLabel('Optional Offline Packs (Online works immediately)'));
  const checks = document.createElement('div');
  checks.className = 'picker-check-list';
  if (draft.arabicScript === 'indopak') {
    checks.appendChild(mkCheckRow('IndoPak Nastaleeq Script', '114 Surahs reader font data', draft.dlIndopak !== false, (v) => { draft.dlIndopak = v; }));
  }
  if (!trMeta.bundled) {
    checks.appendChild(mkCheckRow(`${trMeta.lang} — ${trMeta.name}`, 'Selected translation · 114 Surahs', draft.dlTrans !== false, (v) => { draft.dlTrans = v; }));
  }
  checks.appendChild(mkCheckRow(t('wbwShort'), 'English & transliteration · 114 Surahs', !!draft.dlWbw, (v) => { draft.dlWbw = v; }));
  checks.appendChild(mkCheckRow(tfMeta.name, `Selected Tafsir (${tfMeta.lang}) · 114 Surahs`, !!draft.dlTafsir, (v) => { draft.dlTafsir = v; }));
  checks.appendChild(mkCheckRow(recMeta.name, `Selected Reciter audio · 114 Surahs`, !!draft.dlAudio, (v) => { draft.dlAudio = v; }));
  wrap.appendChild(checks);

  const howBox = document.createElement('div');
  howBox.className = 'offline-howto-box';
  howBox.innerHTML = `<div class="qs-group-label" style="margin-top:0">${t('offlineHowToTitle')}</div><p class="ruled-row-sub">${t('offlineHowToSteps')}</p>`;
  wrap.appendChild(howBox);

  refreshOpenModalLayout();
}
