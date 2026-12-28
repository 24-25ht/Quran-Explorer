# v5.0 bug_fix.md

This is the companion defect ledger to `docs/v5/plan.md`. It lists every defect found in the v3.5 baseline, the root cause, and the v5.0 fix. All defect IDs (`PG-`, `RD-`, `DT-`, `S-`, `IA-`) match `docs/v5/plan.md`.

Context lock: v4.0 / Gen-4 is abandoned. The baseline is v3.5 (versionCode 25), HEAD `db649e6`. The build target is v5.0 on Gemini 4 Hydrogen (Google AI Studio).

## 0. Method and evidence base

- Static read of every UI file and the Kotlin shell (see §4 for what was read fully and what was not).
- Live check in Chromium of the shipped assets served from a temp copy at 320, 360, 390, 430 and 500px; dark, sepia-dark, light tokens; Read, Prayer, WBW, Tafsir, Search, Pages panel; and a fresh offline state (IndexedDB and localStorage cleared, `api.quran.com`, `qurancdn.com`, `aladhan.com` blocked).
- Contrast ratios computed from token hex values.
- No application files changed in the audit (`git status --porcelain` empty).
- v4.0 / Gen-4 is not in the repo or on the remote (`main` only; tags `V1.0-abandoned`, `v2.5-Aries`, `v3.5-Taurus`). There is no v5.0 Page code to audit. That absence is finding PG-01.

Severity: **Critical** = content is wrong or the core feature is absent · **High** = core reading or data flow is blocked or misleading · **Medium** = real defect with a workaround · **Low** = polish, drift, or dead code.

## 1. Critical findings

### PG-01 — v5.0 Page feature is absent (Critical)

- **Where:** whole app. Only `jumpToMushafPage` (`app.js:1004`), `renderJuzList` (`app.js:936`), `getPageAnchor` (`quran-data.js:850`), `#section-juz` (`index.html:726–756`).
- **Evidence:** grep for `Easy Read`, `Normal View`, `Tag Page`, `Waqf Guide`, `Double Frame`, `Single Frame`, `No Frame`, `Rub`, `Ruku`, swipe/touch/pointer handlers → 0 matches. Jump to Page 42 → toast "Jumping to Page 42 (Al-Baqarah 2:239)", lands in `section-read`, `hasPageView: false`. Measured 360×780: top bar 54px, bottom audio bar y 693–780, first ayah text y 718–762 (covered), 22 visible buttons before the first word.
- **Root cause:** v4.0/Gen-4 never merged; the v3.5 app is a By-Surah card feed with permanent chrome.
- **v5.0 fix:** build The Leaf and The Margin as specified in `plan.md` §2.1–2.2. Remove the old top bar, the fixed bottom audio bar, and the read action rows.
- **Gate:** G2 (0 visible controls by default; 604 pages reachable).

### DT-01 — Fabricated Quran text shown offline (Critical)

- **Where:** `generateFallbackVerse` (`quran-data.js:635–760`), used at `:935` and `:953`; `FULL_SURAHS_DATA` (`:243`) holds only 1, 112, 113, 114 and 2:255.
- **Evidence (fresh offline state):** 2:1 renders `إِنَّ ٱللَّهَ غَفُورٌ رَّحِيمٌ` / "Indeed, Allah is Forgiving and Merciful. [Al-Baqarah 1]". 2:2 renders `وَٱللَّهُ عَلِيمٌ حَكِيمٌ`. WBW correctly refuses with "not cached offline yet". 110 surahs (6,211 ayat) are served from a small pool of canned phrases as if they were Quran.
- **Root cause:** missing dataset replaced by a generator instead of an honest empty state.
- **v5.0 fix:** delete the generator and every call. Bundle authentic Arabic for all 6,236 ayat (P0). Never render text that is not sourced. Any missing script shows a truthful notice with one action.
- **Gate:** G0 (counts + zero canned-phrase grep), G2 (edge state shows notice, not text).

## 2. Complete problem ledger

