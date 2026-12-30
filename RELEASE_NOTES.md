# Quran Explorer - Release Notes

Official changelog for **Quran Explorer** celebrating the landmark **Version 5.5 (Build 30)** mega release—the single largest leap in the app's entire history.

---

## Version 5.5 (Finalized Landmark Release · Build 30)

> **Why Version 5.5 Is Historic:**
> This is the **biggest update Quran Explorer has ever shipped**—larger in scope, engineering, craftsmanship, and scholarly reach than **Generations 2 and 3 combined**. **Generation 4 was intentionally retired and superseded** so that every lesson, experiment, and ambitious feature could be rebuilt cleanly from the ground up and unified into this single, definitive **Version 5.5** milestone.

---

### 1. Reborn from the Ground Up: *The Leaf* & 604-Page Mushaf
* **True 604-Page Illuminated Madani Mushaf:** Every single Surah (114) and Ayah (6,236) bundled offline with verified Uthmani script, exact page boundaries, 30 Juz, 60 Hizb, 240 Rub, and 14 Sajdah markings inside a refined double-line manuscript frame.
* **Dynamic Fit-to-Page Mode (Zero-Scroll Reading):** Engineered a viewport-safe measurement engine that fits an entire Quran page comfortably inside the screen—no vertical scrolling needed—with the option to switch freely to comfortable scrolling anytime.
* **Critical Android WebView Frame Fix:** Eliminated every fragile `dvh` viewport unit across the entire stylesheet so the Mushaf frame and reveal controls never collapse or clip on any Android device or WebView version.
* **Authentic RTL Book Mechanics:** Direct finger-tracking horizontal swipe turns in traditional Arabic book direction (plus a flip-direction toggle for LTR preference), subtle corner bookmark ribbon, and tap-to-reveal minimalist top and bottom controls.
* **Dual Reading Modes:** Seamlessly switch between **Mushaf Book** (604-page canvas) and **Ayah by Ayah** (rich study cards with Basmalah banners, Surah medallions, Repeat, Play, Word-by-Word, Tafsir, Bookmark, and Copy).

### 2. Major Uthmani & Tajweed Text Integrity Overhaul
* **Eliminated the Purple Dotted-Circle Glitch (`U+0672`):** Diagnosed and repaired **1,561 legacy `U+0672` characters** across the entire Tajweed dataset that rendered as purple dotted circles inside `UthmanicHafs`. Converted every occurrence to standard `U+0670` superscript alef and unified isolated combining marks onto their base letters (`ذَٰلِكَ`, `ٱلصَّلَوٰةَ`, `صِرَٰطَ`, `حَيَوٰةً`).
* **Repaired Corrupted Surah As-Sajdah (32:3) Markup:** Restored missing angle brackets and opening tags in `32:3` so zero raw markup or stray Latin text can ever appear inside the Quran.
* **Normalized Dotless-Beh Sequences (`U+066E`):** Standardized all **160** `U+066E + U+0670` sequences to authentic `U+0649 + U+0670` (`ىٰ`), matching the verified Uthmani master text across all 6,236 verses.
* **Runtime Arabic Sanitizer Guard:** Reinforced `sanitizeArabic()` so any external or cached text stream is automatically cleaned before rendering.
* **Zero Orphan Ayah Rosettes:** Paired every ayah's closing word with its 8-point rosette medallion using non-breaking joiners so a lone verse number never drops onto a blank line by itself.

### 3. The Largest Scholarly Library Expansion Ever
* **66 Translation Languages · 126 Editions:** From bundled **Sahih International (English)** and **Dr. Abu Bakr Muhammad Zakaria (Bangla)** to Urdu, Arabic, Indonesian, Malay, Turkish, French, Spanish, German, Russian, Bosnian, Albanian, Persian, Somali, Swahili, and dozens more.
* **155 Classical & Contemporary Tafsir Editions:** Instant online-first access and durable offline caching covering Ibn Kathir, Al-Jalalayn, As-Saadi, Tabari, Qurtubi, Ma'arif al-Qur'an, Tazkirul Quran, Abu Bakr Zakaria, and many more across 33 languages.
* **55 Verified Reciters & Styles:** Full verse-by-verse audio spanning **Murattal**, **Mujawwad**, **Muallim**, **Warsh**, and **Read-Along Translation** tracks.
* **Full-Screen Searchable Catalog & Setup Picker:** Filter editions instantaneously by language, scholar, reciter name, or recitation style—with seamless **Back to Setup** navigation during onboarding.
* **Refresh-Free Download Queue:** Pause, resume, and delete offline packs cleanly inside the Library without jarring full-screen flickers or losing progress.

