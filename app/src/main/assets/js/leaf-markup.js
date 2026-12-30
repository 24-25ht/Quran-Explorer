// v5.0 Leaf SVG Cartouche, Ayah Rosettes & Division Markers

import { getState } from './store.js';
import { getPageData } from './db.js';
import { t, formatNum } from './i18n.js';

export const BASMALAH_TEXT = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function sanitizeArabic(text) {
  return String(text || '')
    .replace(/\u066E\u0670/g, '\u0649\u0670')
    .replace(/\u0672/g, '\u0670')
    .replace(/\u06DF/g, '\u0652');
}

export function toArabicDigits(n) {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

export function buildCartoucheEl(surahMeta, onPlaySurah = null) {
  const wrap = document.createElement('div');
  wrap.className = 'surah-cartouche';

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 360 56');
  svg.setAttribute('class', 'surah-cartouche-svg');
  svg.setAttribute('aria-hidden', 'true');

  const outer = document.createElementNS(ns, 'rect');
  outer.setAttribute('x', '4');
  outer.setAttribute('y', '4');
  outer.setAttribute('width', '352');
  outer.setAttribute('height', '48');
  outer.setAttribute('rx', '24');
  outer.setAttribute('fill', 'none');
  outer.setAttribute('stroke', 'currentColor');
  outer.setAttribute('stroke-width', '1.15');

  const inner = document.createElementNS(ns, 'rect');
  inner.setAttribute('x', '8');
  inner.setAttribute('y', '8');
  inner.setAttribute('width', '344');
  inner.setAttribute('height', '40');
  inner.setAttribute('rx', '20');
  inner.setAttribute('fill', 'none');
  inner.setAttribute('stroke', 'currentColor');
  inner.setAttribute('stroke-width', '0.6');
  inner.setAttribute('stroke-opacity', '0.75');

  const addMedallion = (cx, numText, capText) => {
    const g = document.createElementNS(ns, 'g');
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', String(cx));
    c.setAttribute('cy', '28');
    c.setAttribute('r', '17');
    c.setAttribute('fill', 'none');
    c.setAttribute('stroke', 'currentColor');
    c.setAttribute('stroke-width', '0.95');
    const cIn = document.createElementNS(ns, 'circle');
    cIn.setAttribute('cx', String(cx));
    cIn.setAttribute('cy', '28');
    cIn.setAttribute('r', '14.2');
    cIn.setAttribute('fill', 'none');
    cIn.setAttribute('stroke', 'currentColor');
    cIn.setAttribute('stroke-width', '0.5');
    cIn.setAttribute('stroke-opacity', '0.65');
    const nEl = document.createElementNS(ns, 'text');
    nEl.setAttribute('x', String(cx));
    nEl.setAttribute('y', '27.5');
    nEl.setAttribute('text-anchor', 'middle');
    nEl.setAttribute('fill', 'currentColor');
    nEl.setAttribute('font-family', 'Amiri, serif');
    nEl.setAttribute('font-size', numText.length >= 3 ? '10.5' : '12.5');
    nEl.textContent = numText;
    const capEl = document.createElementNS(ns, 'text');
    capEl.setAttribute('x', String(cx));
    capEl.setAttribute('y', '37.5');
    capEl.setAttribute('text-anchor', 'middle');
    capEl.setAttribute('fill', 'currentColor');
    capEl.setAttribute('font-size', '6.2');
    capEl.setAttribute('opacity', '0.85');
    capEl.textContent = capText;
    g.append(c, cIn, nEl, capEl);
    return g;
  };

  // Right medallion: Surah Number (RTL first); Left medallion: Ayah Count
  const rightMed = addMedallion(328, toArabicDigits(surahMeta.n), t('surahNoLabel'));
  const leftMed = addMedallion(32, toArabicDigits(surahMeta.verses), t('ayahCountLabel'));

  const title = document.createElementNS(ns, 'text');
  title.setAttribute('x', '180');
  title.setAttribute('y', '30');
  title.setAttribute('text-anchor', 'middle');
  title.setAttribute('fill', 'currentColor');
  title.setAttribute('font-family', 'Amiri, serif');
  title.setAttribute('font-size', '21');
  title.textContent = `سورة ${surahMeta.arabic}`;

  const enTitle = document.createElementNS(ns, 'text');
  enTitle.setAttribute('x', '180');
  enTitle.setAttribute('y', '42.5');
  enTitle.setAttribute('text-anchor', 'middle');
  enTitle.setAttribute('fill', 'currentColor');
  enTitle.setAttribute('font-size', '7.6');
  enTitle.setAttribute('opacity', '0.82');
  enTitle.textContent = `${surahMeta.name} · ${surahMeta.english || ''}`.trim();

  svg.append(outer, inner, leftMed, rightMed, title, enTitle);

  const sub = document.createElement('div');
  sub.className = 'surah-cartouche-sub tabular';
  const revLabel = surahMeta.revelation === 'madinah' ? t('medinan') : t('meccan');
  const pRange = surahMeta.pages ? `${formatNum(surahMeta.pages[0])}-${formatNum(surahMeta.pages[1])}` : '';
  sub.textContent = `${t('surahNoLabel')} ${formatNum(surahMeta.n)} · ${revLabel} · ${formatNum(surahMeta.verses)} ${t('versesLabel')}${pRange ? ` · ${t('pageLabel')} ${pRange}` : ''}`;

  wrap.append(svg, sub);
  if (typeof onPlaySurah === 'function') {
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'surah-play-btn';
    playBtn.setAttribute('data-testid', `surah-play-${surahMeta.n}`);
    playBtn.innerHTML = `<svg class="icon"><use href="#i-play"/></svg><span>${t('playSurah')}</span>`;
    playBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onPlaySurah(surahMeta.n);
    });
    wrap.appendChild(playBtn);
  }
  return wrap;
}