| ID | Sev | Where (file : symbol / line / state) | Defect and evidence | Root cause | v5.0 fix | Phase |
|---|---|---|---|---|---|---|
| PG-02 | High | `quran-data.js:798` `getVerseLocation`, `:850` `getPageAnchor`, `SURAHS_META.page` | Page numbers wrong: 2:255 → Page 45 (Madani 42); 1:7 → 2; 2:286 → 50 (Madani 49); Page 42 opens 2:239; landmark card says 2:253 | Linear interpolation between surah starts; no 604-page map | Real page map from source; use it for label, jumps, landmarks | P0 |
| PG-03 | High | `.bottom-audio-bar` (`styles.css:2216–2233`), fixed, z-index 980 | Always visible on every section; covers first ayah at 360×780 and prayer rows until end; no hide option | Chrome is permanent overlay | No bar in Leaf; Listen lives in reveal; no fixed elements except page mark | P2 |
| PG-04 | High | `.read-actions-bar` (`styles.css:908`), `#section-read` (`index.html:517–553`), `.bismillah` (`styles.css:1629`) | 113px button grid + 309–380px header card + 112–130px banner before verse 1; 22 controls first viewport | Actions and banner placed above the text | Leaf starts with the page; actions only in reveal and Margin | P2 |
| RD-01 | High | `styles.css:179` (`html`) + `:183–215` (`body`) | Content starts at 108px under a 54px bar (54px dead band); landscape 2×46 | `padding-top` set on both `html` and `body` | One owner for top spacing; Leaf uses safe area + page padding only | P1 |
| RD-02 | High | `.verse-header` `:1460` (`nowrap`), `.verse-title-text` `:1495` | Title width 34px at 320 and 74px at 360 vs 91px needed; all 286 Al-Baqarah titles clipped; Home tile titles clipped at 320 | Six 29–31px action buttons take 189px | No per-ayah headers; Leaf has no titles; Contents rows wrap freely | P2 |
| RD-03 | High | `.verse-action-btn` `:1511`, top bar and audio bar buttons | 16 visible Read controls, all 29–40px; minimum 29px | Fixed px sizes | 44dp minimum everywhere (G7) | P1/P2 |
| RD-04 | High | `.top-search-box` `:315–350` | Search text area 21px at 320, 53px at 360; logo hidden ≤390 | Search box squeezed in flex row | Search is a full screen with its own field | P6 |
| RD-05 | Medium | `loadSurah` (`app.js:1014–1166`), banner rule `surahNum !== 9` | Al-Fatihah shows Basmalah twice (banner + 1:1 text) | Banner rule ignores Surah 1 | Suppress banner in Surah 1 (1:1 is the Basmalah) | P2 |
| RD-06 | High | `loadSurah` `:1021`, `:1147`, hydration callback `:1161`; `refreshTajweedSensitiveViews` | Any setting change rebuilds all verses and smooth-scrolls back to `currentVerse`; open drawers close; hydration re-render can move the reader mid-scroll | Full innerHTML rebuild + unconditional re-centre | Re-style via CSS variables; render only the current page; never scroll on setting change; hydration never moves position | P2 |
| RD-07 | High | Tajweed rules `styles.css ~2934–2990`, tokens `:55–100` | Fails 4.5:1 on Light/Sepia: ghunnah 2.80/2.58, lam 1.92/1.76, idgham 2.49/2.29, qalqalah 3.76/3.46, madd 3.68/3.38, ikhfa 3.96/3.64; advanced madd-oblig 2.54, idgham-ghunnah 2.26 on light; madd-necessary 3.46 on dark | One fixed palette for all themes | Per-theme tajweed palette; contrast test in gate | P1 |
| RD-08 | Medium | `styles.css:2223–2224` | `backdrop-filter: blur(14px)` still shipped; v2.4 notes say removed | CSS not updated with release note | Remove blur (already banned); bar removed anyway | P2 |
| RD-09 | Medium | `.verse-container` `:1441`; 286 cards; no `content-visibility` | Al-Baqarah page is 96,531px at 500px; all cards built at once; FPS not measured | No virtualization, claim absent in code | Page mode renders one leaf (one page) at a time; Surah mode renders in page chunks | P2 |
| RD-10 | Medium | `styles.css` (0 reduced-motion rules); `app.js:1147, 1402, 2828` | Smooth scroll ignores reduced motion; menus snap (1 transition in 3,124 lines) | No motion system | Motion tokens; reduced-motion gate for CSS and JS | P1/P2 |
| RD-11 | Medium | 38 `font-size` rules below 0.76rem (e.g. `.loc-meta-text`, audio time) | Labels at 10.9–11.5px | No type floor | 12px floor; 14px minimum for reading text | P1 |
| RD-12 | Low | `app.js:841` `in-read-section` | Class toggled; no CSS uses it | Leftover | Delete | P7 |
| RD-13 | Low | `styles.css:2225` `var(--gold-border, …)` | Token undefined; fallback only | Token drift | Remove; tokens only from `tokens.css` | P1 |
| RD-14 | Low | `.bottom-audio-bar` shadow, `.btn-danger` #FFF, `.quick-switch-btn::after` #FFF, `.audio-prompt-overlay` rgba(4,8,12,.86), `.bismillah` gradients | Hardcoded colors leak dark values into light themes | Hardcoded values | All colors from tokens; grep gate | P1 |
| RD-15 | Low | z-index 970–3200; top bar 56/54/46; bottom pad 104/124/72 | Overlap risk (toast 3200 over prompt 2700 over drawer 2500); no scale | No layout tokens | 6-step z-index list; safe-area vars; no bar-height constants | P1 |
| RD-16 | Low | `.quran-audio-toast` `styles.css:2873` | Toast sits over the Read header and hides its title | Positioned under the top bar | Toast above the sheet, bottom-anchored, 4s, one at a time | P1 |
| DT-02 | High | `search` in `quran-data.js` (~968–1148; sample verses ~1127–1141) | "mercy" offline → "No Surahs or Ayahs matched". Surah-name match injects 3 canned fallback verses as ayahs | Search reads only bundled data | Full-text search on bundled text + translation; no injection | P0/P6 |
| DT-03 | High | Home hero, Settings storage, README ("All 114 Surahs, 6,236 Ayahs … 100% offline") | Claims false for text, search, translations, WBW and audio. Bundled audio: Al-Fatihah per-ayah (29 files) + 112/113/114; WBW audio 183 files for 1 and 108–114 | Claims written for a bundle not shipped | Make claims match bundle; show download status in Library | P0/P4/P7 |
| DT-04 | Medium | `normalizeApiVerse` `quran-audio-downloads.js:1948, 1968`; API URLs `:2016, :2060` (`translations=20`) | Only English hydrated; Bengali (default) and Urdu/French missing for most surahs | Single translation ID requested | Bundle English + Bangla; deliver chosen translation from `verses` store | P0 |
| DT-05 | Medium | `getTafsir` `quran-data.js:956–966` | "Ibn Kathir" 135-char invented summary; Jalalayn 215; Saadi 289; labelled `[Tafsir …]` | Template text under real names | Remove built-in synthetic tafsir; real editions only | P3 |
| DT-06 | Low | `OfflineAudioEngine` `quran-data.js:1154–1377`, export `:1690` | Unused Web Audio melody generator exported as "Quranic recitation" | Dead legacy code | Delete file section; keep only real recitation | P4/P7 |
| DT-07 | Low | About link `AbdullahKarim/Quran-Explorer`; README "Build 24" vs gradle 25; root screenshots v3.3; release notes cite `content-visibility` and removed blur | Docs, links, screenshots disagree with build | No single source of truth | One version source; rewrite docs and screenshots | P7 |
| S-01 | High | `downloadEdition` `quran-audio-downloads.js:1752–1815` (`state:'downloading'` saved at `:1767, :1808`), `pauseDownload` `:1872`, `renderTafsirList` `app.js:2561+` | After app death mid-download, UI shows "Downloading X/114" with only Pause; Pause does nothing (no job in `activeDownloads`) | Saved transient state trusted at render | Persist jobs; on boot `running → paused` with working Resume; buttons reflect real capabilities | P3/P4 |
| S-02 | Medium | `downloadEdition` loop head `:1779` | Pause waits for current surah fetch; says "Pausing…" | Check only at surah boundary | Abort in-flight request via AbortController | P3 |
| S-03 | Medium | `getRegion` `quran-data.js:1494–1496` (falls back to `PRAYER_REGIONS[0]` = BD); `onNativeLocationResult` `app.js:1706–1751` | Dubai GPS (AE): config country AE, city list only "Dubai", changing city does nothing, method Qatar Umm al-Qura | Limited country catalog; unknown code → BD | Every country maps to a preset; keep GPS place label; city list built from selected country; no BD fallback | P5 |
| S-04 | Medium | `renderQatarPrayers` `app.js:1790–1899` | Next-prayer banner can show Sunrise | Sunrise in the same rows array | Keep Sunrise as a muted tick; next-prayer iterates prayers only | P5 |
| S-05 | Medium | `app.js:1904, 1926`; dashboard `:270, :293, :298` `toISOString().slice(0,10)` | Day key is UTC; Dhaka (UTC+6) flips at 6:00 AM; 5:20 Fajr logs to previous day | UTC date as local date | Local calendar key; test at 23:59 and 05:30 Asia/Dhaka | P5 |
| S-06 | Low | `setInterval` `app.js:1894` | 30s timer not cleared on leaving Prayer | Lifecycle leak | One timer, cleared on leave | P5 |
| S-07 | Low | `#prayerMiniSettingsPanel` open by default when unconfigured | At 390px panel 596px tall; timetable below fold; "Preview Mode" shows Dhaka/IFB before choice | Setup expanded by default; fake preview | No times before area set; location sheet from prompt | P5 |
| S-08 | Low | Bundled audio (`assets/audio/`, `assets/audio/wbw/`) | Offline audio only for 1, 112–114 (per-ayah) and 1, 108–114 (WBW) | Small bundle | Show real coverage in Library; bundle 112–114 etc. as data allows; everything else downloads | P4 |
| IA-01 | High | `index.html`: 15 sections; `showSection` `app.js:827` | 15 flat sections; reading requires Home → Start Reading; controls split across pages; no clear hierarchy | Feature accumulation without IA | 4 places + Margin; Contents drawer; Leaf is home | P1 |

