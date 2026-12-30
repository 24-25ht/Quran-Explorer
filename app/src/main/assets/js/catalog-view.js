// v5.5 Full-Screen Searchable Catalog Browser & Setup Picker (Translations, Tafsirs, Reciters)

import { getPrefs, getState, setState, updatePrefs } from './store.js';
import { dbGetAll } from './db.js';
import { t, formatNum } from './i18n.js';
import { navigateTo } from './router.js';
import { showToast } from './bridge.js';
import {
  getAllReciters, getAllTafsirs, getAllTranslations,
  getReciterCategories, getTafsirLanguages, getTranslationLanguages
} from './catalog.js';
import {
  deleteReciterAudio, deleteTafsirEdition, deleteTranslationEdition,
  isJobLive, onDownloadsUpdate, pauseJob, startOrResumeJob
} from './downloads.js';

let activeQuery = '';
let activeChip = 'all';
let subscribed = false;
let setupReturnHandler = null;
const collapsedLangs = new Set();

const CAT_LABELS = {
  murattal: 'Murattal',
  mujawwad: 'Mujawwad',
  muallim: 'Teacher / Tajweed',
  warsh: "Warsh 'an Nafi'",
  translation: 'Read-Along & Translations'
};

export function setSetupReturnHandler(fn) {
  setupReturnHandler = fn;
}

export function openCatalog(mode = 'translations', { returnToSetup = false } = {}) {
  const safeMode = ['translations', 'tafsirs', 'reciters'].includes(mode) ? mode : 'translations';
  activeQuery = '';
  activeChip = 'all';
  collapsedLangs.clear();
  setState({ catalogMode: safeMode, catalogReturnToSetup: !!returnToSetup }, 'catalog');
  navigateTo('catalog');
}

function returnToSetupPopup() {
  setState({ catalogReturnToSetup: false }, 'catalog');
  navigateTo('home', { pushHistory: false });
  if (setupReturnHandler) setTimeout(() => setupReturnHandler({ isFirstLaunch: true, resumeDraft: true }), 20);
}

let catalogRenderSeq = 0;

function patchCatalogCardProgress(meta) {
  const card = document.querySelector(`#catalogRoot [data-job-id="${meta.jobId}"]`);
  if (!card) return false;
  let track = card.querySelector('.job-track');
  if (!track) {
    track = document.createElement('div');
    track.className = 'job-track';
    track.innerHTML = '<div class="job-fill"></div>';
    const actions = card.querySelector('.catalog-item-actions');
    if (actions) card.insertBefore(track, actions);
    else card.appendChild(track);
  }
  const fill = track.querySelector('.job-fill');
  if (fill) fill.style.width = `${Math.min(100, Math.round((meta.done / Math.max(1, meta.total)) * 100))}%`;
  const dlBtn = card.querySelector('[data-job-btn]');
  if (dlBtn) dlBtn.textContent = `${t('pause')} (${formatNum(meta.done)}/${formatNum(meta.total)})`;
  return true;
}