export function buildSurahHeaderBanner(meta, revLabel) {
  const banner = document.createElement('div');
  banner.className = 'surah-banner-medallions';
  const mkMed = (val, lbl, testId) => {
    const m = document.createElement('div');
    m.className = 'surah-medallion';
    m.setAttribute('data-testid', testId);
    const v = document.createElement('span');
    v.className = 'surah-medallion-num tabular';
    v.textContent = formatNum(val);
    const l = document.createElement('span');
    l.className = 'surah-medallion-lbl';
    l.textContent = lbl;
    m.append(v, l);
    return m;
  };
  const center = document.createElement('div');
  center.className = 'surah-banner-center';
  const ar = document.createElement('div');
  ar.className = 'surah-banner-ar';
  ar.setAttribute('dir', 'rtl');
  ar.textContent = `سورة ${meta.arabic}`;
  const en = document.createElement('h2');
  en.className = 'ayah-surah-title';
  en.textContent = meta.name;
  const mean = document.createElement('div');
  mean.className = 'ayah-surah-meta';
  mean.textContent = `${meta.english} · ${revLabel}`;
  center.append(ar, en, mean);
  banner.append(
    mkMed(meta.n, t('surahNoLabel'), `surah-med-num-${meta.n}`),
    center,
    mkMed(meta.verses, t('ayahCountLabel'), `surah-med-ayahs-${meta.n}`)
  );
  return banner;
}

export function buildRosetteSvg(verseNum) {
  const span = document.createElement('span');
  span.className = 'ayah-rosette';
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 32 32');
  svg.setAttribute('class', 'ayah-rosette-svg');
  svg.setAttribute('aria-hidden', 'true');

  const poly = document.createElementNS(ns, 'polygon');
  poly.setAttribute('class', 'ayah-rosette-fill');
  poly.setAttribute('points', '16,2 20,6 26,6 26,12 30,16 26,20 26,26 20,26 16,30 12,26 6,26 6,20 2,16 6,12 6,6 12,6');
  poly.setAttribute('fill', 'none');
  poly.setAttribute('stroke', 'currentColor');
  poly.setAttribute('stroke-width', '1.4');

  const txt = document.createElementNS(ns, 'text');
  txt.setAttribute('x', '16');
  txt.setAttribute('y', '20.5');
  txt.setAttribute('text-anchor', 'middle');
  txt.setAttribute('fill', 'currentColor');
  txt.setAttribute('font-family', 'Amiri, serif');
  txt.setAttribute('font-size', verseNum >= 100 ? '11' : '13');
  txt.textContent = toArabicDigits(verseNum);

  svg.append(poly, txt);
  span.appendChild(svg);
  return span;
}

