# v5.0 Build Spec — plan.md

This spec lives in `docs/v5/plan.md`. Its companion defect ledger lives in `docs/v5/bug_fix.md`. Both files are on `main` of `24-25ht/Quran-Explorer`. Context lock: v4.0 / Gen-4 stays abandoned. The baseline is v3.5 (Build 25). The build target is **Gemini 4 Hydrogen in Google AI Studio**.

---

# plan.md

## 0. Context and build target

| Item | Decision |
|---|---|
| Baseline | This repo, v3.5, versionCode 25, branch `freebuff/bc892274b73753725954d7ee`, HEAD `db649e6`. |
| Abandoned | v4.0 / Gen-4. Do not look for it. Do not revive it. |
| Build agent | Gemini 4 Hydrogen (Google AI Studio). |
| Release | v5.0, versionCode 26, versionName `5.0`. |
| Delivery form | Zero-dependency web app (HTML + CSS + ES modules + IndexedDB) in `app/src/main/assets/`, loaded by the existing Kotlin WebView shell through `WebViewAssetLoader` (`/assets/` and `/res/`). |
| Native shell | Keep `MainActivity.kt` bridges: `AndroidThemeBridge`, `AndroidLocationBridge`, `AndroidMediaBridge`, `window.onNativeLocationResult`, `window.onNativeMediaAction`, `window.onNativeMediaSeek`, `window.handleAndroidBack`. Keep `MediaPlaybackService`. |
| Hard rule | The app must never show false content. It must never show a control it cannot honor. It must never claim a feature that a test does not prove. |

All defect IDs (`PG-`, `RD-`, `DT-`, `S-`, `IA-`) refer to `bug_fix.md`.

## 1. The v5.0 design: "The Leaf and the Margin"

The product has three places and one sheet:

1. **The Leaf** — the Mushaf page. One 604-page Madani page fills the screen. No chrome. Ever, unless the reader asks.
2. **The Margin** — the study sheet. It opens over the same page, holds tafsir, word-by-word, translation and actions, and never moves the reader's place.
3. **The Ledger** — the prayer screen. It reads like a prayer journal, not a dashboard.
4. **Contents** — the book-style index drawer.

Everything else (Search, Library, Settings, About) is a quiet room inside this world.

### 1.1 Anti-cliché contract (hard bans)

Banned in all v5.0 UI:

- Rounded cards as a layout system. No identical card grids. No "hero metric" blocks.
- Emerald-to-gold gradient washes. No gradient text. No glassmorphism. No `backdrop-filter`.
- Tracked-out ALL-CAPS eyebrow labels. Mid-dot meta chains. Pill bar strips used as decoration.
- Emoji as icons. Mixed icon families. Filled multicolor icons. Use one hairline icon set drawn or chosen once (1.75px stroke, round caps).
- Drop shadows other than one soft shadow under the Margin sheet. No glows. No neon.
- Placeholder or filler copy. No "coming soon". No fake counters.
- Filler animations. No stagger-in on every screen. No hover bounce. No 3D effects.
- Tracked uppercase section labels, numbered step markers, and "+" badges.

Trust test for every screen: "If someone said a model made this, would they believe it?" The answer must be no, because the screen looks like a mushaf and a ledger, not a template.

### 1.2 Three signatures (spend boldness here only)

1. **The Leaf.** Full-bleed paper, Uthmanic script, a drawn Surah cartouche, vermilion ayah rosettes with the number inside, margin marks for juz / hizb / rub, and one small page mark in the outer corner. The page turns with direct finger tracking.
2. **The Margin.** Long-press or double-tap an ayah. A warm paper sheet rises from the bottom, the page stays put behind it. Word-by-word rows are ruled like a gloss. Tafsir reads inline below. The sheet expands by drag.
3. **The Now Thread.** On the prayer screen, a single vertical day line from Fajr to Isha. A thin live thread marks the present moment. The next prayer takes the accent color. Sunrise is a muted tick, not a prayer.

### 1.3 Information architecture — old sections to new places