export async function renderCatalogPlace() {
  if (!subscribed) {
    subscribed = true;
    onDownloadsUpdate((meta) => {
      const el = document.getElementById('place-catalog');
      if (!el || !el.classList.contains('is-active')) return;
      if (meta && meta.progressOnly && meta.jobId) {
        patchCatalogCardProgress(meta);
        return;
      }
      renderCatalogPlace();
    });
  }

  const seq = ++catalogRenderSeq;
  const savedScroll = window.scrollY;
  const rootContainer = document.getElementById('catalogRoot');
  if (!rootContainer) return;
  const st = getState();
  const mode = st.catalogMode || 'translations';
  const returnToSetup = !!st.catalogReturnToSetup;
  const prefs = getPrefs();
  const draft = st.setupDraft || {};

  const [jobs, ayahs, tafsirEds] = await Promise.all([
    dbGetAll('downloadJobs'), dbGetAll('ayah_audio'), dbGetAll('tafsir_editions')
  ]);
  if (seq !== catalogRenderSeq) return;
  const ctx = {
    jobById: new Map(jobs.map((j) => [j.id, j])),
    tafsirCountMap: new Map(tafsirEds.map((e) => [e.slug, Number(e.downloadedCount || 0)])),
    reciterCountMap: ayahs.reduce((m, a) => m.set(a.reciterId, (m.get(a.reciterId) || 0) + 1), new Map()),
    activeTransId: returnToSetup ? (draft.translation || prefs.translation) : prefs.translation,
    activeTafsirSlug: returnToSetup ? (draft.tafsirSlug || prefs.tafsirSlug) : prefs.tafsirSlug,
    activeReciterId: returnToSetup ? (draft.reciterId || prefs.reciterId) : prefs.reciterId,
    returnToSetup
  };

  const frag = document.createDocumentFragment();
  const hadFocus = document.activeElement?.getAttribute('data-testid') === 'catalog-search-input';
  const prevCaret = hadFocus ? document.activeElement.selectionStart : null;
  const root = frag;

  if (returnToSetup) {
    const bar = document.createElement('div');
    bar.className = 'setup-return-bar';
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'setup-return-btn';
    backBtn.setAttribute('data-testid', 'catalog-back-to-setup');
    backBtn.innerHTML = `<svg class="icon"><use href="#i-back"/></svg><span></span>`;
    backBtn.querySelector('span').textContent = t('backToSetup');
    backBtn.addEventListener('click', returnToSetupPopup);
    const hint = document.createElement('span');
    hint.className = 'ruled-row-meta';
    hint.style.color = 'inherit';
    hint.textContent = mode === 'translations' ? t('settingsTranslation') : (mode === 'tafsirs' ? t('catTafsir') : t('settingsReciter'));
    bar.append(backBtn, hint);
    root.appendChild(bar);
  }

  const modeStrip = document.createElement('div');
  modeStrip.className = 'segmented-3';
  modeStrip.style.marginBottom = '12px';
  for (const [m, label] of [
    ['translations', `${t('settingsTranslation')} (${formatNum(getAllTranslations().length)})`],
    ['tafsirs', `${t('catTafsir')} (${formatNum(getAllTafsirs().length)})`],
    ['reciters', `${t('catAudio')} (${formatNum(getAllReciters().length)})`]
  ]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `seg-btn${mode === m ? ' is-active' : ''}`;
    b.style.fontSize = '12px';
    b.textContent = label;
    b.addEventListener('click', () => {
      activeQuery = ''; activeChip = 'all';
      setState({ catalogMode: m }, 'catalog');
      renderCatalogPlace();
    });
    modeStrip.appendChild(b);
  }
  root.appendChild(modeStrip);

  const sticky = document.createElement('div');
  sticky.className = 'catalog-sticky-bar';
  const resultsWrap = document.createElement('div');
  const input = document.createElement('input');
  input.type = 'search';
  input.className = 'catalog-search-input';
  input.setAttribute('data-testid', 'catalog-search-input');
  input.value = activeQuery;
  input.placeholder = mode === 'reciters' ? t('searchReciterHint') : t('searchCatalogHint');
  input.addEventListener('input', () => { activeQuery = input.value; paintResults(resultsWrap, mode, ctx); });
  const sRow = document.createElement('div');
  sRow.className = 'catalog-search-row';
  sRow.appendChild(input);
  sticky.appendChild(sRow);

  const chipRow = document.createElement('div');
  chipRow.className = 'catalog-filter-chips';
  for (const [val, label] of buildFilterChips(mode)) {
    const c = document.createElement('button');
    c.type = 'button';
    c.className = `chip-btn${activeChip === val ? ' is-active' : ''}`;
    c.textContent = label;
    c.addEventListener('click', () => {
      activeChip = val;
      chipRow.querySelectorAll('.chip-btn').forEach((el) => el.classList.remove('is-active'));
      c.classList.add('is-active');
      paintResults(resultsWrap, mode, ctx);
    });
    chipRow.appendChild(c);
  }
  sticky.appendChild(chipRow);
  root.append(sticky, resultsWrap);
  paintResults(resultsWrap, mode, ctx);
  rootContainer.innerHTML = '';
  rootContainer.appendChild(frag);
  if (hadFocus) {
    const inp = rootContainer.querySelector('[data-testid="catalog-search-input"]');
    if (inp) { inp.focus(); if (prevCaret !== null) try { inp.setSelectionRange(prevCaret, prevCaret); } catch (_) {} }
  }
  if (savedScroll > 0) window.scrollTo(0, savedScroll);
}

function buildFilterChips(mode) {
  if (mode === 'reciters') return [...getReciterCategories(), ['downloaded', t('downloaded')]];
  const langs = mode === 'translations' ? getTranslationLanguages() : getTafsirLanguages();
  const top = ['English', 'Arabic', 'Bengali', 'Urdu', 'Indonesian', 'Turkish', 'French', 'Malay', 'Russian', 'Hindi', 'Spanish', 'German', 'Persian', 'Swahili'];
  const ordered = [...top.filter((f) => langs.some(([l]) => l === f)), ...langs.map(([l]) => l).filter((l) => !top.includes(l))];
  return [['all', 'All'], ['downloaded', t('downloaded')], ...ordered.slice(0, 24).map((l) => [l, l])];
}