export function buildAyahSpan(verseKey, textOrHtml, isTajweed, entry) {
  const [sNum, vNum] = verseKey.split(':').map(Number);
  const span = document.createElement('span');
  span.className = 'ayah-unit';
  span.dataset.key = verseKey;
  span.setAttribute('data-testid', `ayah-${sNum}-${vNum}`);

  const st = getState();
  if (st.playingAyah === verseKey) span.classList.add('is-playing');
  if (st.highlightedAyah === verseKey) span.classList.add('is-highlighted');

  const safeContent = sanitizeArabic(textOrHtml);
  if (isTajweed) {
    const tmp = document.createElement('span');
    tmp.innerHTML = safeContent;
    span.appendChild(tmp);
  } else {
    span.appendChild(document.createTextNode(safeContent));
  }

  if (entry && entry.s && !String(textOrHtml || '').includes('۩')) {
    const saj = document.createElement('span');
    saj.className = 'sajdah-glyph';
    saj.setAttribute('aria-label', 'Sajdah');
    saj.textContent = '۩';
    span.appendChild(saj);
  }

  const rosette = buildRosetteSvg(vNum);
  rosette.setAttribute('data-testid', `rosette-${sNum}-${vNum}`);
  span.appendChild(document.createTextNode('\u00A0\u2060'));
  span.appendChild(rosette);
  span.appendChild(document.createTextNode(' '));
  return span;
}

export function getDivisionMarker(pageNum) {
  const cur = getPageData(pageNum);
  if (!cur) return '';
  if (pageNum === 1) return `${t('juzLabel')} ${formatNum(1)}`;
  const prev = getPageData(pageNum - 1);
  if (!prev) return '';
  const marks = [];
  if (cur.juz !== prev.juz) marks.push(`${t('juzLabel')} ${formatNum(cur.juz)}`);
  if (cur.hizb !== prev.hizb) marks.push(`${t('hizbLabel')} ${formatNum(cur.hizb)}`);
  else if (cur.rub !== prev.rub) marks.push(`${t('rubLabel')} ${formatNum(cur.rub)}`);
  return marks.join(' · ');
}

function getSafeViewportHeight() {
  const candidates = [
    window.innerHeight,
    window.visualViewport && window.visualViewport.height,
    document.documentElement && document.documentElement.clientHeight,
    window.screen && window.screen.availHeight ? Math.round(window.screen.availHeight * 0.88) : 0
  ].map((v) => Number(v) || 0).filter((v) => v >= 320);
  return Math.round(candidates[0] || 720);
}