| v3.5 section (`index.html`) | v5.0 home |
|---|---|
| `#section-home` | First-run onboarding, then The Leaf at the last read page (default Page 1). |
| `#section-read`, `#section-surahs`, `#section-juz`, `#section-tajweed-guide` | The Leaf (by page) and Surah mode (scroll). The Juz/Hizb/Rub index moves into Contents. The tajweed guide moves into Settings → Reading → Tajweed legend. |
| `#section-wordbyword`, `#section-tafsir`, `#section-bookmarks` | The Margin (study sheet) and its lists. Bookmarks and reading history live in Contents. |
| `#section-search` | Search (full screen, opened from the Leaf reveal and from the running head). |
| `#section-qatar-prayers`, `#section-prayers`, `#section-dashboard` | The Ledger (one prayer screen + tracker; the dashboard's streak becomes the tracker's 7-day dots). |
| `#section-downloads` | Library. |
| `#section-settings` | Settings. |
| `#section-releases`, `#section-about` | Settings → About & release notes. |
| Drawer + top bar + fixed `.bottom-audio-bar` | Removed. Replaced by the Contents drawer and the Leaf reveal layer. |

Top-level places: **Leaf**, **Listen**, **Prayer**, **Library**, **Contents** (drawer). A slim running head (one line, 44dp tall) shows the place name and one or two actions on Listen / Prayer / Library / Settings. The Leaf has **no running head**.

### 1.4 Token contract (single file `css/tokens.css`; no hex outside it)

| Token | Day Leaf | Sepia Leaf | Night Leaf |
|---|---|---|---|
| `--paper` | `#F6F0E4` | `#E9DFC9` | `#12100D` |
| `--paper-raised` | `#FCF8F0` | `#F1E8D6` | `#1C1814` |
| `--ink` | `#1B1815` | `#2A2117` | `#EEE5D4` |
| `--ink-muted` | `#6A6052` | `#6B5A42` | `#9E927E` |
| `--rule` | `#D8CCB7` | `#C8B693` | `#2E2820` |
| `--accent` (ayah numeral, rub mark, active state) | `#A23B28` | `#8E3A22` | `#D98D73` |
| `--gold` (cartouche hairline only, never text) | `#8A6A2E` | `#7A5A22` | `#C9A45B` |

Also required in the same file:

- **Tajweed palette per theme.** Six core classes (ghunnah, ikhfa, idgham, qalqalah, madd, lam shamsiyah) plus advanced classes. Every color must reach ≥ 4.5:1 on its theme's `--paper`. The gate test computes every pair. No fixed color set is shared across themes.
- **Layout:** spacing scale 4 / 8 / 12 / 16 / 24 / 32 / 48. Radius: page 0, sheets 20px top only, inputs 10px. Hairline 1px.
- **Z-index (only these):** leaf 0, page mark 10, reveal 20, sheet scrim 30, sheet 31, dialog 40, toast 50.
- **Motion:** `--dur-press 120ms`, `--dur-reveal-in 180ms`, `--dur-reveal-out 140ms`, `--dur-sheet 220ms`, `--dur-turn 240ms`, `--ease-out cubic-bezier(0.22, 1, 0.36, 1)`.
- **Safe area:** `--safe-top`, `--safe-right`, `--safe-bottom`, `--safe-left` set by the native shell. No hardcoded top-bar heights anywhere.
- **Type scale:** page Arabic 22–34px (leading 1.9), translation 16px/1.65 serif, body 16px, secondary 14px, meta floor 12px. Nothing under 12px.

### 1.5 Typefaces (all OFL; ship as local files)

| Role | Face |
|---|---|
| Leaf Arabic | Uthmanic Hafs (KFGQPC) |
| Cartouche, ornaments | Amiri |
| UI Latin | IBM Plex Sans |
| Translation body | Source Serif 4 |
| Bangla | Noto Serif Bengali |
| Urdu | Noto Nastaliq Urdu |

Preload only the faces the first page needs. No font swap after the first paint of the Leaf.

## 2. Feature specifications

### 2.1 The Leaf (core)

