// v5.5 Verified Global Catalog Loader (66 Translation Languages, 155 Tafsirs, 55 Reciters/Styles)

export const CATALOG = {
  loaded: false,
  translations: [
    { id: 'en.saheeh', qcId: 20, lang: 'English', name: 'Sahih International', author: 'Saheeh International', dir: 'ltr', bundled: true },
    { id: 'bn.bengali', qcId: 161, lang: 'Bengali', name: 'Dr. Abu Bakr Muhammad Zakaria', author: 'Dr. Abu Bakr Muhammad Zakaria', dir: 'ltr', bundled: true },
    { id: 'ur.jalandhry', qcId: 234, lang: 'Urdu', name: 'Fatah Muhammad Jalandhari', author: 'Fatah Muhammad Jalandhari', dir: 'rtl', bundled: false }
  ],
  tafsirs: [
    { slug: 'en-tafisr-ibn-kathir', qcId: 169, lang: 'English', name: 'Tafsir Ibn Kathir (Abridged)', author: 'Hafiz Ibn Kathir', dir: 'ltr' },
    { slug: 'bn-tafsir-abu-bakr-zakaria', qcId: 166, lang: 'Bengali', name: 'Tafsir Abu Bakr Zakaria', author: 'Dr. Abu Bakr Zakaria', dir: 'ltr' },
    { slug: 'ar-tafsir-muyassar', qcId: 16, lang: 'Arabic', name: 'Tafsir Muyassar', author: 'King Fahd Complex', dir: 'rtl' },
    { slug: 'ur-tafseer-ibn-e-kaseer', qcId: 160, lang: 'Urdu', name: 'Tafsir Ibn Kathir', author: 'Hafiz Ibn Kathir', dir: 'rtl' }
  ],
  reciters: [
    { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', arabic: 'مشاري راشد العفاسي', style: 'Murattal', category: 'murattal', bitrate: '128kbps', subfolder: 'Alafasy_128kbps', backup: 'Alafasy/mp3' }
  ]
};

let trMap = null;
let tfMap = null;
let recMap = null;

function rebuildMaps() {
  trMap = new Map(CATALOG.translations.map((x) => [x.id, x]));
  tfMap = new Map(CATALOG.tafsirs.map((x) => [x.slug, x]));
  recMap = new Map(CATALOG.reciters.map((x) => [x.id, x]));
}

rebuildMaps();

export async function loadCatalogData() {
  if (CATALOG.loaded) return CATALOG;
  try {
    const resp = await fetch('data/catalog-editions.json');
    if (resp.ok) {
      const json = await resp.json();
      if (Array.isArray(json.translations) && json.translations.length) CATALOG.translations = json.translations;
      if (Array.isArray(json.tafsirs) && json.tafsirs.length) CATALOG.tafsirs = json.tafsirs;
      if (Array.isArray(json.reciters) && json.reciters.length) CATALOG.reciters = json.reciters;
      CATALOG.loaded = true;
      rebuildMaps();
    }
  } catch (_) {}
  return CATALOG;
}

export function getAllTranslations() { return CATALOG.translations; }
export function getAllTafsirs() { return CATALOG.tafsirs; }
export function getAllReciters() { return CATALOG.reciters; }

export function getTranslationMeta(id) {
  if (!trMap) rebuildMaps();
  return trMap.get(id) || CATALOG.translations[0];
}

export function getTafsirMeta(slug) {
  if (!tfMap) rebuildMaps();
  return tfMap.get(slug) || CATALOG.tafsirs[0];
}

export function getReciterMeta(id) {
  if (!recMap) rebuildMaps();
  return recMap.get(id) || CATALOG.reciters[0];
}

export function getTranslationLanguages() {
  const counts = new Map();
  for (const t of CATALOG.translations) counts.set(t.lang, (counts.get(t.lang) || 0) + 1);
  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

export function getTafsirLanguages() {
  const counts = new Map();
  for (const t of CATALOG.tafsirs) counts.set(t.lang, (counts.get(t.lang) || 0) + 1);
  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

export function getReciterCategories() {
  return [
    ['all', 'All'],
    ['murattal', 'Murattal'],
    ['mujawwad', 'Mujawwad'],
    ['muallim', 'Teacher / Tajweed'],
    ['warsh', "Warsh 'an Nafi'"],
    ['translation', 'Read-Along / Trans.']
  ];
}

export function getReciterAudioUrl(reciter, s, a) {
  const ss = String(Number(s) || 0).padStart(3, '0');
  const aa = String(Number(a) || 0).padStart(3, '0');
  const sub = reciter.subfolder || 'Alafasy_128kbps';
  return `https://everyayah.com/data/${sub}/${ss}${aa}.mp3`;
}

export function getReciterBackupUrl(reciter, s, a) {
  if (!reciter.backup) return '';
  const ss = String(Number(s) || 0).padStart(3, '0');
  const aa = String(Number(a) || 0).padStart(3, '0');
  return `https://verses.quran.com/${reciter.backup}/${ss}${aa}.mp3`;
}

export function getDefaultTafsirForPrefs(prefs) {
  if (prefs.tafsirSlug && tfMap && tfMap.has(prefs.tafsirSlug)) return prefs.tafsirSlug;
  const trMeta = getTranslationMeta(prefs.translation);
  if (trMeta && trMeta.lang === 'Bengali') return 'bn-tafsir-abu-bakr-zakaria';
  if (trMeta && trMeta.lang === 'Urdu') return 'ur-tafseer-ibn-e-kaseer';
  if (trMeta && trMeta.lang === 'Arabic') return 'ar-tafsir-muyassar';
  return 'en-tafisr-ibn-kathir';
}
