// v5.5 Library Hub: Download Everything + 3 Clean Searchable Catalog Gateways + Scripts/WBW + Storage

import { dbDelete, dbGet, dbGetAll } from './db.js';
import { getPrefs } from './store.js';
import { t, formatNum } from './i18n.js';
import {
  getAllReciters,
  getAllTafsirs,
  getAllTranslations,
  getReciterMeta,
  getTafsirLanguages,
  getTafsirMeta,
  getTranslationLanguages,
  getTranslationMeta
} from './catalog.js';
import {
  clearDownloadCacheOnly,
  computeStorageStats,
  deleteWbwGloss,
  getBulkPackState,
  isAnyJobRunning,
  isJobLive,
  onDownloadsUpdate,
  pauseAllJobs,
  pauseJob,
  startOrResumeJob
} from './downloads.js';
import { openDownloadPickerDialog } from './download-picker.js';
import { openCatalog } from './catalog-view.js';
import { showDialog } from './bridge.js';

let subscribed = false;
let libraryRenderSeq = 0;

function patchLibraryProgress(meta) {
  const row = document.querySelector(`#libraryRoot [data-job-id="${meta.jobId}"]`);
  if (!row) return false;
  const sub = row.querySelector('.ruled-row-sub');
  if (sub) sub.textContent = `Downloading ${formatNum(meta.done)}/${formatNum(meta.total)}`;
  let track = row.querySelector('.job-track');
  if (!track) {
    track = document.createElement('div');
    track.className = 'job-track';
    track.innerHTML = '<div class="job-fill"></div>';
    row.querySelector('.ruled-row-main')?.appendChild(track);
  }
  const fill = track.querySelector('.job-fill');
  if (fill) fill.style.width = `${Math.min(100, Math.round((meta.done / Math.max(1, meta.total)) * 100))}%`;
  const bulk = getBulkPackState();
  const bulkEl = document.querySelector('#libraryRoot [data-bulk-status]');
  if (bulkEl && bulk.running) bulkEl.textContent = `${formatNum(bulk.stepIndex)}/${formatNum(bulk.totalSteps)} · ${bulk.label}`;
  return true;
}