function pickOrSave(ctx, patch, label) {
  showToast(label);
  if (ctx.returnToSetup) {
    setState({ setupDraft: { ...(getState().setupDraft || {}), ...patch } }, 'setup');
    returnToSetupPopup();
  } else {
    updatePrefs(patch, 'translation' in patch ? 'quick-trans' : ('tafsirSlug' in patch ? 'tafsir' : 'reciter'));
    renderCatalogPlace();
  }
}

function paintResults(wrap, mode, ctx) {
  wrap.innerHTML = '';
  const q = activeQuery.trim().toLowerCase();

  if (mode === 'translations') {
    const items = getAllTranslations().filter((it) => {
      const j = ctx.jobById.get(`trans:${it.id}`);
      if (activeChip === 'downloaded' && !it.bundled && (!j || j.state !== 'done')) return false;
      if (activeChip !== 'all' && activeChip !== 'downloaded' && it.lang !== activeChip) return false;
      return !q || `${it.lang} ${it.name} ${it.author || ''} ${it.id}`.toLowerCase().includes(q);
    });
    renderGroups(wrap, items, (x) => x.lang, (it) => {
      const jobId = `trans:${it.id}`;
      const job = ctx.jobById.get(jobId);
      const isActive = ctx.activeTransId === it.id;
      const doneFlag = !!it.bundled || (job && job.state === 'done');
      return buildCard({
        title: it.name,
        meta: `${it.lang}${it.author && it.author !== it.name ? ` · ${it.author}` : ''}${it.dir === 'rtl' ? ' · RTL' : ''}`,
        badge: isActive ? t('activeLabel') : (it.bundled ? t('bundled') : (doneFlag ? t('downloaded') : '')),
        jobId, job, doneFlag, isActive, isBundled: !!it.bundled,
        onSelect: () => pickOrSave(ctx, { translation: it.id, showTransInSurah: true }, it.name),
        onDownload: () => startOrResumeJob({ id: jobId, kind: 'translation', key: it.id, title: `${it.lang} — ${it.name}`, total: 114 }),
        onDelete: () => deleteTranslationEdition(it.id)
      });
    });
    return;
  }

  if (mode === 'tafsirs') {
    const items = getAllTafsirs().filter((it) => {
      const j = ctx.jobById.get(`tafsir:${it.slug}`);
      const c = ctx.tafsirCountMap.get(it.slug) || 0;
      if (activeChip === 'downloaded' && c < 114 && (!j || j.state !== 'done')) return false;
      if (activeChip !== 'all' && activeChip !== 'downloaded' && it.lang !== activeChip) return false;
      return !q || `${it.lang} ${it.name} ${it.author || ''} ${it.slug}`.toLowerCase().includes(q);
    });
    renderGroups(wrap, items, (x) => x.lang, (it) => {
      const jobId = `tafsir:${it.slug}`;
      const job = ctx.jobById.get(jobId);
      const ch = ctx.tafsirCountMap.get(it.slug) || 0;
      const isActive = ctx.activeTafsirSlug === it.slug;
      const doneFlag = ch >= 114 || (job && job.state === 'done');
      return buildCard({
        title: it.name,
        meta: `${it.lang}${it.author ? ` · ${it.author}` : ''}${it.qcId ? ' · Rich HTML' : ''}${ch > 0 ? ` · ${formatNum(ch)}/114` : ''}`,
        badge: isActive ? t('activeLabel') : (doneFlag ? t('downloaded') : ''),
        jobId, job, doneFlag, isActive, isBundled: false,
        onSelect: () => pickOrSave(ctx, { tafsirSlug: it.slug }, it.name),
        onDownload: () => startOrResumeJob({ id: jobId, kind: 'tafsir', key: it.slug, title: it.name, total: 114 }),
        onDelete: () => deleteTafsirEdition(it.slug)
      });
    });
    return;
  }

  const items = getAllReciters().filter((it) => {
    const j = ctx.jobById.get(`reciter:${it.id}`);
    const c = ctx.reciterCountMap.get(it.id) || 0;
    if (activeChip === 'downloaded' && c === 0 && (!j || j.state !== 'done')) return false;
    if (activeChip !== 'all' && activeChip !== 'downloaded' && it.category !== activeChip) return false;
    return !q || `${it.name} ${it.arabic || ''} ${it.style || ''} ${it.category || ''} ${it.bitrate || ''}`.toLowerCase().includes(q);
  });
  renderGroups(wrap, items, (x) => CAT_LABELS[x.category] || 'Reciters', (it) => {
    const jobId = `reciter:${it.id}`;
    const job = ctx.jobById.get(jobId);
    const c = ctx.reciterCountMap.get(it.id) || 0;
    const isActive = ctx.activeReciterId === it.id;
    const doneFlag = !!(job && job.state === 'done');
    return buildCard({
      title: it.name,
      meta: `${it.arabic || ''} · ${it.style || it.category} · ${it.bitrate || ''}${c > 0 ? ` · ${formatNum(c)} ayahs` : ''}`,
      badge: isActive ? t('activeLabel') : (doneFlag ? t('downloaded') : ''),
      jobId, job, doneFlag, isActive, isBundled: false,
      onSelect: () => pickOrSave(ctx, { reciterId: it.id }, it.name),
      onDownload: () => startOrResumeJob({ id: jobId, kind: 'reciter', key: it.id, title: it.name, total: 114 }),
      onDelete: () => deleteReciterAudio(it.id)
    });
  });
}

