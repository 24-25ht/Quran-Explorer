// v5.5 Verse Study Overview Builder (Refined Verse Card, Translation Card, Actions, Switchers & Prev/Next Nav)

import { getPrefs, getState } from './store.js';
import { dataCache, dbDelete, dbGet, dbPut, getSurahMeta } from './db.js';
import { getReciterMeta, getTafsirMeta, getTranslationMeta } from './catalog.js';
import { t, formatNum } from './i18n.js';
import { showToast } from './bridge.js';
import { playAyah, togglePlayPause } from './listen.js';
import { openCatalog } from './catalog-view.js';
import { buildRosetteSvg, sanitizeArabic } from './leaf-markup.js';
import { fetchOrGetTranslation } from './online-data.js';

function getNeighborKey(s, v, delta) {
  const curMeta = getSurahMeta(s);
  if (!curMeta) return null;
  if (delta < 0) {
    if (v > 1) return `${s}:${v - 1}`;
    if (s > 1) {
      const prevMeta = getSurahMeta(s - 1);
      return prevMeta ? `${s - 1}:${prevMeta.verses}` : null;
    }
    return null;
  }
  if (v < curMeta.verses) return `${s}:${v + 1}`;
  if (s < 114) return `${s + 1}:1`;
  return null;
}

function mkIconAction(iconId, label, active, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `margin-action-btn${active ? ' is-active' : ''}`;
  b.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#${iconId}"/></svg><span></span>`;
  b.querySelector('span').textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

export function buildMarginOverview(ayahKey, s, v, p, { seq, getSeq, onClose, onNavigateAyah }) {
  const prefs = getPrefs();
  const meta = getSurahMeta(s);
  const entry = dataCache.uthmani[ayahKey];
  const safeAr = sanitizeArabic(entry ? entry.t : '');
  const trMeta = getTranslationMeta(prefs.translation);
  const tfMeta = getTafsirMeta(prefs.tafsirSlug);
  const recMeta = getReciterMeta(prefs.reciterId);

  const wrap = document.createElement('div');
  wrap.className = 'margin-overview-wrap';

  // 1. Framed Arabic Verse Card
  const arCard = document.createElement('div');
  arCard.className = 'margin-ayah-card';
  const arText = document.createElement('div');
  arText.className = 'margin-arabic';
  if (prefs.arabicScript === 'indopak') arText.dataset.script = 'indopak';
  arText.setAttribute('dir', 'rtl');
  arText.textContent = safeAr;
  arText.appendChild(buildRosetteSvg(v));
  arCard.appendChild(arText);
  wrap.appendChild(arCard);

  // 2. Translation Card with Edition Label & Change Button
  const trCard = document.createElement('div');
  trCard.className = 'margin-trans-card';
  const trHead = document.createElement('div');
  trHead.className = 'margin-trans-head';
  const trLbl = document.createElement('span');
  trLbl.className = 'margin-trans-label';
  trLbl.textContent = `${trMeta.lang} · ${trMeta.name}`;
  const trChange = document.createElement('button');
  trChange.type = 'button';
  trChange.className = 'margin-inline-link';
  trChange.textContent = `${t('changeLabel')} ›`;
  trChange.addEventListener('click', () => { onClose(); openCatalog('translations'); });
  trHead.append(trLbl, trChange);

  const transDiv = document.createElement('div');
  transDiv.className = 'margin-translation';
  if (trMeta.dir === 'rtl') transDiv.setAttribute('dir', 'rtl');
  const syncTr = prefs.translation === 'en.saheeh' ? dataCache.en[ayahKey]
    : prefs.translation === 'bn.bengali' ? dataCache.bn[ayahKey] : '';
  transDiv.textContent = syncTr || t('loadingText');
  trCard.append(trHead, transDiv);
  wrap.appendChild(trCard);

  // 3. Crisp 4-Column Icon+Label Actions
  const actions = document.createElement('div');
  actions.className = 'margin-action-grid';
  const isPlayingThis = getState().playingAyah === ayahKey && getState().isAudioPlaying;
  const listenBtn = mkIconAction(isPlayingThis ? 'i-pause' : 'i-play', isPlayingThis ? t('pauseAyah') : t('playAyah'), isPlayingThis, () => {
    if (getState().playingAyah === ayahKey) togglePlayPause();
    else playAyah(s, v, { revealOnLeaf: false });
    const nowPlaying = getState().isAudioPlaying && getState().playingAyah === ayahKey;
    listenBtn.classList.toggle('is-active', nowPlaying);
    listenBtn.querySelector('use').setAttribute('href', nowPlaying ? '#i-pause' : '#i-play');
    listenBtn.querySelector('span').textContent = nowPlaying ? t('pauseAyah') : t('playAyah');
  });
  const bmBtn = mkIconAction('i-bookmark', t('bookmark'), false, async () => {
    const cur = await dbGet('bookmarks', ayahKey);
    if (cur) {
      await dbDelete('bookmarks', ayahKey);
      bmBtn.classList.remove('is-active');
      bmBtn.querySelector('span').textContent = t('bookmark');
    } else {
      await dbPut('bookmarks', { key: ayahKey, ayahKey, page: p, createdAt: Date.now() });
      bmBtn.classList.add('is-active');
      bmBtn.querySelector('span').textContent = t('bookmarked');
    }
  });
  const getCopyText = () => `${safeAr}\n\n${transDiv.textContent}\n(${meta ? meta.name : s} ${ayahKey})`;
  const copyBtn = mkIconAction('i-copy', t('copy'), false, async () => {
    try { await navigator.clipboard.writeText(getCopyText()); } catch (_) {}
    showToast(t('copied'));
  });
  const shareBtn = mkIconAction('i-share', t('share'), false, async () => {
    const txt = getCopyText();
    if (navigator.share) {
      try { await navigator.share({ text: txt }); return; } catch (_) {}
    }
    try { await navigator.clipboard.writeText(txt); } catch (_) {}
    showToast(t('copied'));
  });
  actions.append(listenBtn, bmBtn, copyBtn, shareBtn);
  wrap.appendChild(actions);

  // 4. Compact Tafsir & Reciter Switcher Chips
  const swRow = document.createElement('div');
  swRow.className = 'margin-switch-row';
  const mkSw = (lbl, val, mode) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'margin-switch-chip';
    b.innerHTML = `<span class="margin-switch-lbl"></span><span class="margin-switch-val"></span>`;
    b.querySelector('.margin-switch-lbl').textContent = lbl;
    b.querySelector('.margin-switch-val').textContent = `${val} ›`;
    b.addEventListener('click', () => { onClose(); openCatalog(mode); });
    return b;
  };
  swRow.append(
    mkSw(t('catTafsir'), tfMeta.name, 'tafsirs'),
    mkSw(t('settingsReciter'), recMeta.name, 'reciters')
  );
  wrap.appendChild(swRow);

  // 5. Previous / Next Ayah Navigation Footer
  const prevKey = getNeighborKey(s, v, -1);
  const nextKey = getNeighborKey(s, v, 1);
  const navRow = document.createElement('div');
  navRow.className = 'margin-nav-row';
  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'btn-line margin-nav-btn';
  prevBtn.disabled = !prevKey;
  prevBtn.textContent = prevKey ? `‹ ${prevKey}` : '‹';
  if (prevKey) prevBtn.addEventListener('click', () => onNavigateAyah(prevKey));
  const curRef = document.createElement('span');
  curRef.className = 'ruled-row-meta tabular';
  curRef.textContent = `${s}:${v} · ${t('pageLabel')} ${formatNum(p)}`;
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn-line margin-nav-btn';
  nextBtn.disabled = !nextKey;
  nextBtn.textContent = nextKey ? `${nextKey} ›` : '›';
  if (nextKey) nextBtn.addEventListener('click', () => onNavigateAyah(nextKey));
  navRow.append(prevBtn, curRef, nextBtn);
  wrap.appendChild(navRow);

  dbGet('bookmarks', ayahKey).then((bm) => {
    if (seq === getSeq() && bm) {
      bmBtn.classList.add('is-active');
      bmBtn.querySelector('span').textContent = t('bookmarked');
    }
  });
  if (!syncTr) {
    fetchOrGetTranslation(ayahKey, prefs.translation).then((tr) => {
      if (seq === getSeq()) transDiv.textContent = tr || t('notDownloaded');
    });
  }
  return wrap;
}
