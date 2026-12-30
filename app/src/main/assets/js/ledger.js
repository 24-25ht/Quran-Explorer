// v5.0 The Ledger: Now Thread, GPS Area Sheet, Online Verification & Local-Calendar Tracker

import { getPrefs, getState, updatePrefs } from './store.js';
import { dbGet, dbGetAll, dbPut } from './db.js';
import { t, formatNum } from './i18n.js';
import { closeDialog, openModalShell, requestCoarseLocation, showToast } from './bridge.js';
import { COUNTRIES, METHODS, calculateSolarTimings, getLocalDateKey, resolveCountryMethod } from './ledger-calc.js';

export { COUNTRIES, METHODS, calculateSolarTimings, getLocalDateKey, resolveCountryMethod };

let countdownTimer = null;
let onlineCheckCache = null;
let autoSyncKey = null;

export function clearLedgerTimer() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

export function initNativeLocationHandler() {
  window.onNativeLocationResult = (payload) => {
    if (!payload || payload.status !== 'ok') {
      showToast((payload && payload.message) || 'Location unavailable. Select a city.');
      return;
    }
    const lat = Number(payload.latitude);
    const lon = Number(payload.longitude);
    const tz = typeof payload.timezoneOffset === 'number' ? payload.timezoneOffset : (-new Date().getTimezoneOffset() / 60);
    const code = String(payload.countryCode || '').toUpperCase();
    const cityName = payload.city || payload.country || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
    const methodId = resolveCountryMethod(code, lat, lon);
    const method = METHODS[methodId] || METHODS.mwl;

    updatePrefs({
      prayerArea: {
        countryCode: code,
        country: payload.country || code,
        cityName,
        lat,
        lon,
        tz,
        methodId,
        asrSchool: method.asr,
        isGps: true
      }
    }, 'prayer-gps');
    if (getState().place === 'prayer') renderLedgerPlace();
  };
}