**Data.** `pages.json` holds 604 pages from a real Madani page map. Each entry: `page`, `juz`, `hizb`, `rub`, `starts` (surahs that begin on this page), `ayahs` (first and last `surah:ayah`, plus the list). Every ayah knows its page. `pageOf(2,255) = 42`.

**Render.** One RTL text block. Inline ayah rosettes (drawn SVG) at the end of each ayah. Sajdah mark where the source marks one. No per-ayah headers, badges, translation cards, or action buttons.

**Furniture.**
- Top center: Surah cartouche only when a surah starts on the page. It shows the Arabic name, Latin name, revelation place, and ayah count.
- Basmalah: shown once after the cartouche, except in Surah 9. In Surah 1, the 1:1 ayah is the Basmalah, so the banner is suppressed.
- Margin marks: small ornament at the outer margin when a juz, hizb, or rub begins on the page. Same place a printed mushaf puts it.
- Page mark: `42` in 12px tabular numerals at the outer bottom corner, inside the safe area. No pill, no border.
- Translation is **off** in the Leaf by default. It is available in Surah mode and in the Margin.

**Fit.** Page padding `clamp(18px, 6vw, 34px)` side and `clamp(14px, 3vh, 26px)` block, plus safe insets. Fit steps: start at the user's Arabic size (default 28px). If content overflows, step down 0.93, 0.87, 0.82, 0.78 (floor 22px). Only below the floor does the Leaf scroll vertically (scrollbar hidden). The page mark stays pinned. On tablets, paper fills the screen and the text column caps at 640px.

**Invisible chrome.** In Leaf mode the default state contains **zero visible controls**. The reveal layer is `visibility: hidden`, `pointer-events: none`, and `aria-hidden="true"` until opened. No audio bar exists in the Leaf. No progress line.

**Reveal.** Tap the center 44% to open. The reveal has two hairline strips: top (Contents, surah + `42 / 604`, study toggle, more) and bottom (Listen, Translation, Appearance, Search, Bookmarks), each action 44dp with a short label. It auto-hides after 3s idle, on any page turn, or on tap outside. Tapping the Leaf while reveal is open closes reveal and does not turn the page. Reveal motion: fade, 180ms in, 140ms out.

**Gestures.**
- Horizontal drag starts only if `|dx| > 12px` and `|dx| > 1.2 × |dy|`. Direct tracking via `transform`. Edge resistance at Page 1 and Page 604. Commit at 22% width or 0.35px/ms → 240ms animation to the next/prev leaf. Cancel → 200ms snap back.
- Direction follows the RTL mushaf: swipe left (or tap left third) goes to the next page; right goes back.
- Vertical drag does nothing in Leaf mode unless the page is in scroll-overflow state.
- Android system back gesture: keep edge swipe for system back. Page turns use screen thirds only. No gesture conflict.
- `prefers-reduced-motion: reduce` → switches become instant cuts or 120ms fades. Drag tracking stays direct (it is the finger, not animation).

**Audio inside the Leaf.** When the ayah is playing, apply a paper wash to that ayah's line group and fill its rosette with `--accent`. On ayah end, turn the page if the next ayah is on the next page; scroll into view in Surah mode. Audio controls live in reveal (auto-open once when playback starts, then hide after 3s, leaving only the wash).

**Surah mode.** Switchable from reveal ("More" → Reading mode) and Settings. Vertical scroll. Each page is a leaf section with a 20px paper gap, hairline, and the page mark. Cross-surah: a quiet end-card ("Next: Āl ʿImrān →") that scrolls in at the surah end; horizontal swipe is live only when the scroll is at the very end of the surah. Audio and study work the same as Leaf mode.

**Edge states.** Page 1 has no previous; Page 604 has no next. Surah 9 shows no Basmalah. Surah 1 shows no duplicate. If a script is not downloaded (IndoPak) → an inline notice on the page with one action ("Download IndoPak script in Library"). No fallback text, ever.

### 2.2 The Margin (study sheet)

