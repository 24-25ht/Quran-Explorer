// v5.5 Durable Download Job Queue supporting 126 Translations, 155 Tafsirs & 55 Reciters

import { dataCache, dbClearStore, dbDelete, dbGet, dbGetAll, dbPut } from './db.js';
import { getPrefs } from './store.js';
import { getAllTafsirs, getReciterAudioUrl, getReciterMeta, getTafsirMeta, getTranslationMeta } from './catalog.js';
import { extractTafsirItems, stripFootnotes } from './online-data.js';

export const TAFSIR_EDITIONS = new Proxy([], {
  get(_, prop) {
    const list = getAllTafsirs();
    const val = list[prop];
    return typeof val === 'function' ? val.bind(list) : val;
  }
});

const activeControllers = new Map();
const jobListeners = new Set();
let bulkPackAborted = false;
let bulkPackState = { running: false, label: '', stepIndex: 0, totalSteps: 0 };

export function onDownloadsUpdate(fn) {
  jobListeners.add(fn);
  return () => jobListeners.delete(fn);
}

const lastProgressNotify = new Map();

function notifyJobs(meta = null) {
  if (meta && meta.progressOnly && meta.jobId) {
    const now = Date.now();
    const prev = lastProgressNotify.get(meta.jobId) || 0;
    if (meta.done < meta.total && now - prev < 320) return;
    lastProgressNotify.set(meta.jobId, now);
  }
  jobListeners.forEach((fn) => {
    try { fn(meta); } catch (_) {}
  });
}

export function isJobLive(jobId) {
  return activeControllers.has(jobId);
}

export function isAnyJobRunning() {
  return activeControllers.size > 0 || bulkPackState.running;
}

export function getBulkPackState() {
  return { ...bulkPackState };
}

export async function pauseJob(jobId) {
  const ctrl = activeControllers.get(jobId);
  if (ctrl) {
    ctrl.abort();
    activeControllers.delete(jobId);
  }
  const job = await dbGet('downloadJobs', jobId);
  if (job && job.state !== 'done') {
    job.state = 'paused';
    await dbPut('downloadJobs', job);
  }
  notifyJobs();
}

export async function pauseAllJobs() {
  bulkPackAborted = true;
  bulkPackState = { running: false, label: '', stepIndex: 0, totalSteps: 0 };
  for (const id of [...activeControllers.keys()]) {
    await pauseJob(id);
  }
  notifyJobs();
}

export async function startSelectedDownloadQueue(items) {
  if (!Array.isArray(items) || !items.length || bulkPackState.running) return;
  bulkPackAborted = false;
  try {
    for (let i = 0; i < items.length; i++) {
      if (bulkPackAborted) break;
      const item = items[i];
      const existing = await dbGet('downloadJobs', item.id);
      if (existing && existing.state === 'done') continue;
      bulkPackState = { running: true, label: item.title, stepIndex: i + 1, totalSteps: items.length };
      notifyJobs();
      await startOrResumeJob(item);
      const after = await dbGet('downloadJobs', item.id);
      if (bulkPackAborted || (after && after.state === 'paused')) break;
    }
  } finally {
    bulkPackState = { running: false, label: '', stepIndex: 0, totalSteps: 0 };
    notifyJobs();
  }
}

export async function startOrResumeJob({ id, kind, key, title, total = 114 }) {
  if (activeControllers.has(id)) return;
  let job = await dbGet('downloadJobs', id);
  if (!job) {
    job = { id, kind, key, title, state: 'queued', done: 0, total, bytes: 0 };
  }
  job.state = 'running';
  await dbPut('downloadJobs', job);
  notifyJobs();

  const ctrl = new AbortController();
  activeControllers.set(id, ctrl);

  try {
    if (kind === 'script' && key === 'indopak') await runIndopakJob(job, ctrl.signal);
    else if (kind === 'translation') await runTranslationJob(job, key, ctrl.signal);
    else if (kind === 'wbw') await runWbwJob(job, ctrl.signal);
    else if (kind === 'tafsir') await runTafsirJob(job, key, title, ctrl.signal);
    else if (kind === 'reciter') await runReciterJob(job, key, ctrl.signal);

    if (!ctrl.signal.aborted) {
      job.state = 'done';
      job.done = job.total;
      await dbPut('downloadJobs', job);
    }
  } catch (err) {
    job.state = err && err.name === 'AbortError' ? 'paused' : 'failed';
    await dbPut('downloadJobs', job);
  } finally {
    activeControllers.delete(id);
    notifyJobs();
  }
}