export async function renderLedgerPlace() {
  clearLedgerTimer();
  const root = document.getElementById('prayerRoot');
  if (!root) return;
  const prefs = getPrefs();

  if (!prefs.prayerArea) {
    root.innerHTML = '';
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const h = document.createElement('h2');
    h.className = 'empty-state-title';
    h.textContent = t('prayerNoAreaTitle');
    const p = document.createElement('p');
    p.className = 'empty-state-body';
    p.textContent = t('prayerNoAreaBody');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-accent';
    btn.textContent = t('setArea');
    btn.addEventListener('click', openAreaSheet);
    empty.append(h, p, btn);
    root.appendChild(empty);
    return;
  }

  const area = prefs.prayerArea;
  const now = new Date();
  const timings = onlineCheckCache && onlineCheckCache.day === getLocalDateKey(now) && onlineCheckCache.city === area.cityName
    ? onlineCheckCache.timings
    : calculateSolarTimings(now, area);

  const moments = [
    { key: 'fajr', label: t('fajr'), ar: 'الفجر', dt: timings.fajr, isPrayer: true },
    { key: 'sunrise', label: t('sunrise'), ar: 'الشروق', dt: timings.sunrise, isPrayer: false },
    { key: 'dhuhr', label: t('dhuhr'), ar: 'الظهر', dt: timings.dhuhr, isPrayer: true },
    { key: 'asr', label: t('asr'), ar: 'العصر', dt: timings.asr, isPrayer: true },
    { key: 'maghrib', label: t('maghrib'), ar: 'المغرب', dt: timings.maghrib, isPrayer: true },
    { key: 'isha', label: t('isha'), ar: 'العشاء', dt: timings.isha, isPrayer: true }
  ];

  const getNextMoment = () => {
    const tNow = Date.now();
    let next = moments.find((m) => m.isPrayer && m.dt.getTime() > tNow);
    if (!next) {
      next = { key: 'fajr', dt: new Date(timings.fajr.getTime() + 86400000) };
    }
    return next;
  };

  const nextPrayer = getNextMoment();
  root.innerHTML = '';

  const head = document.createElement('div');
  head.className = 'ledger-head';
  head.innerHTML = `
    <div>
      <div class="ledger-place"></div>
      <div class="ledger-meta"></div>
    </div>
    <button id="ledgerChangeAreaBtn" class="btn-text" type="button">${t('changeArea')}</button>`;
  head.querySelector('.ledger-place').textContent = area.country ? `${area.cityName}, ${area.country}` : area.cityName;
  const asrTxt = (area.asrSchool || 'standard') === 'hanafi' ? t('asrHanafi') : t('asrStandard');
  head.querySelector('.ledger-meta').textContent = `${timings.methodName} · ${asrTxt}`;
  root.appendChild(head);
  document.getElementById('ledgerChangeAreaBtn')?.addEventListener('click', openAreaSheet);

  const thread = document.createElement('div');
  thread.className = 'now-thread';
  thread.setAttribute('data-testid', 'now-thread');

  let threadInserted = false;
  for (const m of moments) {
    if (!threadInserted && Date.now() < m.dt.getTime()) {
      const line = document.createElement('div');
      line.className = 'now-thread-line';
      line.innerHTML = '<span class="now-thread-badge"></span>';
      thread.appendChild(line);
      threadInserted = true;
    }

    const row = document.createElement('div');
    const isNext = m.isPrayer && nextPrayer.key === m.key;
    row.className = `prayer-moment${m.isPrayer ? '' : ' is-sunrise'}${isNext ? ' is-next' : ''}`;
    row.setAttribute('data-testid', `prayer-row-${m.key}`);
    row.innerHTML = `
      <div class="prayer-moment-names">
        <span>${m.label}</span>
        <span class="prayer-ar">${m.ar}</span>
      </div>
      <div class="prayer-time-col">
        <div class="prayer-time">${formatTime(m.dt)}</div>
        ${isNext ? `<div id="nextCountdown" class="prayer-countdown tabular"></div>` : ''}
      </div>`;
    thread.appendChild(row);
  }
  root.appendChild(thread);

  const updateCountdown = () => {
    const el = document.getElementById('nextCountdown');
    if (!el) return;
    const diffSec = Math.max(0, Math.floor((getNextMoment().dt.getTime() - Date.now()) / 1000));
    const h = Math.floor(diffSec / 3600);
    const m = Math.floor((diffSec % 3600) / 60);
    const s = diffSec % 60;
    el.textContent = `in ${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  };
  updateCountdown();
  countdownTimer = setInterval(updateCountdown, 1000);

  const moreRow = document.createElement('div');
  moreRow.className = 'ledger-more-row';
  const asrBtn = document.createElement('button');
  asrBtn.type = 'button';
  asrBtn.className = 'btn-line';
  asrBtn.textContent = `${t('asrSchoolLabel')}: ${asrTxt}`;
  asrBtn.addEventListener('click', () => {
    const nextAsr = (area.asrSchool || 'standard') === 'hanafi' ? 'standard' : 'hanafi';
    updatePrefs({ prayerArea: { ...area, asrSchool: nextAsr } }, 'prayer-asr');
    onlineCheckCache = null;
    renderLedgerPlace();
  });

  const onlineBtn = document.createElement('button');
  onlineBtn.type = 'button';
  onlineBtn.className = 'btn-text';
  onlineBtn.textContent = t('checkOnline');
  onlineBtn.addEventListener('click', () => verifyOnlineAladhan(area));

  moreRow.append(asrBtn, onlineBtn);
  root.appendChild(moreRow);

  await renderPrayerTracker(root);

  const syncKey = `${getLocalDateKey(now)}:${area.cityName}:${area.asrSchool || 'standard'}`;
  if (navigator.onLine !== false && autoSyncKey !== syncKey) {
    autoSyncKey = syncKey;
    verifyOnlineAladhan(area, true);
  }
}

async function verifyOnlineAladhan(area, silent = false) {
  const method = METHODS[area.methodId] || METHODS.mwl;
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const school = (area.asrSchool || 'standard') === 'hanafi' ? 1 : 0;
  try {
    const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${area.lat}&longitude=${area.lon}&method=${method.aladhanId}&school=${school}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error();
    const data = await resp.json();
    const tm = data.data && data.data.timings;
    if (!tm) throw new Error();
    const parseHm = (str) => {
      const [h, min] = String(str).split(' ')[0].split(':').map(Number);
      return new Date(yyyy, now.getMonth(), now.getDate(), h, min, 0, 0);
    };
    onlineCheckCache = {
      day: getLocalDateKey(now),
      city: area.cityName,
      timings: {
        fajr: parseHm(tm.Fajr),
        sunrise: parseHm(tm.Sunrise),
        dhuhr: parseHm(tm.Dhuhr),
        asr: parseHm(tm.Asr),
        maghrib: parseHm(tm.Maghrib),
        isha: parseHm(tm.Isha),
        methodName: `${method.name} (Aladhan ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
      }
    };
    if (!silent) showToast('Verified online via Aladhan');
    if (getState().place === 'prayer') renderLedgerPlace();
  } catch (_) {
    if (!silent) showToast('Offline solar calculation active');
  }
}