- Open: double-tap or long-press an ayah. Opens at 58% height; drag handle expands to 92%. Scrim is paper-colored, no blur. The Leaf position never changes.
- Content, in order: ayah reference (`Al-Baqarah · 255 · Page 42`), Arabic line, translation in the chosen language, Listen (ayah), word-by-word ruled rows (each row: Arabic word, transliteration, gloss; tap row = play word; "Play all words" button), Tafsir block (edition switch between downloaded editions; honest empty state with "Open Library to download an edition"), actions (Bookmark, Copy ayah + translation, Share).
- States: loading a word audio file shows a 1px inline progress under the row; errors show "Not downloaded. Download in Library." No silent failures.
- Sheet close: swipe down, tap scrim, or back. Focus returns to the ayah.

### 2.3 Listen

- Reciter chooser (existing catalog, one row per reciter with Arabic/Latin name and style).
- Continuous ayah-by-ayah playback for the current surah from the current ayah. Repeat: off, 1×, 3×, 5×, loop ayah, loop range (for memorization: mark A/B on the Leaf reveal or in Listen).
- Speed 0.75 / 1.0 / 1.25 / 1.5. Background notification through the existing `AndroidMediaBridge` → `MediaPlaybackService` (already built; verify, do not rebuild).
- Bundled offline audio: Al-Fatihah and 112–114 per-ayah (as today). All else is downloaded by surah, range, or "all". Each download has a durable job (`downloadJobs` store): queued / running / paused / failed / done, with bytes and retry.
- Word-by-word audio: bundled for 1 and 108–114. Other surahs fetch per word on demand and cache the blob.

### 2.4 Library

Ruled list, no cards. Sections:

1. **Text** — Arabic (bundled), Page map (bundled), English + Bangla translations (bundled), IndoPak script (download), Urdu translation (download), Word-by-word gloss (download).
2. **Recitations** — per reciter: downloaded count, size, manage.
3. **Tafsir** — real editions only. Status: not downloaded / downloading X/114 / paused / done. Buttons reflect real capability (Pause only when a live job exists). Delete removes chapters.
4. **Storage** — used by category, free space, "Clear cache" keeps user data.

Rule: a job state survives app death. On boot, any job marked `running` becomes `paused` with a working Resume.

### 2.5 Prayer — The Ledger

- **Before the area is set:** no times are shown. The screen shows a calm prompt ("Set your area to see today's prayer times") and a button. No "Preview Mode" with Dhaka times.
- **Set area sheet:** "Use my area" (temporary single GPS lookup; copy: "Used once to find your city. It is not saved or tracked."), or country → city list. Every country maps to a preset; no silent Bangladesh fallback. For a GPS place outside the catalog, keep the place name and pick the nearest preset method, named in plain words.
- **Ledger view:** location + method + Asr line, one change action. The Now Thread timeline: Fajr, Dhuhr, Asr, Maghrib, Isha as moments; Sunrise as a muted tick between Fajr and Dhuhr. Next prayer gets `--accent` and "in 4h 15m". Rows: name, Arabic name, time, state. "Check online" lives under "More", shows the source and the last check time. Offline calculation is the default.
- **Method and Asr:** each preset shows its source name. Asr toggle has one plain line: Hanafi (later) or Standard (earlier).
- **Tracker:** "Today's prayers" with five tick rows (tap to log/unlog). Date key is the local calendar day. Last 7 days shown as seven small marks. No confetti.
- **Refresh:** one timer, cleared when the screen leaves. Countdown ticks every second only while the Ledger is on screen.

### 2.6 Search

- Full-screen field with a single underline. Searches all 6,236 ayat in Arabic (diacritics, hamza/alef forms, ta marbuta and tatweel normalized) and in the chosen translation. Also matches surah names and `surah:ayah` keys.
- Results: ruled list, ayah snippet with the matched word marked, surah name, page number. Tap → opens the Leaf at that page and highlights the ayah for 2s.
- Empty state gives three real examples ("mercy", "2:255", "Al-Baqarah").
- Offline: complete, because the text is bundled. No live-search dead ends.

### 2.7 Contents, Settings, About

