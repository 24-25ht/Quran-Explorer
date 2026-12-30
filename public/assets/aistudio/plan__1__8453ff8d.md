# Version 5.0 Mega Update — Master Engineering & Visual Overhaul Plan

## 1. Mission & Non-Negotiable Standard
Version 5.0 is a high-stakes overhaul of our Quran reading and study experience. The app currently suffers from visual overload, unnecessary controls competing with the reading canvas, theme/layout mismatches, and tiny ("nish-nish") UI flaws that break the calm feel of reading a real physical book.

Every change in v5.0 must satisfy four non-negotiable standards:
1. **Book-First Calm:** While reading, the page comes first—clean, quiet, legible, and free of toolbars, banners, pills, or control panels sitting over or around the text.
2. **Intentional Restraint:** Remove redundant or low-value controls completely, hide secondary tools behind clean menus or Quick Settings, and keep on-canvas markers subtle and unobtrusive.
3. **Theme & Layout Fidelity:** Match the clean, book-like Surah Al-Mulk Mushaf layout proportions, header cartouche, *Basmalah*, and inline verse flow while binding all surfaces, borders, outlines, and accents strictly to our app's own theme tokens.
4. **Human-Crafted Micro-Precision:** Eliminate every tiny visual, typographic, spacing, alignment, z-index, and state-transition flaw so nothing feels clunky, cramped, or machine-assembled.

---

## 2. Radical Decluttering & Control Architecture

### A. What to Remove or Hide from the Reading Screen
Strip the reading canvas of visual noise and redundant controls:
- **Remove redundant mode/view rows:** Eliminate clutter such as `Normal View` vs. `Easy Read (Page)` / `Page 1` / full-screen toggle rows crowding the top of the reader.
- **Hide top and bottom chrome by default during page reading:** Keep top navigation bars, bottom action rows (`Contents`, `Auto Scroll`, `Play Audio`, `Planner`), and persistent audio player bars hidden by default when reading page by page so the page behaves like an actual physical Mushaf.
- **Remove always-visible metadata/control strips:** Do not plaster `Juz / Hizb / Rub / Ruku` strips, `Tag Page` / `A-` / `A+` / `Tajweed: On` / `Waqf Guide` button rows, or `Load Page X` / companion cards across the reading view.
- **Drop low-value frame gimmicks:** Remove pointless `Double Frame` / `Single Frame` / `No Frame` selectors.

### B. Where Needed Controls Go Instead
- **Menus & Quick Settings:** Move controls such as text sizing, display/reading options, or navigation feel preferences into the menu or Quick Settings so they stay out of the way until needed.
- **On-Demand Reveal:** Allow hidden chrome/controls to be revealed cleanly when the user deliberately summons them (for example via menu/tap/gesture without accidental triggers while swiping or scrolling), and dismiss cleanly back to pure reading.
- **Discreet Page Tag / Bookmark Mark:** If a user tags or bookmarks a page, keep the indicator tiny and low-profile—such as a small, subtle mark at the bottom or corner of the page—rather than a loud button bar.

---

## 3. Mushaf Book Page Design & Theme Rules
- **Reference Layout Structure:** Use the clean Surah Al-Mulk Mushaf screenshot as the structural benchmark for a real book page:
  - Ornate Surah header banner/cartouche with side medallions/details where a Surah begins, followed by *Basmalah* where applicable, and continuous flowing Arabic text with clear inline ayah number markers.
  - Balanced margins and calm page rhythm so Arabic script breathes naturally without cramped edges or side/bottom clutter.
- **Theme Adaptation (Not External Clones):** Do not copy another app's color palette or branding. Render borders, outlines, dividers, and surfaces using our app's own theme tokens, fixing any box overflows, bottom-area theme mismatches, and harsh eye-strain in Dark + Warm Sepia mode with subtle, well-matched outlines/lining.
- **Typography & Script Integrity:** Ensure Arabic glyphs, *harakat*/diacritics, *waqf* marks, and inline ayah numbers never clip, overlap lines, or shift baselines unpredictably across font scales and screen widths.

