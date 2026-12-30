# Quran Explorer

*An offline-first Holy Quran Mushaf & Global Study Companion built with Kotlin, Jetpack Compose, Material Design 3, and modular ES modules.*

<div align="center">

[![Android Version](https://img.shields.io/badge/Android-7.0%2B%20(API%2024%2B)-8E3A22?style=for-the-badge&logo=android&logoColor=white)](https://developer.android.com)
[![Version](https://img.shields.io/badge/Version-v5.5%20(Build%2030)-7A5A22?style=for-the-badge&logo=google-play&logoColor=white)](./RELEASE_NOTES.md)
[![Direct APK](https://img.shields.io/badge/APK-Direct%20Download-8E3A22?style=for-the-badge&logo=android)](./QuranExplorer.apk)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Repository-2A2117?style=for-the-badge&logo=github&logoColor=white)](https://github.com/24-25ht/Quran-Explorer)

[Release Notes](./RELEASE_NOTES.md) · [Screenshots](#screenshots) · [Key Features](#key-features) · [Technical Architecture](#technical-architecture) · [Building from Source](#building-from-source)

</div>

---

## Downloads

| Version | Download | Details |
| :--- | :--- | :--- |
| **Latest (v5.5 · Build 30)** | **[QuranExplorer.apk](./QuranExplorer.apk)** | Universal APK · Finalized v5.5 landmark release |
| **Release Mirror (Paste Link)** | **[ADD_DOWNLOAD_LINK_HERE](#)** | Paste your GitHub Release / external mirror URL here |
| **Mirror APK** | **[apk/QuranExplorer-v5.5.apk](./apk/QuranExplorer-v5.5.apk)** | Tagged v5.5 (Build 30) release package |
| **Version 3.5** | **[Download v3.5 APK](https://github.com/24-25ht/Quran-Explorer/releases/download/v3.5-Taurus/QuranExplorer-v3.5.apk)** | Generation 3 archive |

### Quick Installation

1. Download **[QuranExplorer.apk](./QuranExplorer.apk)** (or `apk/QuranExplorer-v5.5.apk`).
2. Open the `.apk` file on Android 7.0+ (API 24+) and tap **Install**.
3. Launch **Quran Explorer** to complete the optional Setup Wizard and read across all 604 pages offline immediately.

---

## Screenshots

<div align="center">

| Home Dashboard | Mushaf Book (Page 2 · Tajweed) | WBW & Tafsir Study Hub |
| :---: | :---: | :---: |
| <img src="./docs/screenshots/home.jpg" alt="Quran Explorer v5.5 Home screen with Continue Reading card, prayer times, and Daily Ayah" width="240" /> | <img src="./docs/screenshots/mushaf-page.jpg" alt="Quran Explorer v5.5 604-page Mushaf Book view with double-line illuminated frame and Tajweed colors" width="240" /> | <img src="./docs/screenshots/wbw-tafsir.jpg" alt="Quran Explorer v5.5 Word-by-Word and book-grade Tafsir study screen" width="240" /> |

| Tajweed & Waqf Guide | Contents & Navigation Drawer |
| :---: | :---: |
| <img src="./docs/screenshots/tajweed-guide.jpg" alt="Quran Explorer v5.5 color-coded Tajweed legend and Waqf stopping signs guide" width="240" /> | <img src="./docs/screenshots/contents-drawer.jpg" alt="Quran Explorer v5.5 categorized Contents drawer with Surahs, Juz, Saved, and tools" width="240" /> |

</div>

---

## Key Features

### The Leaf (Book-First 604-Page Mushaf & Ayah-by-Ayah Reader)
* **True 604-Page Madani Mushaf:** All 114 Surahs and 6,236 verified Uthmani ayat with exact page, Juz (30), Hizb (60), Rub (240), and 14 Sajdah boundaries bundled offline (`quran-uthmani.json`, `pages.json`).
* **Clean Uthmani & Tajweed Rendering:** Repaired all 1,561 legacy `U+0672` dotted-circle glyphs to standard `U+0670` superscript alef, normalized `U+066E` dotless-beh sequences, restored Surah As-Sajdah `32:3` markup, and paired ayah rosettes with their closing word to prevent orphan verse numbers.
* **Fit-to-Page or Comfortable Scroll:** Dynamic viewport-safe fitting keeps an entire Mushaf page framed without scrolling (or switch to comfortable vertical scrolling), paired with direct RTL horizontal page turns and a direction flip toggle.
* **Ayah-by-Ayah Mode & Branded Top Bar:** Individual verse cards with Repeat, Play, Word-by-Word, Tafsir, Bookmark, and Copy actions, plus a redesigned top bar featuring the brand mark, centered live search bar (`dir="auto"`), Library button, and Quick Settings.

### Custom Appearance Studio & Viewport-Safe Interface
* **Orthogonal Theme Matrix:** Combine **Auto / Light / Dark** polarity with **6 surface palettes** (`Sepia`, `Dry Leaf`, `Ivory`, `Sandstone`, `Sage`, `Slate`) and **6 accent colors** (`Terracotta`, `Emerald`, `Sapphire`, `Gold`, `Plum`, `Teal`).
* **Zero-Clip Modal Architecture:** Every dialog, Setup Wizard step (with live simulation previews), picker, and Quick Settings panel uses a viewport-safe grid layout built without fragile `dvh` sizing.

### Precision Audio Engine & Multiple Reciters
* **True Single-Ayah vs. Full-Surah Scope:** Tapping play on an ayah plays **only that ayah and stops**; tapping the Surah header **Recite Surah** button plays the full chapter with dedicated **Pause** and **Stop** controls (auto-advance to the next Surah is OFF by default).
* **Enhanced Audio Controls Dialog:** Configure Primary Reciter, **Start/End Range** across Surahs, Repeat Each Ayah, Repeat Range, Delay Between Ayahs, Speed (`0.5x`–`2.0x`), and **Multiple Reciters** (default: **Mishary Rashid Alafasy + Ibrahim Walk** for Arabic + Translation chaining).
* **Persistent Legacy Audio Bar:** In Ayah-by-Ayah mode, a docked compact audio bar stays visible until you leave the reader, complete with scrubber, scope badge, Previous/Next, Play/Pause, Stop, and Audio Controls shortcut.

### Global Verified Catalog, The Margin & The Ledger
* **Global Study Catalog:** Searchable full-screen browser covering **66 translation languages**, **126 translations**, **155 classical & contemporary Tafsirs**, and **55 reciters** (`Murattal`, `Mujawwad`, `Muallim`, `Warsh`, and read-along translations).
* **The Margin (Book-Grade Study Sheet):** Non-disruptive bottom sheet with Verse Overview, Word-by-Word glosses + word audio, and richly formatted **Tafsir** prose (headings, paragraphs, lists, and inline RTL Arabic quotes).
* **The Ledger (Prayer Times & Tools):** Live **Now Thread** timeline, Standard/Hanafi Asr toggle, 7-day local tracker, 11 calculation conventions, single-shot coarse GPS lookup, **604-Page Khatmah Planner**, and **Tajweed & Waqf Guide**.
* **Multilingual UI:** Complete localization across **English**, **Bangla**, and **Urdu (RTL)**.

---

## Technical Architecture

```text
QuranExplorer/
├── app/
│   ├── src/main/
│   │   ├── AndroidManifest.xml          # INTERNET, ACCESS_COARSE_LOCATION, Media Playback FGS
│   │   ├── java/com/example/
│   │   │   ├── MainActivity.kt          # Edge-to-edge insets bridge, MIME asset loader & Splash
│   │   │   ├── MediaPlaybackService.kt  # Foreground playback & media notification controls
│   │   │   └── ui/theme/                # Material 3 Color.kt & Theme.kt
│   │   ├── res/font/                    # Static OFL Arabic, Latin, Bengali & Urdu fonts
│   │   └── assets/
│   │       ├── index.html               # Semantic WebView shell + persistent legacy audio bar
│   │       ├── css/                     # tokens, base, shell, leaf, margin, ledger, library-search
│   │       ├── js/                      # 36 modular ES modules (strictly <= 400 lines each)
│   │       ├── i18n/                    # en.json, bn.json, ur.json (225 keys, 100% parity)
│   │       ├── data/                    # Verified 604 pages, uthmani, repaired tajweed & catalog
│   │       └── audio/                   # Bundled Alafasy per-ayah (1, 112-114) & WBW starter clips
│   └── build.gradle.kts                 # versionCode 30, versionName "5.5"
├── docs/screenshots/                    # 5 curated v5.5 screenshots
├── apk/
├── QuranExplorer.apk
├── RELEASE_NOTES.md
└── README.md
```

---

## Building from Source

### Prerequisites
* **JDK:** OpenJDK 17 or 21
* **Android SDK:** Compile SDK 36, Target SDK 35, Min SDK 24

### Gradle Commands

```bash
# Run Unit & Robolectric Tests
./gradlew :app:testDebugUnitTest

# Assemble Debug APK
./gradlew :app:assembleDebug
```

The compiled APK is generated at `app/build/outputs/apk/debug/app-debug.apk`.

---

## Credits & Copyright

* **Developer:** **Abdullah Karim**
* **Repository:** [github.com/24-25ht/Quran-Explorer](https://github.com/24-25ht/Quran-Explorer)

Copyright &copy; 2026 Abdullah Karim. Licensed under the [MIT License](./LICENSE).