## 3. Risks and edge cases introduced by the fixes

| Risk | Trigger | Guard |
|---|---|---|
| Page does not fit | Very long ayah (2:282), 320×568, 130% text zoom, landscape | Fit steps to 22px floor, then vertical scroll inside the leaf; page mark pinned; test in G2/G7 |
| Arabic diacritics clip | Line-height too tight for Uthmani marks | Line-height 1.9 + block padding; visual check with loaded fonts in G2/G7 (not verified in the old audit) |
| Swipe fights vertical scroll | Diagonal drag in Surah mode | Axis lock at 12px with 1.2× ratio; horizontal swipe live only at surah end |
| Android back gesture vs page turn | Edge swipe | Page turn by screen thirds only; system edge stays free |
| Bigger APK | Bundled text + translations | Budget ≤ 12 MB assets; measure in G0; move IndoPak/Urdu/WBW to downloads if over |
| Data errors in bundle | Wrong counts, missing ayah, wrong page | G0 test fails the build; checksums in `meta.json` |
| DB migration loses data | Upgrade from v3.5 (DB v6) | New DB name or versioned upgrade; never drop user stores; export JSON button |
| Download job stuck | OS kills WebView | Persisted `downloadJobs`; boot reconciliation to `paused`; Resume works; single-flight per key |
| Storage quota exceeded | Large recitation downloads | Check quota before job; clear message; per-item delete; storage view |
| Unsupported country stays unsupported | GPS in new country | Map every country to a preset; show place + preset name; manual pick always available |
| Friday/Thursday rollover, DST | Tracker and countdown | Local-date keys; DST-safe countdown by timestamps; tests around midnight |
| Urdu RTL breaks layout | Mirrored drawer/sheets | Logical properties (`margin-inline`, `inset-inline`); visual check in G7 |
| Fake prayer times on first run | Unconfigured state | No times shown before area set |
| Web fonts fail to load (as in audit browser) | Offline/asset path error | Fonts are bundled files; preload; gate checks `document.fonts.check` for each needed face and fails if false |
| Reveal intercepts taps while hidden | Stale `opacity:0` layer | `visibility` + `pointer-events` + `aria-hidden` gate; DOM test in G2 |
| Toast hides controls | 50-toast over sheets | Bottom-anchored, dismissible, one at a time |