async function renderPrayerTracker(root) {
  const todayKey = getLocalDateKey(new Date());
  const log = (await dbGet('prayerLog', todayKey)) || { date: todayKey, done: {} };

  const head = document.createElement('div');
  head.className = 'section-head';
  head.textContent = t('todaysPrayers');
  root.appendChild(head);

  for (const key of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const done = !!log.done[key];
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `tracker-row${done ? ' is-done' : ''}`;
    row.innerHTML = `<span>${t(key)}</span><span class="tracker-check">${done ? '<svg class="icon"><use href="#i-check"/></svg>' : ''}</span>`;
    row.addEventListener('click', async () => {
      log.done[key] = !done;
      await dbPut('prayerLog', log);
      renderLedgerPlace();
    });
    root.appendChild(row);
  }

  const allLogs = await dbGetAll('prayerLog');
  const mapLogs = new Map(allLogs.map((l) => [l.date, l.done || {}]));

  const sevenHead = document.createElement('div');
  sevenHead.className = 'section-head';
  sevenHead.textContent = t('last7Days');
  root.appendChild(sevenHead);

  const sevenWrap = document.createElement('div');
  sevenWrap.className = 'seven-days';
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - offset);
    const dk = getLocalDateKey(dt);
    const dObj = mapLogs.get(dk) || {};
    const count = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].filter((k) => dObj[k]).length;
    const col = document.createElement('div');
    col.className = 'day-dot-col';
    col.innerHTML = `<span class="day-dot${count >= 5 ? ' is-full' : count > 0 ? ' is-partial' : ''}"></span><span>${formatNum(dt.getDate())}</span>`;
    sevenWrap.appendChild(col);
  }
  root.appendChild(sevenWrap);
}

export function openAreaSheet() {
  const body = document.createElement('div');
  body.className = 'dialog-scroll-body';

  const gpsBtn = document.createElement('button');
  gpsBtn.type = 'button';
  gpsBtn.className = 'btn-accent';
  gpsBtn.textContent = t('useMyArea');
  gpsBtn.addEventListener('click', () => {
    closeDialog();
    if (!requestCoarseLocation()) showToast('Choose a country and city below');
  });

  const hint = document.createElement('p');
  hint.className = 'empty-state-body';
  hint.textContent = t('useMyAreaHint');

  const countrySel = document.createElement('select');
  countrySel.className = 'select-line';
  countrySel.setAttribute('aria-label', t('chooseCountry'));
  for (const c of COUNTRIES) {
    const o = document.createElement('option');
    o.value = c.code;
    o.textContent = c.name;
    countrySel.appendChild(o);
  }

  const citySel = document.createElement('select');
  citySel.className = 'select-line';
  citySel.setAttribute('aria-label', t('chooseCity'));

  const syncCities = () => {
    const c = COUNTRIES.find((x) => x.code === countrySel.value) || COUNTRIES[0];
    citySel.innerHTML = '';
    for (const ct of c.cities) {
      const o = document.createElement('option');
      o.value = ct.name;
      o.textContent = ct.name;
      citySel.appendChild(o);
    }
  };
  const currentArea = getPrefs().prayerArea;
  if (currentArea && COUNTRIES.some((c) => c.code === currentArea.countryCode)) {
    countrySel.value = currentArea.countryCode;
  }
  syncCities();
  countrySel.addEventListener('change', syncCities);
  body.append(gpsBtn, hint, countrySel, citySel);

  const actions = document.createElement('div');
  actions.className = 'dialog-actions';
  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-line';
  cancelBtn.textContent = t('close');
  cancelBtn.addEventListener('click', () => closeDialog());

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'btn-accent';
  saveBtn.textContent = t('setArea');
  saveBtn.addEventListener('click', () => {
    const c = COUNTRIES.find((x) => x.code === countrySel.value) || COUNTRIES[0];
    const ct = c.cities.find((x) => x.name === citySel.value) || c.cities[0];
    const method = METHODS[c.method] || METHODS.mwl;
    updatePrefs({
      prayerArea: {
        countryCode: c.code,
        country: c.name,
        cityName: ct.name,
        lat: ct.lat,
        lon: ct.lon,
        tz: ct.tz,
        methodId: c.method,
        asrSchool: method.asr,
        isGps: false
      }
    }, 'prayer-manual');
    onlineCheckCache = null;
    closeDialog();
    renderLedgerPlace();
  });

  actions.append(cancelBtn, saveBtn);
  openModalShell({ title: t('setArea'), bodyEl: body, footerEl: actions });
}

function formatTime(dt) {
  return dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
