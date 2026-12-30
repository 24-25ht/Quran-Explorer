// v5.5 Full-Text Search (Synced with Top App Bar Center Search Input + S:V + #Page)

import { getPrefs, getState, setState } from './store.js';
import { dataCache, getSurahMeta } from './db.js';
import { fetchOrGetTranslation } from './online-data.js';
import { registerHeadSearchTrigger, syncHeadSearchBar } from './router.js';
import { t, formatNum } from './i18n.js';
import { openPage, openSurah } from './leaf.js';

let normalizedIndex = null;

export function normalizeArabic(str) {
  return String(str || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildSearchIndex() {
  if (normalizedIndex) return normalizedIndex;
  normalizedIndex = Object.entries(dataCache.uthmani).map(([key, entry]) => ({
    key,
    page: entry.p,
    ar: entry.t,
    arNorm: normalizeArabic(entry.t),
    en: dataCache.en[key] || '',
    bn: dataCache.bn[key] || ''
  }));
  return normalizedIndex;
}

export function renderSearchPlace() {
  const root = document.getElementById('searchRoot');
  if (!root) return;
  root.innerHTML = '';

  const resultsWrap = document.createElement('div');
  resultsWrap.id = 'searchResultsWrap';
  root.appendChild(resultsWrap);

  const run = (q) => renderSearchResults(resultsWrap, q);
  registerHeadSearchTrigger((val) => run(val));

  const draft = getState().searchDraft || '';
  syncHeadSearchBar(draft);
  run(draft);
}

function renderSearchResults(container, rawQuery) {
  container.innerHTML = '';
  const q = String(rawQuery || '').trim();

  if (!q) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const h = document.createElement('h2');
    h.className = 'empty-state-title';
    h.textContent = t('searchEmptyTitle');
    const p = document.createElement('p');
    p.className = 'empty-state-body';
    p.textContent = t('searchEmptyBody');
    const ex = document.createElement('div');
    ex.className = 'search-examples';
    for (const sample of ['mercy', '2:255', 'Al-Baqarah', '#604']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip-btn';
      b.textContent = sample;
      b.addEventListener('click', () => {
        setState({ searchDraft: sample }, 'search-draft');
        syncHeadSearchBar(sample);
        renderSearchResults(container, sample);
      });
      ex.appendChild(b);
    }
    empty.append(h, p, ex);
    container.appendChild(empty);
    return;
  }

  // Direct #page jump
  const pageMatch = /^#?page\s*(\d{1,3})$|^#(\d{1,3})$/i.exec(q);
  if (pageMatch) {
    const pNum = Number(pageMatch[1] || pageMatch[2]);
    if (pNum >= 1 && pNum <= 604) {
      container.appendChild(mkHitRow(`${t('pageLabel')} ${formatNum(pNum)}`, `${t('pageLabel')} ${formatNum(pNum)}`, '', '', () => openPage(pNum)));
      return;
    }
  }

  const openHit = (sNum, vNum, pNum) => {
    if (getPrefs().readingMode === 'surah') openSurah(sNum, vNum);
    else openPage(pNum, `${sNum}:${vNum}`);
  };

  // Exact surah:ayah lookup
  const svMatch = /^(\d{1,3}):(\d{1,3})$/.exec(q);
  if (svMatch) {
    const sNum = Number(svMatch[1]);
    const vNum = Number(svMatch[2]);
    const key = `${sNum}:${vNum}`;
    const entry = dataCache.uthmani[key];
    if (entry) {
      const sm = getSurahMeta(sNum);
      const transId = getPrefs().translation;
      const tr = transId === 'bn.bengali' ? dataCache.bn[key] : dataCache.en[key];
      const hit = mkHitRow(`${sm ? sm.name : ''} · ${key}`, `${t('pageLabel')} ${formatNum(entry.p)}`, entry.t, tr, () => openHit(sNum, vNum, entry.p), q);
      container.appendChild(hit);
      if (transId !== 'en.saheeh' && transId !== 'bn.bengali') {
        fetchOrGetTranslation(key, transId).then((liveTr) => {
          const trEl = hit.querySelector('.search-hit-trans');
          if (liveTr && trEl) trEl.textContent = liveTr;
        });
      }
      return;
    }
  }

  const hits = [];
  const lower = q.toLowerCase();
  const isArabicQuery = /[\u0600-\u06FF]/.test(q);
  const arQueryNorm = isArabicQuery ? normalizeArabic(q) : '';

  for (const s of dataCache.surahs) {
    if (
      s.name.toLowerCase().includes(lower) ||
      s.english.toLowerCase().includes(lower) ||
      normalizeArabic(s.arabic).includes(arQueryNorm || q)
    ) {
      hits.push({
        title: `${formatNum(s.n)}. ${s.name} · ${s.arabic}`,
        meta: `${t('pageLabel')} ${formatNum(s.pages[0])}`,
        ar: s.english,
        tr: `${formatNum(s.verses)} ${t('versesLabel')}`,
        onTap: () => openHit(s.n, 1, s.pages[0])
      });
    }
  }

  const idx = buildSearchIndex();
  const transLang = getPrefs().translation;
  for (const item of idx) {
    if (hits.length >= 80) break;
    const trText = transLang === 'bn.bengali' ? item.bn : item.en;
    const matched = isArabicQuery
      ? (arQueryNorm.length > 0 && item.arNorm.includes(arQueryNorm))
      : (item.en.toLowerCase().includes(lower) || item.bn.toLowerCase().includes(lower));
    if (matched) {
      const [sNum, vNum] = item.key.split(':').map(Number);
      const sm = getSurahMeta(sNum);
      hits.push({
        title: `${sm ? sm.name : ''} · ${item.key}`,
        meta: `${t('pageLabel')} ${formatNum(item.page)}`,
        ar: item.ar,
        tr: trText || item.en,
        query: q,
        onTap: () => openHit(sNum, vNum, item.page)
      });
    }
  }

  if (!hits.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state-body';
    empty.style.paddingTop = '24px';
    empty.textContent = t('searchNoResults');
    container.appendChild(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'ruled-list';
  for (const h of hits) {
    list.appendChild(mkHitRow(h.title, h.meta, h.ar, h.tr, h.onTap, h.query || ''));
  }
  container.appendChild(list);
}

function mkHitRow(title, meta, ar, tr, onTap, query = '') {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'search-hit';
  const top = document.createElement('div');
  top.className = 'search-hit-meta';
  top.innerHTML = `<span></span><span class="tabular"></span>`;
  top.children[0].textContent = title;
  top.children[1].textContent = meta;
  btn.appendChild(top);
  if (ar) {
    const arEl = document.createElement('div');
    arEl.className = 'search-hit-ar';
    arEl.textContent = ar;
    btn.appendChild(arEl);
  }
  if (tr) {
    const trEl = document.createElement('div');
    trEl.className = 'search-hit-trans';
    highlightSnippet(trEl, tr, query);
    btn.appendChild(trEl);
  }
  btn.addEventListener('click', onTap);
  return btn;
}

function highlightSnippet(el, text, query) {
  if (!query || /[\u0600-\u06FF]/.test(query)) {
    el.textContent = text;
    return;
  }
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx < 0) {
    el.textContent = text;
    return;
  }
  el.appendChild(document.createTextNode(text.slice(0, idx)));
  const mark = document.createElement('mark');
  mark.textContent = text.slice(idx, idx + query.length);
  el.appendChild(mark);
  el.appendChild(document.createTextNode(text.slice(idx + query.length)));
}