## 4. Traceability and coverage

### Bug → phase → gate

| Bug | Phase | Gate |
|---|---|---|
| PG-01, PG-02, PG-03, PG-04, RD-02, RD-05, RD-06, RD-08, RD-09 | P2 | G2 |
| DT-01, DT-02 (data), DT-04 | P0 | G0, G6 |
| DT-02 (UI), DT-07 (About/docs) | P6/P7 | G6, G9 |
| DT-03 | P0, P4, P7 | G0, G4, G9 |
| DT-05, S-01, S-02 | P3 | G3, G4 |
| S-03, S-04, S-05, S-06, S-07 | P5 | G5 |
| RD-01, RD-03, RD-07, RD-10, RD-11, RD-13, RD-14, RD-15, RD-16, IA-01 | P1 | G1, G7 |
| RD-12, DT-06, S-08 | P4/P7 | G4, G9 |

### Unchecked-pixel disclosure

**Checked live:** Chromium desktop engine at 320, 360×780, 390×800/844, 430×800, 500×551, 500×900; sections Home, Read (Al-Baqarah), Search, Juz/Pages, Prayer (preview and GPS injection for Dubai), Word-by-Word, Tafsir; fresh offline state (IndexedDB + localStorage cleared, APIs blocked); dark and sepia-dark computed styles; light values by CSS and computed contrast.