export async function renderLibraryPlace() {
  if (!subscribed) {
    subscribed = true;
    onDownloadsUpdate((meta) => {
      const el = document.getElementById('place-library');
      if (!el || !el.classList.contains('is-active')) return;
      if (meta && meta.progressOnly && meta.jobId) {
        if (patchLibraryProgress(meta)) return;
        return;
      }
      renderLibraryPlace();
    });
  }

  const seq = ++libraryRenderSeq;
  const savedScroll = window.scrollY;
  const root = document.getElementById('libraryRoot');
  if (!root) return;

  const prefs = getPrefs();
  const [jobs, customIndopak, stats] = await Promise.all([
    dbGetAll('downloadJobs'),
    dbGet('custom_scripts', 'indopak'),
    computeStorageStats()
  ]);
  if (seq !== libraryRenderSeq) return;
  const frag = document.createDocumentFragment();

  const jobById = new Map(jobs.map((j) => [j.id, j]));
  const bulk = getBulkPackState();
  const anyLive = isAnyJobRunning();

  // 1. Download Everything Card
  const packCard = document.createElement('section');
  packCard.className = 'offline-pack-card';
  packCard.innerHTML = `
    <div class="ruled-row-title">${t('offlinePromptTitle')}</div>
    <p class="ruled-row-sub">${t('offlineHowToSteps')}</p>`;
  if (bulk.running) {
    const bulkStatus = document.createElement('div');
    bulkStatus.className = 'ruled-row-meta tabular';
    bulkStatus.setAttribute('data-bulk-status', '1');
    bulkStatus.textContent = `${formatNum(bulk.stepIndex)}/${formatNum(bulk.totalSteps)} · ${bulk.label}`;
    packCard.appendChild(bulkStatus);
  }
  const packBtns = document.createElement('div');
  packBtns.className = 'dialog-actions-stack';
  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'btn-accent';
  allBtn.setAttribute('data-testid', 'install-all-offline-btn');
  allBtn.textContent = t('downloadEverything');
  allBtn.disabled = anyLive;
  allBtn.addEventListener('click', () => openDownloadPickerDialog('all'));
  packBtns.appendChild(allBtn);

  if (anyLive) {
    const pauseAllBtn = document.createElement('button');
    pauseAllBtn.type = 'button';
    pauseAllBtn.className = 'btn-line';
    pauseAllBtn.textContent = t('pause');
    pauseAllBtn.addEventListener('click', () => pauseAllJobs());
    packBtns.appendChild(pauseAllBtn);
  }
  packCard.appendChild(packBtns);
  frag.appendChild(packCard);

  // 2. Three Clean Category Gateways -> Full-Screen Searchable Catalog Browser
  const curTr = getTranslationMeta(prefs.translation);
  const curTf = getTafsirMeta(prefs.tafsirSlug);
  const curRec = getReciterMeta(prefs.reciterId);

  const gateways = document.createElement('div');
  gateways.className = 'lib-gateway-stack';
  const cats = [
    ['translations', 'i-trans', t('settingsTranslation'), `${formatNum(getTranslationLanguages().length)} languages · ${formatNum(getAllTranslations().length)} editions · Active: ${curTr.name}`, 'lib-cat-text-btn'],
    ['tafsirs', 'i-book', t('catTafsir'), `${formatNum(getTafsirLanguages().length)} languages · ${formatNum(getAllTafsirs().length)} editions · Active: ${curTf.name}`, 'lib-cat-tafsir-btn'],
    ['reciters', 'i-play', t('catAudio'), `${formatNum(getAllReciters().length)} reciters & styles · Active: ${curRec.name}`, 'lib-cat-audio-btn']
  ];
  for (const [mode, iconId, title, sub, testId] of cats) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'lib-gateway-card';
    card.setAttribute('data-testid', testId);
    card.innerHTML = `<span class="lib-gateway-icon"><svg class="icon"><use href="#${iconId}"/></svg></span><span class="lib-gateway-main"><div class="lib-gateway-title"></div><div class="lib-gateway-sub"></div></span><span class="ruled-row-meta">${t('browseCatalog')}</span>`;
    card.querySelector('.lib-gateway-title').textContent = title;
    card.querySelector('.lib-gateway-sub').textContent = sub;
    card.addEventListener('click', () => openCatalog(mode, { returnToSetup: false }));
    gateways.appendChild(card);
  }
  frag.appendChild(gateways);

  // 3. Compact Bundled Core, Scripts & WBW Section
  frag.appendChild(mkSectionHead(t('libraryText')));
  const textList = document.createElement('div');
  textList.className = 'ruled-list';
  textList.append(
    mkStaticRow('Arabic Uthmani & Tajweed (6,236 Ayat)', 'Madani 604-page map bundled', t('bundled')),
    mkStaticRow('English & Bangla Translations', 'Sahih Int. & Dr. Abu Bakr Zakaria', t('bundled')),
    mkJobRow({
      id: 'script:indopak', kind: 'script', key: 'indopak', title: 'IndoPak Nastaleeq Script', total: 114,
      doneFlag: !!(customIndopak && Object.keys(customIndopak.verses || {}).length > 6000),
      job: jobById.get('script:indopak'),
      onDelete: async () => { await dbDelete('custom_scripts', 'indopak'); await dbDelete('downloadJobs', 'script:indopak'); renderLibraryPlace(); }
    }),
    mkJobRow({
      id: 'wbw:all', kind: 'wbw', key: 'all', title: 'Word-by-Word Gloss (All 114 Surahs)', total: 114,
      doneFlag: jobById.get('wbw:all')?.state === 'done',
      job: jobById.get('wbw:all'),
      onDelete: () => deleteWbwGloss()
    })
  );
  frag.appendChild(textList);

  // 4. Storage & Cache
  frag.appendChild(mkSectionHead(t('libraryStorage')));
  const storageList = document.createElement('div');
  storageList.className = 'ruled-list';
  storageList.append(
    mkStaticRow('Scripts, Translations & WBW', fmtBytes(stats.textBytes), ''),
    mkStaticRow('Recitation Audio', fmtBytes(stats.audioBytes), ''),
    mkStaticRow('Tafsir Chapters', fmtBytes(stats.tafsirBytes), ''),
    mkStaticRow('Total Downloaded', fmtBytes(stats.totalBytes), '')
  );
  frag.appendChild(storageList);

  const clearWrap = document.createElement('div');
  clearWrap.style.marginTop = '16px';
  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'btn-line';
  clearBtn.textContent = t('clearCache');
  clearBtn.addEventListener('click', () => {
    showDialog({
      title: t('clearCache'),
      body: 'Removes downloaded audio, tafsir, and optional scripts. Your bookmarks, prayer logs, and reading history stay safe.',
      confirmLabel: t('clearCache'),
      cancelLabel: t('close'),
      onConfirm: () => clearDownloadCacheOnly()
    });
  });
  clearWrap.appendChild(clearBtn);
  frag.appendChild(clearWrap);
  root.innerHTML = '';
  root.appendChild(frag);
  if (savedScroll > 0) window.scrollTo(0, savedScroll);
}

