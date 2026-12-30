// v5.5 Listen Reciter Catalog Adapter (delegates to all 55 verified EveryAyah reciters/styles)

import { CATALOG, getAllReciters, getReciterAudioUrl, getReciterBackupUrl, getReciterMeta } from './catalog.js';

export function pad3(n) {
  return String(Number(n) || 0).padStart(3, '0');
}

function decorateReciter(r) {
  if (!r) return null;
  if (r.ayahUrl) return r;
  return {
    ...r,
    ayahUrl: (s, a) => getReciterAudioUrl(r, s, a),
    ayahBackupUrl: (s, a) => getReciterBackupUrl(r, s, a)
  };
}

export const RECITERS = new Proxy([], {
  get(_, prop) {
    const list = getAllReciters().map(decorateReciter);
    const val = list[prop];
    return typeof val === 'function' ? val.bind(list) : val;
  }
});

export function getReciterList() {
  return getAllReciters().map(decorateReciter);
}

export function getReciter(id) {
  const found = getReciterMeta(id) || CATALOG.reciters[0];
  return decorateReciter(found);
}