- **Contents:** book-style index drawer. Top: Continue reading (last page), Listen, Prayer, Library, Search. Then Juz list (30), Surah list (114), Bookmarks, Reading history, Settings, About. Ruled rows, no cards.
- **Settings:** Appearance (theme, Arabic script, Arabic size stepper with live sample line, Tajweed on/off + legend, Translation language, Show translation in Surah mode), Reading (default mode), Audio (reciter, speed, repeat), Language (English / বাংলা / اردو), Library link, About.
- **About:** version `5.0 (Build 26)`, data sources and licenses (text, translations, tafsir, fonts), release notes current to 5.0, one line per feature that matches what tests prove.
- **Release notes screen:** in-app, plain language, no claims not shipped.

### 2.8 Onboarding (once)

One sheet, three panels, each skippable:

1. Theme — three live mini leaves (Day / Sepia / Night). Tap previews the whole app.
2. Translation — Bangla, English, Urdu (default by region: BD/IN → Bangla).
3. Area — Use my area / Choose / Skip.

Then the Leaf opens at Page 1. No tutorial carousel. No permission prompt at launch.

### 2.9 Language and direction

- UI languages: English, Bangla, Urdu. Urdu switches layout to RTL and mirrors the drawer and sheets. The Leaf stays RTL in every language.
- All strings live in `i18n/{en,bn,ur}.json`. No hardcoded copy in JS/HTML.
- Numerals: Latin digits in English UI; Bangla digits in Bangla UI for counts; ayah numerals follow the mushaf rosette.

### 2.10 Accessibility, performance, security

- Touch targets ≥ 44×44dp. Focus ring 2px `--accent` offset 2px on every control. All icon buttons have `aria-label`.
- Contrast: every text pair ≥ 4.5:1 in all three themes and all tajweed classes. Gate test computes this.
- Reduced motion honored in CSS and JS (no smooth scroll). No animation without user action, except the reveal and page turn.
- Performance budgets: first Leaf paint ≤ 1.5s on a mid-range phone; page turn ≤ 250ms; no layout shift after first paint; 60fps target on page drag; no blur filters; no full-surah innerHTML rebuild on any setting change (re-style via CSS variables; re-render only the current page).
- Text zoom up to 130% must not clip or overlap.
- Security: no remote code. Network is only for data and audio fetch. No analytics. No third-party scripts. Coarse location only, never stored.

## 3. Data foundation

### 3.1 Sources (frozen at build time; record source and license in About)

| Data | Source | Check |
|---|---|---|
| Arabic Uthmani text | quran.com / Quran Foundation API v4 (or Tanzil Uthmani) | 6,236 ayat, 114 surahs |
| 604-page map + juz/hizb/rub/sajdah marks | quran.com API v4 pages endpoint | `pageOf(2,255)=42`; contiguous pages; counts 30 / 60 / 240 / 15 |
| English translation | Sahih International (via quran.com) | 6,236 entries |
| Bangla translation | Dr. Abu Bakr Zakaria (via quran.com) | 6,236 entries |
| Tafsir | spa5k/tafsir_api catalog (real texts) | 114 chapters per edition |
| Word-by-word | quran.com API v4 words | word count per ayah > 0 |
| Audio | Existing `RECITERS` sources | 0 silent files; sizes recorded |

No synthetic text. If a verse is not in storage and cannot be fetched, the UI shows a truthful empty state.

### 3.2 Storage map

| Store | Contents | Persistence |
|---|---|---|
| `verses` | key `surah:ayah`, scripts, page, juz, hizb, rub, sajdah, translations | IndexedDB, seeded from bundled JSON at first run |
| `pages` | 1–604, furniture and ranges | IndexedDB (or bundled JSON loaded to memory) |
| `words` | key `surah:ayah` | IndexedDB (downloaded) |
| `tafsirEditions`, `tafsirChapters` | by slug, `${slug}:${surah}` | IndexedDB |
| `audioAyah`, `audioWord`, `audioSurah` | blobs + size + reciter/surah | IndexedDB |
| `downloadJobs` | id, kind, key, state, done, total, bytes | IndexedDB |
| `bookmarks`, `readingLog`, `prayerLog` | user data | IndexedDB; exportable as JSON (one button) |
| Preferences | theme, mode, size, script, languages, reciter, speed, location, onboarding flag | localStorage (small values only) |

