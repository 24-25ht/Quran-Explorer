// v5.5 Online-First Data Layer: Any qcId Translation, Rich HTML Tafsir + spa5k Fallback & Single-Flight Cache

import { dataCache, dbGet, dbGetAll, dbPut } from './db.js';
import { getTafsirMeta, getTranslationMeta } from './catalog.js';

const pendingFetches = new Map();

function singleFlight(key, fn) {
  if (pendingFetches.has(key)) return pendingFetches.get(key);
  const p = Promise.resolve().then(fn).finally(() => pendingFetches.delete(key));
  pendingFetches.set(key, p);
  return p;
}

export async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  if (options.signal) {
    options.signal.addEventListener('abort', () => ctrl.abort(), { once: true });
  }
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function extractTafsirItems(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.ayahs)) return data.ayahs;
  if (data && Array.isArray(data.verses)) return data.verses;
  return [];
}

export async function fetchOrGetWords(ayahKey) {
  const cached = await dbGet('words', ayahKey);
  if (cached && Array.isArray(cached.words) && cached.words.length) return cached.words;
  return singleFlight(`wbw:${ayahKey}`, async () => {
    try {
      const url = `https://api.quran.com/api/v4/verses/by_key/${ayahKey}?words=true&word_fields=text_uthmani,transliteration,translation`;
      const resp = await fetchWithTimeout(url, {}, 10000);
      if (!resp.ok) return null;
      const data = await resp.json();
      const rawWords = (data.verse && data.verse.words) || [];
      const words = rawWords
        .filter((w) => w.char_type_name !== 'end')
        .map((w, idx) => ({
          idx: idx + 1,
          ar: w.text_uthmani || w.text || '',
          tr: (w.transliteration && w.transliteration.text) || '',
          en: (w.translation && w.translation.text) || ''
        }));
      if (words.length) {
        await dbPut('words', { key: ayahKey, words, bytes: words.length * 90 });
        return words;
      }
    } catch (_) {}
    return null;
  });
}

export async function fetchOrGetTafsirAyah(slug, surahNum, verseNum) {
  const s = Number(surahNum);
  const v = Number(verseNum);
  const key = `${s}:${v}`;
  const meta = getTafsirMeta(slug);
  const qcId = meta && meta.slug === slug ? Number(meta.qcId) || 0 : 0;

  // 1. Check rich cached ayah entry first if available
  const chap = (await dbGet('tafsir_chapters', `${slug}:${s}`)) || (await dbGet('tafsir_chapters', `${slug}_${s}`));
  if (chap && chap.verses && Object.keys(chap.verses).length > 0) {
    const cachedText = chap.verses[key] || chap.verses[String(v)] || '';
    if (cachedText) return String(cachedText);
  }

  // 2. Prefer Quran Foundation structured HTML when qcId exists (headings, paragraphs, bold Arabic quotes)
  if (qcId > 0) {
    const rich = await singleFlight(`tafsir-qc:${qcId}:${key}`, async () => {
      try {
        const resp = await fetchWithTimeout(`https://api.quran.com/api/v4/tafsirs/${qcId}/by_ayah/${key}`, {}, 10000);
        if (!resp.ok) return '';
        const data = await resp.json();
        const html = (data && data.tafsir && data.tafsir.text) || '';
        return html ? String(html) : '';
      } catch (_) {
        return '';
      }
    });
    if (rich) return rich;
  }

  // 3. Fallback to spa5k chapter JSON preserving original newlines for safe DOM formatting
  return singleFlight(`tafsir:${slug}:${s}`, async () => {
    const urls = [
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${slug}/${s}.json`,
      `https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/${slug}/${s}.json`
    ];
    for (const url of urls) {
      try {
        const resp = await fetchWithTimeout(url, {}, 12000);
        if (!resp.ok) continue;
        const raw = await resp.text();
        const data = JSON.parse(raw);
        const items = extractTafsirItems(data);
        if (!items.length) continue;
        const verses = {};
        for (const item of items) {
          const num = item.ayah || item.verse_number || item.number;
          if (num && item.text) verses[`${s}:${num}`] = String(item.text);
        }
        if (Object.keys(verses).length > 0) {
          await dbPut('tafsir_chapters', { id: `${slug}:${s}`, slug, surah: s, verses, bytes: raw.length });
          return verses[key] || verses[String(v)] || '';
        }
      } catch (_) {}
    }
    return '';
  });
}

export async function ensureIndopakForSurahs(surahNums) {
  const rec = (await dbGet('custom_scripts', 'indopak')) || { id: 'indopak', verses: {} };
  const verses = rec.verses || {};
  const uniqueSurahs = [...new Set(surahNums.map(Number).filter((n) => n >= 1 && n <= 114))];
  const missing = uniqueSurahs.filter((s) => !verses[`${s}:1`]);
  if (!missing.length) return verses;

  return singleFlight(`indopak:${missing.join(',')}`, async () => {
    const latest = (await dbGet('custom_scripts', 'indopak')) || { id: 'indopak', verses: {} };
    const map = latest.verses || {};
    let changed = false;
    for (const s of missing) {
      if (map[`${s}:1`]) continue;
      try {
        const resp = await fetchWithTimeout(`https://api.quran.com/api/v4/quran/verses/indopak?chapter_number=${s}`, {}, 10000);
        if (!resp.ok) continue;
        const data = await resp.json();
        for (const item of data.verses || []) {
          if (item.verse_key && item.text_indopak) {
            map[item.verse_key] = item.text_indopak;
            changed = true;
          }
        }
      } catch (_) {}
    }
    if (changed) {
      await dbPut('custom_scripts', { id: 'indopak', verses: map, bytes: Object.keys(map).length * 110 });
    }
    return map;
  });
}