function mkSectionHead(label) {
  const h = document.createElement('div');
  h.className = 'section-head';
  h.textContent = label;
  return h;
}

function mkStaticRow(title, sub, meta) {
  const row = document.createElement('div');
  row.className = 'ruled-row';
  row.innerHTML = `<div class="ruled-row-main"><div class="ruled-row-title"></div><div class="ruled-row-sub"></div></div><span class="ruled-row-meta"></span>`;
  row.querySelector('.ruled-row-title').textContent = title;
  row.querySelector('.ruled-row-sub').textContent = sub;
  row.querySelector('.ruled-row-meta').textContent = meta;
  return row;
}

function mkJobRow({ id, kind, key, title, total, doneFlag, job, onDelete }) {
  const row = document.createElement('div');
  row.className = 'ruled-row';
  row.setAttribute('data-job-id', id);
  const live = isJobLive(id);
  const doneCount = job ? Number(job.done || 0) : (doneFlag ? total : 0);
  const isDone = doneFlag || (job && job.state === 'done');

  let statusText = t('notDownloaded');
  if (isDone) statusText = t('downloaded');
  else if (live) statusText = `Downloading ${formatNum(doneCount)}/${formatNum(total)}`;
  else if (job && (job.state === 'paused' || job.state === 'running')) statusText = `Paused ${formatNum(doneCount)}/${formatNum(total)}`;
  else if (job && job.state === 'failed') statusText = `Failed ${formatNum(doneCount)}/${formatNum(total)}`;

  const main = document.createElement('div');
  main.className = 'ruled-row-main';
  main.innerHTML = `<div class="ruled-row-title"></div><div class="ruled-row-sub tabular"></div>`;
  main.querySelector('.ruled-row-title').textContent = title;
  main.querySelector('.ruled-row-sub').textContent = statusText;

  if (live || (job && !isDone && doneCount > 0)) {
    const track = document.createElement('div');
    track.className = 'job-track';
    const fill = document.createElement('div');
    fill.className = 'job-fill';
    fill.style.width = `${Math.min(100, Math.round((doneCount / total) * 100))}%`;
    track.appendChild(fill);
    main.appendChild(track);
  }

  const action = document.createElement('button');
  action.type = 'button';
  action.className = 'btn-text';
  if (isDone) {
    action.textContent = t('delete');
    action.addEventListener('click', onDelete);
  } else if (live) {
    action.textContent = t('pause');
    action.addEventListener('click', () => pauseJob(id));
  } else if (job && doneCount > 0) {
    action.textContent = t('resume');
    action.addEventListener('click', () => startOrResumeJob({ id, kind, key, title, total }));
  } else {
    action.textContent = t('download');
    action.addEventListener('click', () => startOrResumeJob({ id, kind, key, title, total }));
  }
  row.append(main, action);
  return row;
}

function fmtBytes(b) {
  if (!b || b < 1024) return `${b || 0} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}