Tripwires: DB version bump with migration; never delete user stores on upgrade; settings reset never touches bookmarks or logs.

## 4. Module map

```
app/src/main/assets/
  index.html                 (one shell; no inline styles; no inline handlers)
  css/tokens.css             (only file with hex values)
  css/base.css               (reset, type, focus, i18n fonts)
  css/shell.css              (running head, contents drawer, empty states)
  css/leaf.css               (page leaf, cartouche, rosettes, reveal)
  css/margin.css             (study sheet)
  css/ledger.css             (prayer ledger)
  css/library-search.css
  js/main.js                 (boot, onboarding gate)
  js/store.js                (single state store, subscribe/dispatch)
  js/db.js                   (IndexedDB wrapper, migrations, jobs)
  js/router.js               (places, history, Android back)
  js/i18n.js                 (strings, direction)
  js/bridge.js               (native bridges, insets → CSS vars, theme)
  js/leaf.js                 (render page, fit, turn, audio wash)
  js/leaf-gestures.js        (drag/tap/turn physics; reduced-motion)
  js/margin.js               (study sheet)
  js/search.js               (normalizer + index)
  js/listen.js               (player, repeat, range)
  js/downloads.js            (durable job queue)
  js/ledger.js               (prayer calc wiring, tracker, location)
  js/library.js  js/settings.js  js/contents.js  js/onboarding.js
  data/quran-uthmani.json    data/translations-en.json  data/translations-bn.json
  data/pages.json            data/meta.json (counts, checksums, sources)
  i18n/en.json  i18n/bn.json  i18n/ur.json
  res/fonts/*.woff2
```

Sizing rule: no JS file over 400 lines. No inline `onclick`. No global functions except the native callback names the shell already calls. Keep `window.handleAndroidBack`, `window.onNativeLocationResult`, `window.onNativeMediaAction`, `window.onNativeMediaSeek`.

## 5. Native shell delta (Kotlin)

1. Make the WebView truly edge-to-edge: remove the Compose `.statusBarsPadding()` / `.navigationBarsPadding()` wrapper and pass insets via `ViewCompat.setOnApplyWindowInsetsListener` → `window.__setInsets({top,right,bottom,left})` (CSS pixels). HTML owns all safe area math.
2. `AndroidThemeBridge.setSystemTheme(mode)` also sets the WebView background to the theme's paper color and system bar icon contrast. This kills the splash flash.
3. Keep the Compose splash, but reveal only when `onPageFinished` fires and the page posts `window.__ready()`. Cap at 1.5s.
4. Back order in `handleAndroidBack`: close toast/prompt → close Margin sheet → close reveal → close Contents → previous place → false (exit).
5. Version: `versionCode 26`, `versionName "5.0"`. Update README, RELEASE_NOTES, and screenshots to match.
6. Keep `MediaPlaybackService` as is. Verify it, do not rewrite it.

## 6. Execution phases (driven in Gemini 4 Hydrogen, one checkpoint per prompt)

Each phase ends with a working app and a green gate. Do not start the next phase until its gate passes.