### 4. Next-Generation Audio Engine & Multi-Reciter Chaining
* **Single-Ayah vs. Full-Surah Playback Precision:** Tapping Play on an individual **ayah** now plays **only that ayah and stops cleanly** (no more runaway full-Quran playback). Tapping **Recite Surah** plays the entire chapter and stops at its end unless **Continue to Next Surah** is explicitly turned ON.
* **Dedicated Pause & Stop Controls Everywhere:** Clear **Pause** and **Stop** actions on the Surah header, the docked audio bar, the Listen screen, and the native Android media notification.
* **Brand-New Audio Controls Dialog:** Replaced Auto Scroll in the Ayah-by-Ayah Surah header with **Audio Controls** (moving **Auto Scroll** neatly into Quick Settings). Configure:
  * Primary Reciter (all 55 reciters)
  * **Start Range & End Range** across any Surah and Ayah
  * **Repeat Each Ayah** (`Off`, `2x`, `3x`, `5x`, `10x`, `∞`)
  * **Repeat Range** (`1x`, `2x`, `3x`, `5x`, `∞`)
  * **Delay Between Ayahs** (`Off`, `1s`, `2s`, `3s`, `5s`)
  * **Playback Speed** (`0.5x`, `0.75x`, `1.0x`, `1.25x`, `1.5x`, `2.0x`)
  * **Continue to Next Surah** toggle (OFF by default)
* **Multiple Reciters (Dual Playback):** Chain **Arabic + Translation** seamlessly on every ayah—defaulting to **Mishary Rashid Alafasy + Ibrahim Walk**—with a toggle for **Arabic + Translation** or **Translation Only**.
* **Persistent Legacy Audio Bar (Ayah-by-Ayah Mode):** Docks cleanly at the bottom of the Ayah-by-Ayah reader and stays visible until you leave the reader, switch to Mushaf Book, or tap close—featuring scrubber, elapsed/total time, scope badge (`Ayah` / `Surah` / `Range`), active reciter/dual indicator, Prev/Next, Play/Pause, Stop, and Audio Controls.

### 5. Custom Appearance Studio & Viewport-Safe UI Architecture
* **72 Theme Combinations:** Mix **Auto / Light / Dark** polarity with **6 carefully calibrated surface palettes** (`Sepia`, `Dry Leaf`, `Ivory`, `Sandstone`, `Sage`, `Slate`) and **6 accent colors** (`Terracotta`, `Emerald`, `Sapphire`, `Gold`, `Plum`, `Teal`)—all maintaining WCAG-friendly readability and Tajweed contrast.
* **Every Popup Rebuilt on Viewport-Safe Grids:** Re-engineered every modal, Quick Settings sheet, Download Picker, Audio Controls dialog, and Onboarding Wizard so nothing is ever clipped, squeezed, or cut off on any screen size.
* **Guided Multi-Step Setup Wizard with Live Simulation Previews:** Step through theme, surface, accent, reading mode (Fit-to-Page vs Scroll, Ayah-by-Ayah vs Mushaf Book), script, language, Tafsir, reciter, and optional offline packs with live interactive preview boxes in both steps.
* **Modern Branded Top App Bar & Smart Search:** Replaced the cluttered top bar with an elegant emblem mark, menu drawer toggle, **centered live search bar** (`dir="auto"`, concise non-clipping placeholder, automatic clearing outside Search so stale Arabic text never lingers), Library shortcut, and Quick Settings.
* **Universal Quick Settings:** Switch Language, Translation, Tafsir, Reciter, Theme, Reading Mode, Script, Tajweed, Fit-to-Page, Swipe Direction, Auto Scroll, and Audio Controls from anywhere in the app.

### 6. Book-Grade Study Suite, Navigation & Polish
* **Refined *The Margin* Study Sheet:** Opens cleanly over any ayah with **Verse**, **Words**, and **Tafsir** tabs, crisp typography, audio playback, bookmarking, copy, and share.
* **Structured Rich Tafsir Renderer:** Renders headings, readable paragraphs, blockquotes, lists, and inline RTL Arabic citations with improved tag-boundary spacing to prevent merged words.
* **Dedicated Hub Screens:** Polished **Home Dashboard** (Continue Reading hero card, live next-prayer readout, Daily Ayah), **WBW & Tafsir Study Hub**, **Khatmah 604-Page Planner**, **Tajweed & Waqf Guide**, **The Ledger** (live prayer timeline, 11 calculation methods, Hanafi/Standard Asr, 7-day tracker), **Categorized Contents Drawer**, and a redesigned **About** page synced to **Version 5.5 · Build 30**.
* **Full Trilingual UI Localization:** **English**, **Bangla**, and **Urdu (RTL)** maintained at **100% key parity (225 keys each)** with zero missing strings.
* **Engineering Rigor:** Split cleanly into **36 modular ES modules** (every single file strictly `<= 400` lines), zero hardcoded hex colors outside `tokens.css`, zero emojis, zero `backdrop-filter` overhead, and verified automated build & unit test suite.

---

## Previous Releases
* **Generation 4 (Retired):** Experimental intermediate branch consolidated and superseded entirely by the clean-slate **Version 5.5** landmark release.
* **Version 5.0 (Build 28):** Initial *"The Leaf and the Margin"* foundation introducing the 604-page offline Mushaf, bottom study sheet, and prayer ledger.
* **Version 3.5 (Builds 24-25):** Sifr Mistadir (`U+06DF`) normalization, universal ayah end-markers, bundled static Quranic fonts, and Android selection fixes.
* **Versions 3.0 - 3.4 (Builds 19-23):** Multilingual offline Tafsir library, synced Word-by-Word IndexedDB cache, regional solar prayer math, and warm sepia palette.
* **Versions 1.0 - 2.5 (Builds 1-18):** Initial offline Quran platform foundation, audio playback, search, and Material 3 Compose + `WebViewAssetLoader` shell.