**Not checked, and why it matters:**

1. **Real Android WebView on a device or emulator.** No device in this environment. Insets, cutouts, gesture navigation, system back, and WebView font shaping come from code reading only. G8 covers this.
2. **Font rendering.** Webfonts failed to load in the preview browser. Arabic shaping, harakat/waqf clipping, and baseline alignment were not seen. All width and clipping numbers are from fallback fonts. G2/G7 must re-measure with fonts loaded.
3. **Audio playback, MediaSession, notification, foreground service, background behavior.** Not run. `MediaPlaybackService.kt` was read fully; behavior is untested.
4. **Downloads end to end** (audio, tafsir, pause/resume, delete, storage totals). S-01/S-02 come from code reading.
5. **Full network hydration at scale** and behavior during slow or cut connections.
6. **Widths above 500px**, tablets, landscape, foldables; 320px inside real WebView.
7. **Surah 9, Juz/Hizb tabs, bookmarks, dashboard, settings, release-notes screens** by live interaction; only code-read or by screenshot.
8. **Prayer tracker over a day boundary; India and Indonesia presets live.** Data checked by code only.
9. **Accessibility:** TalkBack, keyboard focus inside WebView, text zoom, reduced motion (no implementation existed).
10. **Performance:** no FPS, memory, or cold-start numbers.
11. **Deterministic design scan (`npx impeccable`)** not run: it needs dependency installation, which the audit-only gate forbids.
12. **Reference screenshots of v5.0.** None exist in the repo or the chat. The audit compared against the written standard, not an image.

**Files read fully:** `index.html`, `styles.css`, `app.js`, `MainActivity.kt`, `MediaPlaybackService.kt`, `ui/theme/*.kt`, `res/values/themes.xml`, `colors.xml`, `AndroidManifest.xml`, `app/build.gradle.kts`, `README.md`, `RELEASE_NOTES.md`, `sw.js`, `manifest.json`, `ExampleRobolectricTest.kt`.
**Partially read:** `quran-data.js` lines 133–634 (data arrays) skimmed by grep; `quran-audio-downloads.js` lines 1420–1610 not read.
**Not opened:** `res/values/strings.xml`, drawable XMLs, font binaries, MP3 binaries, gradle wrapper.
**False positive noted:** Quick Settings at 320px showed `x: -5px` only because the desktop preview has a 15px scrollbar with `100vw`. Android WebView has no scrollbar. Not a defect.
