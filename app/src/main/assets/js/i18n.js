// v5.0 Localization & Direction Engine (en, bn, ur)

import { getPrefs, updatePrefs } from './store.js';

const dicts = { en: {}, bn: {}, ur: {} };
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export async function loadI18n(lang) {
  const code = ['en', 'bn', 'ur'].includes(lang) ? lang : 'en';
  if (!Object.keys(dicts[code]).length) {
    try {
      const resp = await fetch(`i18n/${code}.json`);
      if (resp.ok) dicts[code] = await resp.json();
    } catch (_) {}
  }
  if (!Object.keys(dicts.en).length) {
    try {
      const resp = await fetch('i18n/en.json');
      if (resp.ok) dicts.en = await resp.json();
    } catch (_) {}
  }
  applyDirection(code);
  applyStaticTranslations();
}

export function applyDirection(lang) {
  const html = document.documentElement;
  html.setAttribute('lang', lang);
  html.setAttribute('dir', lang === 'ur' ? 'rtl' : 'ltr');
}

export function t(key) {
  const lang = getPrefs().uiLang || 'en';
  return (dicts[lang] && dicts[lang][key]) || dicts.en[key] || key;
}

export function formatNum(value) {
  const s = String(value);
  if (getPrefs().uiLang === 'bn') {
    return s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
  }
  return s;
}

export function applyStaticTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
}

export async function setUiLanguage(lang) {
  const code = ['en', 'bn', 'ur'].includes(lang) ? lang : 'en';
  updatePrefs({ uiLang: code }, 'i18n');
  await loadI18n(code);
}