| Phase | Build | Closes | Gate |
|---|---|---|---|
| **P0 — Truth foundation** | Freeze data files with a build script. Bundled Arabic, page map, English + Bangla translations, meta counts. Data-integrity JUnit test on assets. | DT-01, DT-02, DT-03, DT-04 | G0 |
| **P1 — Shell and identity** | Tokens, fonts, i18n files, router, store, Contents drawer, running head, base controls, theme switcher, onboarding. | RD-01, RD-14, RD-15, IA-01, DT-07 (UI part) | G1 |
| **P2 — The Leaf** | Page renderer, fit, furniture, reveal, gestures, modes, page mark, audio wash, Juz/Surah index, bookmarks. | PG-01..PG-04, RD-02..RD-06, RD-08..RD-11, RD-16 | G2 |
| **P3 — The Margin** | Study sheet, WBW rows, word audio, tafsir block with real editions, download gating, honest empty states. | DT-05, S-01, S-02 | G3 |
| **P4 — Listen and Library** | Player, repeat/range, durable downloads, reciter/tafsir/text management, storage view, notification bridge check. | S-01, S-02, S-08, DT-06 | G4 |
| **P5 — Prayer ledger** | Location sheet, country→preset map, local-date tracker, Now Thread, offline/online calc, no-preview rule. | S-03..S-07 | G5 |
| **P6 — Search, Settings, About** | Full-text search with normalization, settings with live preview, About/licenses/release notes, Bangla and Urdu UI. | DT-02, DT-07 | G6 |
| **P7 — Shell integration and release** | Kotlin deltas, APK build, device pass, docs/screenshots, version bump, remove dead files (`quran-data.js` fallback code, `OfflineAudioEngine`, unused sections, `sw.js` if unused). | RD-07, RD-12, RD-13, all remaining | G7, G8, G9 |

### How to drive Gemini 4 Hydrogen

- Paste this `plan.md` + `bug_fix.md` + the generated data files first. Tell it: "The data is frozen. Do not invent or summarize verses, tafsir, or prayer times."
- One checkpoint per prompt. Ask for the module list first, then files in small groups. Reject any single 2,000-line file.
- Require `data-testid` hooks on: `leaf`, `leaf-page`, `page-mark`, `reveal`, `reveal-top`, `reveal-bottom`, `margin-sheet`, `ayah-<surah>-<ayah>`, `rosette-<surah>-<ayah>`, `now-thread`, `prayer-row-<name>`.
- After each checkpoint: open at 360×780, 390×844, 430×932 in all three themes. Compare against G2/G3 numbers.
- Ban in prompts: "modern glassmorphism", "gradient", "card grid", "dashboard", "pill buttons", "hero section".

## 7. Verification gates (evidence required)

| Gate | Pass criteria (measured, not judged) |
|---|---|
| **G0** | Asset test: 114 surahs, 6,236 ayat, 604 pages, 30 juz, 60 hizb, 240 rub, sajdah count equals source (expected 15), `pageOf(2,255)=42`, `pageOf(2,286)=49`, `pageOf(1,1)=1`, `pageOf(114,6)=604`. Zero `generateFallbackVerse`-style strings in the repo. `grep` for canned phrases returns 0. Bundled asset size recorded and within budget (≤ 12 MB). |
| **G1** | `grep` finds hex values only in `tokens.css`. No `backdrop-filter`, no `!important` layout hacks. Z-index values only from the token list. Contrast script passes for every text/tajweed pair in all 3 themes (exit 0). Routers: every place reachable; back order verified. |
| **G2** | Leaf page mode, default state: 0 visible interactive controls (DOM check). No element with `position: fixed` except page mark and hidden reveal. Page mark inside safe area. Page 1/604 edge resistance works. Swipe commit threshold verified by 3 scripted drags. Surah 9 no Basmalah; 1:1 single Basmalah. Fit never scrolls at 360×780, 390×844, 430×932 at default size; scroll-overflow only below 22px floor. |
| **G3** | Long-press opens Margin without changing scroll or page. WBW row count equals word count of ayah (2:255 = 8 words in source). Word audio plays and highlights. Missing tafsir shows honest empty state with working link to Library. |
| **G4** | Download 1 surah audio: progress → done → blob plays offline. Kill app mid-download → relaunch shows paused with working Resume. Pause acts within one network request. Storage total equals sum of stored blobs (test). |
| **G5** | Dubai GPS (25.2048, 55.2708, AE): place shown as Dubai, method named, country list usable, no stuck city. Next prayer never returns Sunrise. Local date: at 23:59 and 05:30 Asia/Dhaka, logs go to the correct local day. No prayer times shown before an area is set. Dhaka times match an Aladhan IFB reference for the test date. |
| **G6** | Search "mercy" → ≥ 1 ayah from all bundled text. "2:255" → opens Page 42. Arabic "الرحمن" without diacritics → results. Seven-word Arabic query with different alef forms → results. Tap result opens correct page and highlights. |
| **G7** | 320×568, 360×780, 390×844, 430×932, 500×900; three themes; text zoom 130%. No horizontal overflow (scrollWidth ≤ innerWidth). Touch targets ≥ 44dp. Zero clipped titles. Reduced-motion run has no smooth scroll. Urdu layout mirrors correctly. Contrast script passes. |
| **G8** | `./gradlew assembleDebug` exit 0; Robolectric tests pass. APK installed on emulator/device: safe areas correct in 3-button and gesture nav; back order; media notification; rotation; process death and restore; theme matches splash. |
| **G9** | README, RELEASE_NOTES, About, in-app release notes, and screenshots all say 5.0 / Build 26 and match tested behavior. About links to `24-25ht/Quran-Explorer`. Old v3.3 screenshots removed. |

