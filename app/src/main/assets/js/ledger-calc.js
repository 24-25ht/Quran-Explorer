// v5.0 The Ledger: Astronomical Solar Prayer Calculation, Methods & Universal Country Presets

export const METHODS = {
  bangladesh_ifb: { id: 'bangladesh_ifb', name: 'Islamic Foundation Bangladesh (IFB)', aladhanId: 1, fajr: 18.0, isha: 18.0, ishaMin: null, maghribOffset: 1, asr: 'hanafi' },
  karachi: { id: 'karachi', name: 'Univ. of Islamic Sciences, Karachi', aladhanId: 1, fajr: 18.0, isha: 18.0, ishaMin: null, maghribOffset: 1, asr: 'hanafi' },
  kemenag: { id: 'kemenag', name: 'KEMENAG Indonesia', aladhanId: 20, fajr: 20.0, isha: 18.0, ishaMin: null, maghribOffset: 2, asr: 'standard' },
  jakim: { id: 'jakim', name: 'JAKIM Malaysia / MUIS', aladhanId: 17, fajr: 20.0, isha: 18.0, ishaMin: null, maghribOffset: 1, asr: 'standard' },
  umm_alqura: { id: 'umm_alqura', name: 'Umm al-Qura University', aladhanId: 4, fajr: 18.5, isha: null, ishaMin: 90, maghribOffset: 0, asr: 'standard' },
  gulf_uae: { id: 'gulf_uae', name: 'UAE / Gulf Authority (GAIAE)', aladhanId: 16, fajr: 19.5, isha: null, ishaMin: 90, maghribOffset: 0, asr: 'standard' },
  qatar: { id: 'qatar', name: 'Qatar Calendar House', aladhanId: 10, fajr: 18.5, isha: null, ishaMin: 90, maghribOffset: 0, asr: 'standard' },
  egypt: { id: 'egypt', name: 'Egyptian General Authority of Survey', aladhanId: 5, fajr: 19.5, isha: 17.5, ishaMin: null, maghribOffset: 0, asr: 'standard' },
  diyanet: { id: 'diyanet', name: 'Diyanet Turkey', aladhanId: 13, fajr: 18.0, isha: 17.0, ishaMin: null, maghribOffset: 3, asr: 'standard' },
  mwl: { id: 'mwl', name: 'Muslim World League (MWL)', aladhanId: 3, fajr: 18.0, isha: 17.0, ishaMin: null, maghribOffset: 0, asr: 'standard' },
  isna: { id: 'isna', name: 'ISNA (North America)', aladhanId: 2, fajr: 15.0, isha: 15.0, ishaMin: null, maghribOffset: 0, asr: 'standard' }
};

export const COUNTRIES = [
  { code: 'BD', name: 'Bangladesh', method: 'bangladesh_ifb', cities: [{ name: 'Dhaka', lat: 23.8103, lon: 90.4125, tz: 6 }, { name: 'Chattogram', lat: 22.3569, lon: 91.7832, tz: 6 }, { name: 'Sylhet', lat: 24.8949, lon: 91.8687, tz: 6 }] },
  { code: 'IN', name: 'India', method: 'karachi', cities: [{ name: 'New Delhi', lat: 28.6139, lon: 77.2090, tz: 5.5 }, { name: 'Mumbai', lat: 19.0760, lon: 72.8777, tz: 5.5 }, { name: 'Kolkata', lat: 22.5726, lon: 88.3639, tz: 5.5 }, { name: 'Hyderabad', lat: 17.3850, lon: 78.4867, tz: 5.5 }] },
  { code: 'PK', name: 'Pakistan', method: 'karachi', cities: [{ name: 'Karachi', lat: 24.8607, lon: 67.0011, tz: 5 }, { name: 'Lahore', lat: 31.5204, lon: 74.3587, tz: 5 }, { name: 'Islamabad', lat: 33.6844, lon: 73.0479, tz: 5 }] },
  { code: 'AE', name: 'United Arab Emirates', method: 'gulf_uae', cities: [{ name: 'Dubai', lat: 25.2048, lon: 55.2708, tz: 4 }, { name: 'Abu Dhabi', lat: 24.4539, lon: 54.3773, tz: 4 }, { name: 'Sharjah', lat: 25.3463, lon: 55.4209, tz: 4 }] },
  { code: 'SA', name: 'Saudi Arabia', method: 'umm_alqura', cities: [{ name: 'Makkah', lat: 21.3891, lon: 39.8579, tz: 3 }, { name: 'Madinah', lat: 24.5247, lon: 39.5692, tz: 3 }, { name: 'Riyadh', lat: 24.7136, lon: 46.6753, tz: 3 }] },
  { code: 'QA', name: 'Qatar', method: 'qatar', cities: [{ name: 'Doha', lat: 25.2854, lon: 51.5310, tz: 3 }, { name: 'Al Wakrah', lat: 25.1715, lon: 51.6034, tz: 3 }] },
  { code: 'ID', name: 'Indonesia', method: 'kemenag', cities: [{ name: 'Jakarta', lat: -6.2088, lon: 106.8456, tz: 7 }, { name: 'Surabaya', lat: -7.2575, lon: 112.7521, tz: 7 }, { name: 'Bandung', lat: -6.9175, lon: 107.6191, tz: 7 }] },
  { code: 'MY', name: 'Malaysia', method: 'jakim', cities: [{ name: 'Kuala Lumpur', lat: 3.1390, lon: 101.6869, tz: 8 }, { name: 'George Town', lat: 5.4141, lon: 100.3288, tz: 8 }] },
  { code: 'EG', name: 'Egypt', method: 'egypt', cities: [{ name: 'Cairo', lat: 30.0444, lon: 31.2357, tz: 2 }, { name: 'Alexandria', lat: 31.2001, lon: 29.9187, tz: 2 }] },
  { code: 'TR', name: 'Turkey', method: 'diyanet', cities: [{ name: 'Istanbul', lat: 41.0082, lon: 28.9784, tz: 3 }, { name: 'Ankara', lat: 39.9334, lon: 32.8597, tz: 3 }] },
  { code: 'GB', name: 'United Kingdom', method: 'mwl', cities: [{ name: 'London', lat: 51.5074, lon: -0.1278, tz: 0 }, { name: 'Birmingham', lat: 52.4862, lon: -1.8904, tz: 0 }] },
  { code: 'US', name: 'United States', method: 'isna', cities: [{ name: 'New York', lat: 40.7128, lon: -74.0060, tz: -5 }, { name: 'Chicago', lat: 41.8781, lon: -87.6298, tz: -6 }, { name: 'Los Angeles', lat: 34.0522, lon: -118.2437, tz: -8 }] },
  { code: 'CA', name: 'Canada', method: 'isna', cities: [{ name: 'Toronto', lat: 43.6532, lon: -79.3832, tz: -5 }, { name: 'Vancouver', lat: 49.2827, lon: -123.1207, tz: -8 }] }
];