---

## 4. Reading Modes & Navigation Mechanics

### A. By-Page Mode (Swipe-Driven Book Flow)
- **Primary Gesture:** Support **swiping left and right** to move smoothly between the previous and next page.
- **Navigation Preference / Quick Settings:** Keep navigation settings (such as swipe vs. scroll preference or quick controls) accessible cleanly in Quick Settings/settings rather than cluttering the reading screen.
- **Boundary Handling:** Handle first page, last page, and rapid consecutive swipes cleanly with smooth settlement and zero stuck/blank states.

### B. By-Surah Mode (Scroll Within Surah + Swipe Between Surahs)
- **Surah Presentation:** Display the Surah clearly with its Surah header/info and **audio play** support.
- **In-Surah Scrolling with Page Markers:** Let users scroll vertically through the pages of that Surah with clear page separation (such as `Page 1`, `Page 2`, etc.) so they can see where each page begins and ends within the Surah.
- **Cross-Surah Swiping:** Allow **swiping** to move smoothly to the next or previous Surah without losing clarity of where the new Surah starts.

### C. Mode Switching
- Allow switching cleanly between **By-Page** and **By-Surah** (and standard/other app views) with position continuity and zero jarring flashes or layout jumps.

---

## 5. High-Craft "Goated" Features for v5.0
Build thoughtful, high-impact features that make daily reading effortless while preserving visual calm:
1. **Discreet Bottom/Corner Page Mark:** A tiny, understated page bookmark/tag indicator tucked cleanly at the bottom or corner of a page for instant visual recognition and quick return.
2. **Smart Last-Read Continuity:** Automatically preserve exact reading position (page/Surah and mode context) so returning to the app picks up right where the user left off.
3. **Clean Audio & Surah Control Flow:** Keep audio playback intuitive in By-Surah mode and cleanly tucked/hidden when not actively needed on a quiet reading page.
4. **Zero-Friction Quick Settings Access:** Keep common adjustments reachable in a few taps without turning any screen into a dense wall of buttons.

---

## 6. Relentless Micro-Detail ("Nish-Nish") Audit
Before finishing, inspect every component, screen, style sheet, and interaction for small details a real human notices:
- **Spacing & Alignment:** Check margins, padding, gaps, centering, and icon-to-text alignment on narrow (`320px–390px`) and standard mobile screens.
- **Borders, Shadows & Outlines:** Verify that subtle borders/outlines in light, dark, sepia, and dark + warm sepia themes look refined—never muddy, double-layered, or overly harsh.
- **Overlaps, Z-Index & Modals:** Ensure no overlay, header, toast, tooltip, or sheet clips off-screen, blocks important content awkwardly, or leaves a dark/dimmed backdrop stuck behind it.
- **Interactions & States:** Check swipe vs. scroll gesture conflicts, double-tap/bounce glitches, loading/empty/error states, and clear button labels/redirects across menus.

---

## 7. Definition of Done (One-Shot Verification Checklist)
- [ ] Reading page shows the book-like layout cleanly with top/bottom chrome and unnecessary buttons/strips hidden by default.
- [ ] Redundant toggles (`Double Frame` / `Single Frame` / `No Frame`, extra mode bars, always-visible metadata/action rows) are removed or tucked away cleanly.
- [ ] By-Page mode supports smooth left/right swipe navigation; By-Surah mode displays Surah header + audio play, scrolls through Surah pages with clear page markers, and swipes to next/previous Surah.
- [ ] Discreet bottom/corner page mark works without adding loud clutter to the page.
- [ ] Active theme tokens apply across the entire screen—including bottom areas, modals, and Dark + Warm Sepia mode—with zero box overflows or "nish-nish" visual flaws.