## 8. Definition of Done

- The Leaf opens to a full 1:1 page with no visible control. A 5-year-old can tell it is a Mushaf.
- Every verse on screen is authentic. Every missing download has an honest state and a way to get it.
- Every page number matches a printed Madani mushaf (spot-checked at 1, 2, 42, 49, 293, 604).
- Prayer times never use the wrong country, never show Sunrise as a prayer, and never use UTC as the day.
- Every gate G0–G9 has a saved command output or screenshot as proof.
- No placeholder copy, no dead code, no banned pattern, no empty stub remains.

## 9. Out of scope for v5.0

- Prayer-time push notifications (needs native AlarmManager/WorkManager work; plan separately).
- iOS, desktop, and web publishing.
- Tafsir translation into Bangla/Urdu.
- Notes/annotations inside the Margin (only bookmark, copy, share in v5.0).
- Audio recitation recording and comparison tools.

---

# bug_fix.md

## 0. Method and evidence base

- Static read of every UI file and the Kotlin shell (see §5 for what was read fully and what was not).
- Live check in Chromium of the shipped assets served from a temp copy at 320, 360, 390, 430 and 500px; dark, sepia-dark, light tokens; Read, Prayer, WBW, Tafsir, Search, Pages panel; and a fresh offline state (IndexedDB and localStorage cleared, `api.quran.com`, `qurancdn.com`, `aladhan.com` blocked).
- Contrast ratios computed from token hex values.
- No files changed (`git status --porcelain` empty).
- v4.0 / Gen-4 is not in the repo or on the remote (`main` only; tags `V1.0-abandoned`, `v2.5-Aries`, `v3.5-Taurus`). There is no v5.0 Page code to audit. That absence is finding PG-01.

Severity: **Critical** = content is wrong or the core feature is absent · **High** = core reading or data flow is blocked or misleading · **Medium** = real defect with a workaround · **Low** = polish, drift, or dead code.

## 1. Critical findings (full detail)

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

### High and below — complete ledger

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

## 2. Risks and edge cases introduced by the fixes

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

## 3. Traceability (bug → phase → gate)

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

## 4. Unchecked-pixel disclosure

**Checked live:** Chromium 1400-class desktop engine at 320, 360×780, 390×800/844, 430×800, 500×551, 500×900; sections Home, Read (Al-Baqarah), Search, Juz/Pages, Prayer (preview and GPS injection for Dubai), Word-by-Word, Tafsir; fresh offline state (IndexedDB + localStorage cleared, APIs blocked); dark and sepia-dark computed styles; light values by CSS and computed contrast.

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

---

# Approval Gate

No code was changed. Reply with one of these to start building:

- **`Approved — execute plan.md and bug_fix.md`** → I start at Phase P0 and stop at each gate with evidence.
- **`Approved — plan only, I will build in AI Studio`** → I take no action in the repo. Use the two specs as the build brief.
- **`Revise: <section>`** → I change the spec only.

Two choices I made for you; confirm or override: (1) bundle Arabic + English + Bangla text and make IndoPak, Urdu, WBW gloss, Tafsir, and most audio downloads; (2) keep prayer reminder notifications out of v5.0 core.