function renderGroups(wrap, items, groupFn, cardFn) {
  if (!items.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state-body';
    empty.style.paddingBlock = '24px';
    empty.textContent = t('searchNoResults');
    wrap.appendChild(empty);
    return;
  }
  const groups = new Map();
  for (const it of items) {
    const g = groupFn(it);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(it);
  }
  for (const gKey of [...groups.keys()].sort((a, b) => a.localeCompare(b))) {
    const list = groups.get(gKey);
    const box = document.createElement('div');
    box.className = 'catalog-lang-group';
    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'catalog-lang-head';
    const isCollapsed = collapsedLangs.has(gKey) && !activeQuery.trim();
    head.innerHTML = `<span></span><span class="ruled-row-meta tabular">${formatNum(list.length)} ${isCollapsed ? '+' : '-'}</span>`;
    head.children[0].textContent = gKey;
    head.addEventListener('click', () => {
      if (collapsedLangs.has(gKey)) collapsedLangs.delete(gKey);
      else collapsedLangs.add(gKey);
      renderCatalogPlace();
    });
    box.appendChild(head);
    if (!isCollapsed) list.forEach((item) => box.appendChild(cardFn(item)));
    wrap.appendChild(box);
  }
}

function buildCard({ title, meta, badge, jobId, job, doneFlag, isActive, isBundled, onSelect, onDownload, onDelete }) {
  const card = document.createElement('div');
  card.className = 'catalog-item-card';
  card.setAttribute('data-job-id', jobId);
  const top = document.createElement('div');
  top.className = 'catalog-item-top';
  const info = document.createElement('div');
  info.className = 'ruled-row-main';
  info.innerHTML = `<div class="catalog-item-title"></div><div class="catalog-item-meta"></div>`;
  info.querySelector('.catalog-item-title').textContent = title;
  info.querySelector('.catalog-item-meta').textContent = meta;
  top.appendChild(info);
  if (badge) {
    const b = document.createElement('span');
    b.className = 'catalog-item-badge';
    b.textContent = badge;
    top.appendChild(b);
  }
  card.appendChild(top);

  const live = isJobLive(jobId);
  const doneCount = job ? Number(job.done || 0) : 0;
  if (live || (job && !doneFlag && doneCount > 0)) {
    const track = document.createElement('div');
    track.className = 'job-track';
    const fill = document.createElement('div');
    fill.className = 'job-fill';
    fill.style.width = `${Math.min(100, Math.round((doneCount / 114) * 100))}%`;
    track.appendChild(fill);
    card.appendChild(track);
  }

  const actions = document.createElement('div');
  actions.className = 'catalog-item-actions';
  const useBtn = document.createElement('button');
  useBtn.type = 'button';
  useBtn.className = isActive ? 'btn-accent' : 'btn-line';
  useBtn.textContent = isActive ? t('activeLabel') : t('useThis');
  useBtn.addEventListener('click', onSelect);
  actions.appendChild(useBtn);

  if (!isBundled) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-text';
    btn.setAttribute('data-job-btn', '1');
    if (doneFlag) { btn.textContent = t('delete'); btn.addEventListener('click', onDelete); }
    else if (live) { btn.textContent = `${t('pause')} (${formatNum(doneCount)}/114)`; btn.addEventListener('click', () => pauseJob(jobId)); }
    else if (job && doneCount > 0) { btn.textContent = `${t('resume')} (${formatNum(doneCount)}/114)`; btn.addEventListener('click', onDownload); }
    else { btn.textContent = t('download'); btn.addEventListener('click', onDownload); }
    actions.appendChild(btn);
  }
  card.appendChild(actions);
  return card;
}