export function fitLeafToViewport(viewport, userSize, fitNoScroll = true) {
  const base = Math.max(15, Math.min(34, Number(userSize) || 26));
  const stage = document.getElementById('place-leaf');
  if (!stage || !viewport) return;
  const frame = viewport.querySelector('.mushaf-double-frame');
  const inner = viewport.querySelector('.mushaf-inner-frame');
  const headEl = viewport.querySelector('.margin-division-mark');
  const bodyEl = viewport.querySelector('.leaf-body-zone');
  const flowEl = viewport.querySelector('.leaf-inner-flow');
  const footEl = viewport.querySelector('.leaf-page-footer');
  const textEls = flowEl ? [...flowEl.querySelectorAll('.leaf-text')] : [];
  const basEls = flowEl ? [...flowEl.querySelectorAll('.basmalah-line')] : [];
  const clearInlineText = () => {
    textEls.forEach((el) => { el.style.fontSize = ''; el.style.lineHeight = ''; });
    basEls.forEach((el) => { el.style.fontSize = ''; el.style.lineHeight = ''; });
  };
  viewport.classList.remove('is-scrollable', 'is-fit-locked');
  viewport.style.height = '';
  viewport.style.minHeight = '';
  viewport.style.maxHeight = '';
  viewport.style.overflow = 'visible';
  viewport.style.paddingTop = '';
  viewport.style.paddingBottom = '';
  stage.style.removeProperty('--leaf-lh');
  clearInlineText();
  if (frame) { frame.style.height = ''; frame.style.minHeight = ''; }
  if (inner) { inner.style.height = ''; inner.style.paddingTop = ''; inner.style.paddingBottom = ''; }
  if (bodyEl) { bodyEl.style.height = ''; bodyEl.style.paddingTop = ''; bodyEl.style.overflow = ''; }
  if (!fitNoScroll) {
    stage.style.setProperty('--arabic-size', `${base}px`);
    viewport.classList.add('is-scrollable');
    return;
  }
  if (!frame || !inner || !bodyEl || !flowEl) return;
  const rs = getComputedStyle(document.documentElement);
  const safeTop = Math.max(0, parseFloat(rs.getPropertyValue('--safe-top')) || 0);
  const safeBottom = Math.max(0, parseFloat(rs.getPropertyValue('--safe-bottom')) || 0);
  const vh = getSafeViewportHeight();
  const topPad = Math.round(safeTop + 44);
  const botPad = Math.round(safeBottom + 14);
  viewport.classList.add('is-fit-locked');
  viewport.style.height = 'auto';
  viewport.style.minHeight = `${vh}px`;
  viewport.style.maxHeight = 'none';
  viewport.style.overflow = 'visible';
  viewport.style.paddingTop = `${topPad}px`;
  viewport.style.paddingBottom = `${botPad}px`;
  const frameH = Math.max(300, vh - topPad - botPad);
  const innerH = Math.max(290, frameH - 9);
  const padY = frameH < 560 ? 7 : 10;
  frame.style.height = `${frameH}px`;
  frame.style.minHeight = `${frameH}px`;
  inner.style.height = `${innerH}px`;
  inner.style.paddingTop = `${padY}px`;
  inner.style.paddingBottom = `${padY}px`;
  const headH = headEl ? Math.max(22, headEl.offsetHeight) + 6 : 0;
  const footH = footEl ? Math.max(22, footEl.offsetHeight) + 10 : 0;
  const availBodyH = Math.max(160, innerH - (padY * 2) - 2 - headH - footH);
  bodyEl.style.height = `${availBodyH}px`;
  bodyEl.style.overflow = 'hidden';
  if (flowEl.getBoundingClientRect().width < 40) return;
  const isIndo = textEls.some((el) => el.dataset.script === 'indopak');
  const baseLh = isIndo ? 2.0 : 1.72;
  const maxC = Math.min(30, Math.max(18, base));
  const minC = isIndo ? 12 : 11.5;
  const measureAt = (px, lh) => {
    stage.style.setProperty('--arabic-size', `${px}px`);
    stage.style.setProperty('--leaf-lh', String(lh));
    textEls.forEach((el) => { el.style.fontSize = `${px}px`; el.style.lineHeight = String(lh); });
    basEls.forEach((el) => { el.style.fontSize = `${Math.round(px * 0.9)}px`; el.style.lineHeight = '1.45'; });
    void flowEl.offsetHeight;
    return Math.max(flowEl.scrollHeight, Math.ceil(flowEl.getBoundingClientRect().height));
  };
  let bestPx = minC;
  let bestLh = baseLh;
  let lo = Math.round(minC * 2);
  let hi = Math.round(maxC * 2);
  let found = false;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const px = mid / 2;
    if (measureAt(px, baseLh) <= availBodyH) { bestPx = px; found = true; lo = mid + 1; }
    else hi = mid - 1;
  }
  if (!found) {
    const tightSteps = isIndo ? [1.9, 1.8, 1.72, 1.64] : [1.62, 1.54, 1.46, 1.38, 1.32, 1.26];
    for (const lh of tightSteps) {
      bestLh = lh;
      if (measureAt(minC, lh) <= availBodyH) { bestPx = minC; found = true; break; }
    }
  }
  if (!found) {
    for (let px = minC - 0.5; px >= 9.5; px -= 0.5) {
      if (measureAt(px, bestLh) <= availBodyH) { bestPx = px; break; }
    }
  } else {
    const roomSteps = isIndo ? [2.1, 2.2] : [1.80, 1.88, 1.96];
    for (const lh of roomSteps) {
      if (measureAt(bestPx, lh) <= availBodyH - 4) bestLh = lh;
      else break;
    }
  }
  const finalH = measureAt(bestPx, bestLh);
  const leftover = Math.max(0, availBodyH - finalH);
  if (leftover > 8) bodyEl.style.paddingTop = `${Math.round(leftover * 0.44)}px`;
}

export function applyFontSizeCssVar(size) {
  const clamped = Math.max(15, Math.min(34, Number(size) || 26));
  const stage = document.getElementById('place-leaf');
  if (stage) stage.style.setProperty('--arabic-size', `${clamped}px`);
  document.documentElement.style.setProperty('--arabic-size', `${clamped}px`);
}

export function applyTajweedCssState(enabled) {
  const stage = document.getElementById('place-leaf');
  if (stage) stage.classList.toggle('tj-on', !!enabled);
}
