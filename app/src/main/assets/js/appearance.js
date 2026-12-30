// v5.5 Custom Appearance Studio: Polarity (Auto/Light/Dark) x 6 Surfaces x 6 Accents x Typography

import { getPrefs, updatePrefs } from './store.js';
import { t, formatNum } from './i18n.js';
import { applyThemeToDomAndNative, resolvePolarity } from './bridge.js';
import { applyFontSizeCssVar, applyTajweedCssState } from './leaf-markup.js';

export const SURFACES = [
  { id: 'sepia', label: 'Sepia' },
  { id: 'dry-leaf', label: 'Dry Leaf' },
  { id: 'ivory', label: 'Ivory' },
  { id: 'sandstone', label: 'Sandstone' },
  { id: 'sage', label: 'Sage' },
  { id: 'slate', label: 'Slate' }
];

export const ACCENTS = [
  { id: 'terracotta', label: 'Terracotta' },
  { id: 'emerald', label: 'Emerald' },
  { id: 'sapphire', label: 'Sapphire' },
  { id: 'gold', label: 'Gold' },
  { id: 'plum', label: 'Plum' },
  { id: 'teal', label: 'Teal' }
];

export function renderAppearanceStudio(container, { showPreview = true, onChange = null } = {}) {
  if (!container) return;
  const prefs = getPrefs();
  const polarity = prefs.themePolarity || 'auto';
  const surface = prefs.themeSurface || 'sepia';
  const accent = prefs.themeAccent || 'terracotta';
  const effectivePolarity = resolvePolarity(polarity);

  container.innerHTML = '';

  const rerender = (reason) => {
    renderAppearanceStudio(container, { showPreview, onChange });
    if (onChange) onChange(reason);
  };

  if (showPreview) {
    const prev = document.createElement('div');
    prev.className = 'appearance-preview';
    prev.setAttribute('data-testid', 'appearance-preview');
    const pTop = document.createElement('div');
    pTop.className = 'appearance-preview-meta';
    pTop.textContent = `${effectivePolarity === 'dark' ? 'Dark' : 'Light'} · ${SURFACES.find((s) => s.id === surface)?.label || surface} · ${ACCENTS.find((a) => a.id === accent)?.label || accent}`;
    const pAr = document.createElement('div');
    pAr.className = 'appearance-preview-ar';
    pAr.setAttribute('dir', 'rtl');
    pAr.textContent = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
    const pTr = document.createElement('div');
    pTr.className = 'appearance-preview-tr';
    pTr.textContent = 'In the name of Allah, the Entirely Merciful, the Especially Merciful.';
    const pBar = document.createElement('div');
    pBar.className = 'appearance-preview-bar';
    const pBadge = document.createElement('span');
    pBadge.className = 'appearance-preview-pill';
    pBadge.textContent = prefs.arabicScript === 'indopak' ? 'IndoPak' : 'Uthmani';
    pBar.appendChild(pBadge);
    prev.append(pTop, pAr, pTr, pBar);
    container.appendChild(prev);
  }

  // 1. Polarity (Auto / Light / Dark)
  container.appendChild(mkLabel(t('appearanceMode')));
  const polStrip = document.createElement('div');
  polStrip.className = 'segmented-3';
  for (const [id, label] of [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `seg-btn${polarity === id ? ' is-active' : ''}`;
    b.setAttribute('data-testid', `polarity-${id}`);
    b.textContent = label;
    b.addEventListener('click', () => {
      updatePrefs({ themePolarity: id }, 'theme');
      applyThemeToDomAndNative({ polarity: id });
      rerender('polarity');
    });
    polStrip.appendChild(b);
  }
  container.appendChild(polStrip);

  // 2. Surface Palette (Works in BOTH Light AND Dark mode!)
  container.appendChild(mkLabel(t('appearanceSurface')));
  const surfGrid = document.createElement('div');
  surfGrid.className = 'surface-swatch-grid';
  for (const s of SURFACES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `surface-swatch swatch-surface-${s.id}${surface === s.id ? ' is-active' : ''}`;
    b.setAttribute('data-p', effectivePolarity);
    b.setAttribute('data-testid', `surface-${s.id}`);
    const dot = document.createElement('span');
    dot.className = 'surface-swatch-ar';
    dot.textContent = 'ق';
    const lbl = document.createElement('span');
    lbl.className = 'surface-swatch-lbl';
    lbl.textContent = s.label;
    b.append(dot, lbl);
    b.addEventListener('click', () => {
      updatePrefs({ themeSurface: s.id }, 'theme');
      applyThemeToDomAndNative({ surface: s.id });
      rerender('surface');
    });
    surfGrid.appendChild(b);
  }
  container.appendChild(surfGrid);

  // 3. Accent Color
  container.appendChild(mkLabel(t('appearanceAccent')));
  const accStrip = document.createElement('div');
  accStrip.className = 'accent-swatch-grid';
  for (const a of ACCENTS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `accent-swatch-btn${accent === a.id ? ' is-active' : ''}`;
    b.setAttribute('aria-label', a.label);
    b.setAttribute('data-testid', `accent-${a.id}`);
    const dot = document.createElement('span');
    dot.className = `accent-dot swatch-accent-${a.id}`;
    const lbl = document.createElement('span');
    lbl.className = 'accent-lbl';
    lbl.textContent = a.label;
    b.append(dot, lbl);
    b.addEventListener('click', () => {
      updatePrefs({ themeAccent: a.id }, 'theme');
      applyThemeToDomAndNative({ accent: a.id });
      rerender('accent');
    });
    accStrip.appendChild(b);
  }
  container.appendChild(accStrip);

  // 4. Typography Sliders & Tajweed
  container.appendChild(mkLabel(`${t('settingsArabicSize')} & ${t('settingsScript')}`));
  const typoRow = document.createElement('div');
  typoRow.className = 'qs-inline-row';

  const stepper = document.createElement('div');
  stepper.className = 'qs-stepper';
  const minus = mkChip('A-', false, () => {
    const next = Math.max(15, (getPrefs().arabicSize || 26) - 2);
    updatePrefs({ arabicSize: next }, 'quick-size');
    applyFontSizeCssVar(next);
    rerender('size');
  });
  const val = document.createElement('span');
  val.className = 'ruled-row-meta tabular';
  val.textContent = `${formatNum(prefs.arabicSize || 26)}px`;
  const plus = mkChip('A+', false, () => {
    const next = Math.min(34, (getPrefs().arabicSize || 26) + 2);
    updatePrefs({ arabicSize: next }, 'quick-size');
    applyFontSizeCssVar(next);
    rerender('size');
  });
  stepper.append(minus, val, plus);

  const tj = mkChip(`${t('tajweedShort')}: ${prefs.tajweed ? t('on') : t('off')}`, !!prefs.tajweed, () => {
    const next = !getPrefs().tajweed;
    updatePrefs({ tajweed: next }, 'quick-tajweed');
    applyTajweedCssState(next);
    rerender('tajweed');
  });
  typoRow.append(stepper, tj);
  container.appendChild(typoRow);

  const leadRow = document.createElement('div');
  leadRow.className = 'slider-row';
  const leadLbl = document.createElement('span');
  leadLbl.className = 'ruled-row-meta tabular';
  leadLbl.textContent = `Spacing ${(Number(prefs.arabicLeading) || 1.85).toFixed(2)}`;
  const leadRange = document.createElement('input');
  leadRange.type = 'range';
  leadRange.min = '1.5';
  leadRange.max = '2.4';
  leadRange.step = '0.05';
  leadRange.value = String(prefs.arabicLeading || 1.85);
  leadRange.className = 'reveal-page-slider';
  leadRange.addEventListener('input', () => {
    const next = Number(leadRange.value) || 1.85;
    document.documentElement.style.setProperty('--arabic-leading', String(next));
    leadLbl.textContent = `Spacing ${next.toFixed(2)}`;
  });
  leadRange.addEventListener('change', () => {
    updatePrefs({ arabicLeading: Number(leadRange.value) || 1.85 }, 'size');
  });
  leadRow.append(leadLbl, leadRange);
  container.appendChild(leadRow);
}

function mkLabel(text) {
  const el = document.createElement('div');
  el.className = 'qs-group-label';
  el.textContent = text;
  return el;
}

function mkChip(label, active, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `chip-btn${active ? ' is-active' : ''}`;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}
