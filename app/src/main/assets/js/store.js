// v5.5 Central Reactive Store & Preference Persistence (Orthogonal Appearance + Catalog Preferences)

const PREFS_KEY = 'qe_v5_prefs';

const DEFAULT_PREFS = {
  theme: 'auto-sepia', // kept for backwards compatibility
  themePolarity: 'auto', // auto | light | dark
  themeSurface: 'sepia', // sepia | dry-leaf | ivory | sandstone | sage | slate
  themeAccent: 'terracotta', // terracotta | emerald | sapphire | gold | plum | teal
  readingMode: 'surah', // surah (Ayah by Ayah) | leaf (Mushaf Book Page)
  arabicScript: 'uthmani', // uthmani | indopak
  arabicSize: 28,
  arabicLeading: 1.85,
  tafsirSize: 16,
  tajweed: false,
  showTransInSurah: true,
  translation: 'en.saheeh', // en.saheeh | bn.bengali | ur.jalandhry | qc:<id>
  tafsirSlug: 'en-tafisr-ibn-kathir',
  uiLang: 'en', // en | bn | ur
  currentPage: 1,
  currentSurah: 1,
  currentVerse: 1,
  reciterId: 'ar.alafasy',
  playbackRate: 1.0,
  repeatMode: 'off', // off | 1 | 3 | 5 | ayah | range
  rangeStart: 1,
  rangeEnd: 7,
  rangeStartSurah: 0,
  rangeEndSurah: 0,
  ayahRepeatCount: 1, // 1, 2, 3, 5, 10, 0 (infinite)
  rangeRepeatCount: 1, // 1, 2, 3, 5, 0 (infinite)
  ayahDelaySec: 0,
  autoAdvanceSurah: false,
  multiReciterEnabled: false,
  secondaryReciterId: 'en.ibrahimwalk',
  multiReciterOrder: 'ar-then-tr', // ar-then-tr | tr-only
  prayerArea: null,
  onboardingDone: false,
  offlinePromptSeen: false,
  setupWizardVersion: 0,
  fitPageNoScroll: true,
  flipSwipe: false,
  startOnHome: true,
  plannerDays: 30
};

function migrateLegacyPrefs() {
  const out = { ...DEFAULT_PREFS };
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      Object.assign(out, saved);
      if (!saved.themePolarity) {
        if (out.theme === 'day') { out.themePolarity = 'light'; out.themeSurface = 'ivory'; }
        else if (out.theme === 'sepia') { out.themePolarity = 'light'; out.themeSurface = 'sepia'; }
        else if (out.theme === 'night') { out.themePolarity = 'dark'; out.themeSurface = 'sepia'; }
        else { out.themePolarity = 'auto'; out.themeSurface = 'sepia'; }
      }
      if (!saved.tafsirSlug) {
        if (out.translation === 'bn.bengali' || out.uiLang === 'bn') out.tafsirSlug = 'bn-tafsir-abu-bakr-zakaria';
        else if (out.translation === 'ur.jalandhry' || out.uiLang === 'ur') out.tafsirSlug = 'ur-tafseer-ibn-e-kaseer';
      }
      return out;
    }
    const oldTheme = localStorage.getItem('quran_theme');
    if (oldTheme === 'light') { out.theme = 'day'; out.themePolarity = 'light'; out.themeSurface = 'ivory'; }
    else if (oldTheme === 'dark') { out.theme = 'night'; out.themePolarity = 'dark'; out.themeSurface = 'slate'; }
    else if (oldTheme === 'sepia-light') { out.theme = 'sepia'; out.themePolarity = 'light'; out.themeSurface = 'sepia'; }
    else if (oldTheme === 'sepia-dark' || oldTheme === 'auto-sepia') { out.theme = 'auto-sepia'; out.themePolarity = 'auto'; out.themeSurface = 'sepia'; }

    const oldReciter = localStorage.getItem('quran_reciter');
    if (oldReciter) out.reciterId = oldReciter;
    const oldRate = Number(localStorage.getItem('quran_playback_rate'));
    if (oldRate >= 0.75 && oldRate <= 1.5) out.playbackRate = oldRate;
    const oldPage = Number(localStorage.getItem('quran_last_page'));
    if (oldPage >= 1 && oldPage <= 604) out.currentPage = oldPage;
    const oldSurah = Number(localStorage.getItem('quran_last_surah'));
    if (oldSurah >= 1 && oldSurah <= 114) out.currentSurah = oldSurah;

    const oldPrayer = JSON.parse(localStorage.getItem('quran_prayer_config') || 'null');
    if (oldPrayer && oldPrayer.cityName && typeof oldPrayer.lat === 'number') {
      out.prayerArea = {
        countryCode: oldPrayer.countryCode || '',
        country: oldPrayer.country || '',
        cityName: oldPrayer.cityName,
        lat: oldPrayer.lat,
        lon: oldPrayer.lon,
        tz: typeof oldPrayer.tz === 'number' ? oldPrayer.tz : 0,
        methodId: oldPrayer.methodId || 'mwl',
        asrSchool: oldPrayer.asrSchool || 'standard',
        isGps: !!oldPrayer.isGps
      };
    }
  } catch (_) {}
  return out;
}

const state = {
  prefs: migrateLegacyPrefs(),
  place: 'leaf',
  placeHistory: [],
  revealOpen: false,
  drawerOpen: false,
  drawerTab: 'index',
  marginAyah: null,
  marginExpanded: false,
  playingAyah: null,
  isAudioPlaying: false,
  audioPosition: 0,
  audioDuration: 0,
  playbackScope: 'single', // single | surah | range
  audioBarVisible: false,
  audioPhase: 'primary', // primary | secondary
  highlightedAyah: null,
  dataReady: false,
  resolvedTheme: 'sepia',
  resolvedPolarity: 'light',
  searchDraft: '',
  catalogMode: 'translations', // translations | tafsirs | reciters
  catalogReturnToSetup: false,
  setupDraft: null
};

const listeners = new Set();

export function getState() { return state; }
export function getPrefs() { return state.prefs; }

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setState(patch, reason = 'state') {
  Object.assign(state, patch);
  listeners.forEach((fn) => {
    try { fn(state, reason); } catch (e) { console.error('Store subscriber error:', e); }
  });
}

export function updatePrefs(patch, reason = 'prefs') {
  state.prefs = { ...state.prefs, ...patch };
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(state.prefs)); } catch (_) {}
  listeners.forEach((fn) => {
    try { fn(state, reason); } catch (e) { console.error('Store prefs error:', e); }
  });
}

export function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