const COUNTRY_METHOD_EXTRA = {
  KW: 'umm_alqura', BH: 'umm_alqura', OM: 'gulf_uae', JO: 'egypt', SY: 'egypt', LB: 'egypt',
  SD: 'egypt', IQ: 'egypt', MA: 'mwl', DZ: 'mwl', TN: 'mwl', FR: 'mwl', DE: 'mwl',
  SG: 'jakim', BN: 'jakim', AU: 'mwl', NZ: 'mwl', NG: 'egypt', ZA: 'egypt', AF: 'karachi'
};

export function getLocalDateKey(date = new Date()) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function resolveCountryMethod(countryCode, lat = 0, lon = 0) {
  const code = String(countryCode || '').toUpperCase();
  const exact = COUNTRIES.find((c) => c.code === code);
  if (exact) return exact.method;
  if (COUNTRY_METHOD_EXTRA[code]) return COUNTRY_METHOD_EXTRA[code];
  if (lon >= -170 && lon <= -50) return 'isna';
  if (lat >= 12 && lat <= 35 && lon >= 34 && lon <= 60) return 'umm_alqura';
  if (lat >= -12 && lat <= 10 && lon >= 94 && lon <= 141) return 'kemenag';
  if (lat >= 5 && lat <= 37 && lon >= 60 && lon <= 93) return 'karachi';
  return 'mwl';
}

export function calculateSolarTimings(date, area) {
  const method = METHODS[area.methodId] || METHODS.mwl;
  const lat = Number(area.lat) || 0;
  const lon = Number(area.lon) || 0;
  const tz = typeof area.tz === 'number' ? area.tz : (-new Date(date).getTimezoneOffset() / 60);
  const asrFactor = (area.asrSchool || method.asr) === 'hanafi' ? 2 : 1;

  const d = new Date(date);
  const y0 = d.getFullYear();
  const m0 = d.getMonth() + 1;
  const day0 = d.getDate();
  const norm = (a) => ((a % 360) + 360) % 360;
  const rad = (a) => (a * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;

  const a = Math.floor((14 - m0) / 12);
  const y = y0 + 4800 - a;
  const m = m0 + 12 * a - 3;
  const jdn = day0 + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  const jd = jdn + (12 - tz) / 24;
  const dDays = jd - 2451545.0;
  const g = norm(357.529 + 0.98560028 * dDays);
  const q = norm(280.459 + 0.98564736 * dDays);
  const L = norm(q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g)));
  const e = 23.439 - 0.00000036 * dDays;
  const dec = Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)));
  const raDeg = norm(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))));
  let eqt = q / 15 - raDeg / 15;
  if (eqt > 12) eqt -= 24;
  if (eqt < -12) eqt += 24;

  const noon = 12 + tz - lon / 15 - eqt;
  const hourForAngle = (ang, after) => {
    const phi = rad(lat);
    const cosH = (Math.sin(rad(ang)) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
    if (cosH < -1 || cosH > 1) return noon;
    const h = deg(Math.acos(cosH)) / 15;
    return after ? noon + h : noon - h;
  };
  const asrAng = deg(Math.atan(1 / (asrFactor + Math.tan(Math.abs(rad(lat) - dec)))));

  const fajrH = hourForAngle(-method.fajr, false);
  const sunriseH = hourForAngle(-0.833, false);
  const dhuhrH = noon + 2 / 60;
  const asrH = hourForAngle(asrAng, true);
  const maghribH = hourForAngle(-0.833, true) + (method.maghribOffset || 0) / 60;
  const ishaH = method.ishaMin ? maghribH + method.ishaMin / 60 : hourForAngle(-(method.isha || 17), true);

  const toLocalDate = (decH) => {
    const totalMin = ((Math.round(decH * 60) % 1440) + 1440) % 1440;
    return new Date(y0, m0 - 1, day0, Math.floor(totalMin / 60), totalMin % 60, 0, 0);
  };

  return {
    fajr: toLocalDate(fajrH),
    sunrise: toLocalDate(sunriseH),
    dhuhr: toLocalDate(dhuhrH),
    asr: toLocalDate(asrH),
    maghrib: toLocalDate(maghribH),
    isha: toLocalDate(ishaH),
    methodName: method.name,
    asrSchool: area.asrSchool || method.asr
  };
}