async function runIndopakJob(job, signal) {
  const existing = (await dbGet('custom_scripts', 'indopak')) || { id: 'indopak', verses: {} };
  for (let s = job.done + 1; s <= 114; s++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    const resp = await fetch(`https://api.quran.com/api/v4/quran/verses/indopak?chapter_number=${s}`, { signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const raw = await resp.text();
    const data = JSON.parse(raw);
    for (const v of data.verses || []) {
      existing.verses[v.verse_key] = v.text_indopak || '';
    }
    await dbPut('custom_scripts', existing);
    job.done = s;
    job.bytes += raw.length;
    await dbPut('downloadJobs', job);
    notifyJobs({ jobId: job.id, progressOnly: true, done: job.done, total: job.total });
  }
}

async function runTranslationJob(job, translationId, signal) {
  const meta = getTranslationMeta(translationId);
  const qcId = meta && meta.id === translationId ? Number(meta.qcId) || 0 : 0;
  if (!qcId) throw new Error('Unknown translation edition');
  for (let s = job.done + 1; s <= 114; s++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    const resp = await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${s}?per_page=300&translations=${qcId}`, { signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const raw = await resp.text();
    const data = JSON.parse(raw);
    for (const v of data.verses || []) {
      const tr = (v.translations && v.translations[0] && v.translations[0].text) || '';
      const clean = stripFootnotes(tr);
      await dbPut('translations', { id: `${translationId}:${v.verse_key}`, text: clean, bytes: clean.length * 2 });
    }
    job.done = s;
    job.bytes += raw.length;
    await dbPut('downloadJobs', job);
    notifyJobs({ jobId: job.id, progressOnly: true, done: job.done, total: job.total });
  }
}

async function runWbwJob(job, signal) {
  for (let s = job.done + 1; s <= 114; s++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    const url = `https://api.quran.com/api/v4/verses/by_chapter/${s}?words=true&per_page=300&word_fields=text_uthmani,transliteration,translation`;
    const resp = await fetch(url, { signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const raw = await resp.text();
    const data = JSON.parse(raw);
    for (const v of data.verses || []) {
      const words = (v.words || []).filter((w) => w.char_type_name !== 'end').map((w, idx) => ({
        idx: idx + 1,
        ar: w.text_uthmani || w.text || '',
        tr: (w.transliteration && w.transliteration.text) || '',
        en: (w.translation && w.translation.text) || ''
      }));
      await dbPut('words', { key: v.verse_key, words, bytes: raw.length / Math.max(1, (data.verses || []).length) });
    }
    job.done = s;
    job.bytes += raw.length;
    await dbPut('downloadJobs', job);
    notifyJobs({ jobId: job.id, progressOnly: true, done: job.done, total: job.total });
  }
}

async function runTafsirJob(job, slug, title, signal) {
  const ed = getTafsirMeta(slug) || { slug, name: title, dir: 'ltr', lang: 'English' };
  for (let s = job.done + 1; s <= 114; s++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    const resp = await fetch(`https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${slug}/${s}.json`, { signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const raw = await resp.text();
    const data = JSON.parse(raw);
    const items = extractTafsirItems(data);
    const verses = {};
    for (const item of items) {
      const num = item.ayah || item.verse_number || item.number;
      if (num && item.text) verses[`${s}:${num}`] = String(item.text);
    }
    if (Object.keys(verses).length > 0) {
      await dbPut('tafsir_chapters', { id: `${slug}:${s}`, slug, surah: s, verses, bytes: raw.length });
    }
    job.done = s;
    job.bytes += raw.length;
    await dbPut('tafsir_editions', { slug, name: ed.name || title, dir: ed.dir || 'ltr', downloadedCount: s });
    await dbPut('downloadJobs', job);
    notifyJobs({ jobId: job.id, progressOnly: true, done: job.done, total: job.total });
  }
}

async function runReciterJob(job, reciterId, signal) {
  const reciter = getReciterMeta(reciterId);
  for (let s = job.done + 1; s <= 114; s++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    const sm = dataCache.surahs[s - 1];
    const count = sm ? sm.verses : 7;
    for (let v = 1; v <= count; v++) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
      const ayahKey = `${reciter.id}_${s}_${v}`;
      const existing = await dbGet('ayah_audio', ayahKey);
      if (existing && existing.blob) continue;
      const resp = await fetch(getReciterAudioUrl(reciter, s, v), { signal });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      await dbPut('ayah_audio', { id: ayahKey, reciterId: reciter.id, surahNum: s, verseNum: v, blob, size: blob.size });
      job.bytes += blob.size;
    }
    await dbPut('audio_surahs', { id: `${reciter.id}_${s}`, reciterId: reciter.id, surahNum: s, mode: 'ayahs' });
    job.done = s;
    await dbPut('downloadJobs', job);
    notifyJobs({ jobId: job.id, progressOnly: true, done: job.done, total: job.total });
  }
}

export async function deleteTranslationEdition(translationId) {
  await pauseJob(`trans:${translationId}`);
  await dbDelete('downloadJobs', `trans:${translationId}`);
  const prefix = `${translationId}:`;
  const rows = await dbGetAll('translations');
  for (const r of rows) {
    if (String(r.id || r.key || '').startsWith(prefix)) await dbDelete('translations', r.id);
  }
  notifyJobs();
}

export async function deleteUrduTranslation() {
  return deleteTranslationEdition('ur.jalandhry');
}

export async function deleteTafsirEdition(slug) {
  await pauseJob(`tafsir:${slug}`);
  await dbDelete('tafsir_editions', slug);
  await dbDelete('downloadJobs', `tafsir:${slug}`);
  const chaps = await dbGetAll('tafsir_chapters');
  for (const c of chaps) {
    if (c.slug === slug || String(c.id).startsWith(`${slug}:`)) await dbDelete('tafsir_chapters', c.id);
  }
  notifyJobs();
}

export async function deleteReciterAudio(reciterId) {
  await pauseJob(`reciter:${reciterId}`);
  await dbDelete('downloadJobs', `reciter:${reciterId}`);
  const ayahs = await dbGetAll('ayah_audio');
  for (const a of ayahs) {
    if (a.reciterId === reciterId) await dbDelete('ayah_audio', a.id);
  }
  const surahs = await dbGetAll('audio_surahs');
  for (const s of surahs) {
    if (s.reciterId === reciterId) await dbDelete('audio_surahs', s.id);
  }
  notifyJobs();
}

export async function deleteWbwGloss() {
  await pauseJob('wbw:all');
  await dbDelete('downloadJobs', 'wbw:all');
  await dbClearStore('words');
  notifyJobs();
}

export async function computeStorageStats() {
  const [ayahs, wbwAudio, tafsirChaps, scripts, trans, words] = await Promise.all([
    dbGetAll('ayah_audio'),
    dbGetAll('wbw_audio'),
    dbGetAll('tafsir_chapters'),
    dbGetAll('custom_scripts'),
    dbGetAll('translations'),
    dbGetAll('words')
  ]);
  const sumBytes = (arr, fallbackLen = 0) => arr.reduce((acc, item) => acc + (Number(item.size || item.bytes) || (item.blob ? item.blob.size : fallbackLen)), 0);
  const audioBytes = sumBytes(ayahs) + sumBytes(wbwAudio);
  const tafsirBytes = sumBytes(tafsirChaps, 16000);
  const textBytes = sumBytes(scripts, 400000) + sumBytes(trans, 140) + sumBytes(words, 800);
  return { audioBytes, tafsirBytes, textBytes, totalBytes: audioBytes + tafsirBytes + textBytes };
}

export async function clearDownloadCacheOnly() {
  await pauseAllJobs();
  await Promise.all([
    dbClearStore('ayah_audio'),
    dbClearStore('audio_surahs'),
    dbClearStore('wbw_audio'),
    dbClearStore('tafsir_chapters'),
    dbClearStore('tafsir_editions'),
    dbClearStore('words'),
    dbClearStore('translations'),
    dbClearStore('custom_scripts'),
    dbClearStore('downloadJobs')
  ]);
  notifyJobs();
}
