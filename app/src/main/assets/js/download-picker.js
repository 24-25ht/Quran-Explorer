// v5.5 Viewport-Safe Download Everything Selection Modal (Uses Active Preferred Editions from Catalog)

import { t } from './i18n.js';
import { getPrefs } from './store.js';
import { closeDialog, openModalShell, showToast } from './bridge.js';
import { getReciterMeta, getTafsirMeta, getTranslationMeta } from './catalog.js';
import { startSelectedDownloadQueue } from './downloads.js';

export function buildAllSelectableItems(category = 'all') {
  const prefs = getPrefs();
  const trMeta = getTranslationMeta(prefs.translation);
  const tfMeta = getTafsirMeta(prefs.tafsirSlug);
  const recMeta = getReciterMeta(prefs.reciterId);
  const items = [];

  if (category === 'all' || category === 'text') {
    items.push({
      id: 'script:indopak', kind: 'script', key: 'indopak',
      title: 'IndoPak Nastaleeq Script', meta: 'Reader · 114 Surahs', checked: prefs.arabicScript === 'indopak'
    });
    if (!trMeta.bundled) {
      items.push({
        id: `trans:${trMeta.id}`, kind: 'translation', key: trMeta.id,
        title: `${trMeta.lang} — ${trMeta.name}`, meta: 'Preferred Translation · 114 Surahs', checked: true
      });
    }
    items.push({
      id: 'wbw:all', kind: 'wbw', key: 'all',
      title: 'Word-by-Word Gloss', meta: 'English & Transliteration · 114 Surahs', checked: true
    });
  }

  if (category === 'all' || category === 'tafsir') {
    items.push({
      id: `tafsir:${tfMeta.slug}`, kind: 'tafsir', key: tfMeta.slug,
      title: tfMeta.name, meta: `Preferred Tafsir · ${tfMeta.lang}`, checked: true
    });
    if (tfMeta.slug !== 'en-tafisr-ibn-kathir') {
      items.push({
        id: 'tafsir:en-tafisr-ibn-kathir', kind: 'tafsir', key: 'en-tafisr-ibn-kathir',
        title: 'Tafsir Ibn Kathir (Abridged)', meta: 'English · 114 Surahs', checked: false
      });
    }
  }

  if (category === 'all' || category === 'audio') {
    items.push({
      id: `reciter:${recMeta.id}`, kind: 'reciter', key: recMeta.id,
      title: `${recMeta.name}${recMeta.arabic ? ` · ${recMeta.arabic}` : ''}`,
      meta: `Preferred Reciter · ${recMeta.style || recMeta.category} · 114 Surahs`,
      checked: true
    });
  }

  return items;
}

export function openDownloadPickerDialog(category = 'all', { title = null, subtitle = null, onStarted = null } = {}) {
  const titleMap = {
    all: t('downloadEverything'),
    text: t('catTextWbw'),
    audio: t('catAudio'),
    tafsir: t('catTafsir')
  };

  const body = document.createElement('div');
  body.className = 'dialog-scroll-body';

  const desc = document.createElement('p');
  desc.className = 'empty-state-body';
  desc.textContent = subtitle || t('selectToDownload');
  body.appendChild(desc);

  const bundledNote = document.createElement('div');
  bundledNote.className = 'offline-howto-box';
  bundledNote.innerHTML = `<div class="qs-group-label" style="margin-top:0">${t('bundledReady')}</div><div class="ruled-row-sub">Arabic Uthmani & Tajweed · English (Sahih Int.) · Bangla (Dr. Abu Bakr Zakaria)</div>`;
  body.appendChild(bundledNote);

  const options = buildAllSelectableItems(category);
  const checkboxes = [];
  const list = document.createElement('div');
  list.className = 'picker-check-list';

  for (const item of options) {
    const row = document.createElement('label');
    row.className = 'picker-check-row';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'picker-checkbox';
    cb.checked = !!item.checked;
    cb.dataset.itemId = item.id;
    const textWrap = document.createElement('span');
    textWrap.className = 'ruled-row-main';
    const tt = document.createElement('div');
    tt.className = 'ruled-row-title';
    tt.textContent = item.title;
    const sub = document.createElement('div');
    sub.className = 'ruled-row-sub';
    sub.textContent = item.meta;
    textWrap.append(tt, sub);
    row.append(cb, textWrap);
    list.appendChild(row);
    checkboxes.push({ cb, item });
  }
  body.appendChild(list);

  const foot = document.createElement('div');
  foot.className = 'dialog-actions';
  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-line';
  cancelBtn.textContent = t('close');
  cancelBtn.addEventListener('click', () => closeDialog());

  const goBtn = document.createElement('button');
  goBtn.type = 'button';
  goBtn.className = 'btn-accent';
  goBtn.setAttribute('data-testid', `picker-confirm-${category}`);
  goBtn.textContent = t('downloadSelected');
  goBtn.addEventListener('click', () => {
    const selected = checkboxes
      .filter((e) => e.cb.checked)
      .map(({ item }) => ({ id: item.id, kind: item.kind, key: item.key, title: item.title, total: 114 }));
    if (!selected.length) {
      showToast(t('selectToDownload'));
      return;
    }
    closeDialog();
    if (onStarted) onStarted(selected);
    startSelectedDownloadQueue(selected);
  });

  foot.append(cancelBtn, goBtn);
  openModalShell({
    title: title || titleMap[category] || t('selectToDownload'),
    bodyEl: body,
    footerEl: foot
  });
}
