// v5.0 Offline Data Foundation + IndexedDB v7 Persistence (preserving v3.5 user stores)

const DB_NAME = 'QuranExplorerOfflineStorage_v2';
const DB_VERSION = 7;

export const dataCache = {
  surahs: [],
  pages: [],
  uthmani: {},
  tajweed: null,
  en: {},
  bn: {},
  meta: null
};

let dbInstance = null;

export function openDatabase() {
  if (dbInstance) return Promise.resolve(dbInstance);
  return new Promise((resolve) => {
    if (!window.indexedDB) {
      resolve(null);
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      // Preserve every legacy v3.5 store without ever dropping user data
      const stores = [
        ['audio_surahs', 'id'],
        ['ayah_audio', 'id'],
        ['translations', 'id'],
        ['tafsir', 'id'],
        ['wbw_audio', 'id'],
        ['tafsir_editions', 'slug'],
        ['tafsir_chapters', 'id'],
        ['verse_cache', 'key'],
        ['verses', 'key'],
        ['pages', 'page'],
        ['words', 'key'],
        ['downloadJobs', 'id'],
        ['bookmarks', 'key'],
        ['readingLog', 'id'],
        ['prayerLog', 'date'],
        ['custom_scripts', 'id']
      ];
      for (const [name, keyPath] of stores) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath });
        }
      }
    };
    req.onsuccess = (e) => {
      dbInstance = e.target.result;
      resolve(dbInstance);
    };
    req.onerror = () => resolve(null);
  });
}

export async function dbGet(storeName, key) {
  const db = await openDatabase();
  if (!db || !db.objectStoreNames.contains(storeName)) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

export async function dbGetAll(storeName) {
  const db = await openDatabase();
  if (!db || !db.objectStoreNames.contains(storeName)) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    } catch (_) {
      resolve([]);
    }
  });
}

export async function dbPut(storeName, record) {
  const db = await openDatabase();
  if (!db || !db.objectStoreNames.contains(storeName)) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

export async function dbDelete(storeName, key) {
  const db = await openDatabase();
  if (!db || !db.objectStoreNames.contains(storeName)) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

export async function dbClearStore(storeName) {
  const db = await openDatabase();
  if (!db || !db.objectStoreNames.contains(storeName)) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

export async function loadFrozenAssets() {
  const [surahs, pages, uthmani, en, bn, meta] = await Promise.all([
    fetch('data/surahs.json').then((r) => r.json()),
    fetch('data/pages.json').then((r) => r.json()),
    fetch('data/quran-uthmani.json').then((r) => r.json()),
    fetch('data/translations-en.json').then((r) => r.json()),
    fetch('data/translations-bn.json').then((r) => r.json()),
    fetch('data/meta.json').then((r) => r.json())
  ]);
  dataCache.surahs = surahs;
  dataCache.pages = pages;
  dataCache.uthmani = uthmani;
  dataCache.en = en;
  dataCache.bn = bn;
  dataCache.meta = meta;
  migrateLegacyLocalStorageBookmarks();
  await reconcileDownloadJobsOnBoot();
  return dataCache;
}

export async function loadTajweedData() {
  if (dataCache.tajweed) return dataCache.tajweed;
  const tj = await fetch('data/quran-tajweed.json').then((r) => r.json());
  dataCache.tajweed = tj;
  return tj;
}

export function getPageData(pageNum) {
  const p = Math.max(1, Math.min(604, Number(pageNum) || 1));
  return dataCache.pages[p - 1] || null;
}

export function getSurahMeta(surahNum) {
  const s = Math.max(1, Math.min(114, Number(surahNum) || 1));
  return dataCache.surahs[s - 1] || null;
}

export function pageOf(surahNum, verseNum) {
  const entry = dataCache.uthmani[`${surahNum}:${verseNum}`];
  return entry ? entry.p : 1;
}

export async function getTranslationText(verseKey, translationId) {
  if (translationId === 'en.saheeh') return dataCache.en[verseKey] || '';
  if (translationId === 'bn.bengali') return dataCache.bn[verseKey] || '';
  const cached = await dbGet('translations', `${translationId}:${verseKey}`);
  return cached ? cached.text : '';
}

function migrateLegacyLocalStorageBookmarks() {
  try {
    const oldBm = JSON.parse(localStorage.getItem('quran_bookmarks') || '[]');
    if (Array.isArray(oldBm) && oldBm.length) {
      oldBm.forEach((b) => {
        const key = b.key || `${b.surah}:${b.verse}`;
        if (key && /^\d+:\d+$/.test(key)) {
          dbPut('bookmarks', { key, page: b.page || pageOf(...key.split(':')), createdAt: b.ts || Date.now() });
        }
      });
    }
  } catch (_) {}
}

export async function reconcileDownloadJobsOnBoot() {
  const jobs = await dbGetAll('downloadJobs');
  for (const job of jobs) {
    if (job.state === 'running' || job.state === 'queued') {
      job.state = 'paused';
      await dbPut('downloadJobs', job);
    }
  }
}

export async function exportUserDataJson() {
  const [bookmarks, readingLog, prayerLog] = await Promise.all([
    dbGetAll('bookmarks'),
    dbGetAll('readingLog'),
    dbGetAll('prayerLog')
  ]);
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    appVersion: '5.5',
    bookmarks,
    readingLog,
    prayerLog,
    preferences: JSON.parse(localStorage.getItem('qe_v5_prefs') || '{}')
  }, null, 2);
}