export async function ensureTranslationForSurahs(translationId, surahNums) {
  const trMeta = getTranslationMeta(translationId);
  const qcId = trMeta && trMeta.id === translationId ? Number(trMeta.qcId) || 0 : 0;
  const uniqueSurahs = [...new Set(surahNums.map(Number).filter((n) => n >= 1 && n <= 114))];
  const prefix = `${translationId}:`;

  if (qcId > 0) {
    const missing = [];
    for (const s of uniqueSurahs) {
      const hit = await dbGet('translations', `${prefix}${s}:1`);
      if (!hit || !hit.text) missing.push(s);
    }
    if (missing.length) {
      await singleFlight(`tr:${translationId}:${missing.join(',')}`, async () => {
        for (const s of missing) {
          try {
            const url = `https://api.quran.com/api/v4/verses/by_chapter/${s}?per_page=300&translations=${qcId}`;
            const resp = await fetchWithTimeout(url, {}, 10000);
            if (!resp.ok) continue;
            const data = await resp.json();
            for (const v of data.verses || []) {
              const rawTr = (v.translations && v.translations[0] && v.translations[0].text) || '';
              const clean = stripFootnotes(rawTr);
              if (clean) {
                await dbPut('translations', { id: `${prefix}${v.verse_key}`, text: clean, bytes: clean.length * 2 });
              }
            }
          } catch (_) {}
        }
      });
    }
  }

  const rows = await dbGetAll('translations');
  const map = new Map();
  for (const row of rows) {
    const k = row.id || row.key || '';
    if (k.startsWith(prefix)) {
      map.set(k.slice(prefix.length), row.text || '');
    }
  }
  return map;
}

export async function ensureUrduForSurahs(surahNums) {
  return ensureTranslationForSurahs('ur.jalandhry', surahNums);
}

export async function fetchOrGetTranslation(verseKey, translationId) {
  if (translationId === 'en.saheeh') return dataCache.en[verseKey] || '';
  if (translationId === 'bn.bengali') return dataCache.bn[verseKey] || '';
  const cached = await dbGet('translations', `${translationId}:${verseKey}`);
  if (cached && cached.text) return cached.text;
  const s = Number(String(verseKey).split(':')[0]) || 1;
  const map = await ensureTranslationForSurahs(translationId, [s]);
  return map.get(verseKey) || '';
}

export function stripFootnotes(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}
