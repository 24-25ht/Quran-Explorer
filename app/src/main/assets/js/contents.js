// v5.0 Organized Menu & Contents Book Index Drawer (Categorized Menu, Filtered Surahs 114, Juz/Hizb 30, Saved)

import { getPrefs, getState, setState } from './store.js';
import { dataCache, dbDelete, dbGetAll, getPageData, getSurahMeta } from './db.js';
import { t, formatNum } from './i18n.js';
import { navigateTo } from './router.js';
import { openPage, openSurah } from './leaf.js';
import { openPageJumpDialog } from './home.js';

let surahFilterText = '';

export function initContentsDrawer() {
  document.getElementById('headContentsBtn')?.addEventListener('click', () => toggleDrawer(true));
  document.getElementById('headHomeBtn')?.addEventListener('click', () => navigateTo('home'));
  document.getElementById('drawerCloseBtn')?.addEventListener('click', () => toggleDrawer(false));
  document.getElementById('drawerScrim')?.addEventListener('click', () => toggleDrawer(false));
  renderDrawerTabs();
}

export function toggleDrawer(open, tabName = null) {
  const drawer = document.getElementById('contentsDrawer');
  const scrim = document.getElementById('drawerScrim');
  if (!drawer || !scrim) return;

  const targetOpen = typeof open === 'boolean' ? open : !getState().drawerOpen;
  if (tabName) setState({ drawerTab: tabName }, 'drawer-tab');

  drawer.classList.toggle('is-open', targetOpen);
  scrim.classList.toggle('is-open', targetOpen);
  drawer.setAttribute('aria-hidden', String(!targetOpen));
  scrim.setAttribute('aria-hidden', String(!targetOpen));
  setState({ drawerOpen: targetOpen }, 'drawer');

  if (targetOpen) {
    renderDrawerTabs();
    renderDrawerBody();
  }
}

function renderDrawerTabs() {
  const wrap = document.getElementById('drawerTabs');
  if (!wrap) return;
  const active = getState().drawerTab || 'index';
  const tabs = [
    ['index', t('tabContents')],
    ['surahs', t('tabSurahs')],
    ['juz', t('tabJuz')],
    ['saved', t('tabBookmarks')]
  ];
  wrap.innerHTML = '';
  for (const [id, label] of tabs) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `drawer-tab${active === id ? ' is-active' : ''}`;
    btn.textContent = label;
    btn.addEventListener('click', () => {
      setState({ drawerTab: id }, 'drawer-tab');
      renderDrawerTabs();
      renderDrawerBody();
    });
    wrap.appendChild(btn);
  }
}

function mkDrawerNavRow(iconId, title, meta, action) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ruled-row';
  btn.innerHTML = `
    <span class="ruled-row-main drawer-row-lead">
      <svg class="icon"><use href="#${iconId}"/></svg>
      <span class="ruled-row-title"></span>
    </span>
    <span class="ruled-row-meta tabular"></span>`;
  btn.querySelector('.ruled-row-title').textContent = title;
  btn.querySelector('.ruled-row-meta').textContent = meta || '';
  btn.addEventListener('click', action);
  return btn;
}

function mkDrawerHead(text) {
  const h = document.createElement('div');
  h.className = 'section-head';
  h.textContent = text;
  return h;
}

export async function renderDrawerBody() {
  const body = document.getElementById('drawerBody');
  if (!body) return;
  const tab = getState().drawerTab || 'index';
  body.innerHTML = '';

  if (tab === 'index') {
    const prefs = getPrefs();
    const groups = [
      [t('groupReading'), [
        ['i-home', t('navHome'), '', () => { toggleDrawer(false); navigateTo('home'); }],
        ['i-book', t('continueReading'), `${t('pageLabel')} ${formatNum(prefs.currentPage)}`, () => { toggleDrawer(false); openPage(prefs.currentPage); }],
        ['i-book', t('allSurahs'), formatNum(114), () => { setState({ drawerTab: 'surahs' }, 'drawer-tab'); renderDrawerTabs(); renderDrawerBody(); }],
        ['i-book', t('allJuz'), formatNum(30), () => { setState({ drawerTab: 'juz' }, 'drawer-tab'); renderDrawerTabs(); renderDrawerBody(); }],
        ['i-sliders', t('jumpToPage'), '1-604', () => { toggleDrawer(false); openPageJumpDialog(); }],
        ['i-bookmark', t('revealBookmarks'), '', () => { setState({ drawerTab: 'saved' }, 'drawer-tab'); renderDrawerTabs(); renderDrawerBody(); }]
      ]],
      [t('groupStudy'), [
        ['i-trans', t('navStudy'), '', () => { toggleDrawer(false); navigateTo('study'); }],
        ['i-clock', t('navPlanner'), '', () => { toggleDrawer(false); navigateTo('planner'); }],
        ['i-theme', t('navTajweed'), '', () => { toggleDrawer(false); navigateTo('tajweed'); }]
      ]],
      [t('groupWorship'), [
        ['i-play', t('navListen'), '', () => { toggleDrawer(false); navigateTo('listen'); }],
        ['i-clock', t('navPrayer'), '', () => { toggleDrawer(false); navigateTo('prayer'); }]
      ]],
      [t('groupTools'), [
        ['i-search', t('navSearch'), '', () => { toggleDrawer(false); navigateTo('search'); }],
        ['i-download', t('navLibrary'), '', () => { toggleDrawer(false); navigateTo('library'); }],
        ['i-settings', t('navSettings'), '', () => { toggleDrawer(false); navigateTo('settings'); }],
        ['i-more', t('navAbout'), '', () => { toggleDrawer(false); navigateTo('about'); }]
      ]]
    ];

    for (const [heading, items] of groups) {
      body.appendChild(mkDrawerHead(heading));
      const list = document.createElement('div');
      list.className = 'ruled-list';
      for (const [iconId, title, meta, action] of items) {
        list.appendChild(mkDrawerNavRow(iconId, title, meta, action));
      }
      body.appendChild(list);
    }
    return;
  }

  if (tab === 'surahs') {
    const filterWrap = document.createElement('div');
    filterWrap.className = 'drawer-filter-wrap';
    const input = document.createElement('input');
    input.type = 'search';
    input.className = 'input-line';
    input.placeholder = t('filterSurahs');
    input.value = surahFilterText;
    input.setAttribute('aria-label', t('filterSurahs'));
    filterWrap.appendChild(input);
    body.appendChild(filterWrap);

    const list = document.createElement('div');
    list.className = 'ruled-list';
    body.appendChild(list);

    const drawSurahRows = () => {
      list.innerHTML = '';
      const q = surahFilterText.trim().toLowerCase();
      for (const s of dataCache.surahs) {
        if (q && !String(s.n).includes(q) && !s.name.toLowerCase().includes(q) && !s.english.toLowerCase().includes(q) && !s.arabic.includes(q)) {
          continue;
        }
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'ruled-row';
        const rev = s.revelation === 'madinah' ? t('medinan') : t('meccan');
        row.innerHTML = `
          <span class="ruled-row-main">
            <div class="ruled-row-title"></div>
            <div class="ruled-row-sub"></div>
          </span>
          <span class="ruled-row-meta tabular"></span>`;
        row.querySelector('.ruled-row-title').textContent = `${formatNum(s.n)}. ${s.name} · ${s.arabic}`;
        row.querySelector('.ruled-row-sub').textContent = `${s.english} · ${rev} · ${formatNum(s.verses)} ${t('versesLabel')}`;
        row.querySelector('.ruled-row-meta').textContent = `${t('pageLabel')} ${formatNum(s.pages[0])}`;
        row.addEventListener('click', () => {
          toggleDrawer(false);
          openSurah(s.n, 1);
        });
        list.appendChild(row);
      }
    };
    input.addEventListener('input', () => {
      surahFilterText = input.value;
      drawSurahRows();
    });
    drawSurahRows();
    return;
  }

  if (tab === 'juz') {
    const juzStarts = new Map();
    for (const pd of dataCache.pages) {
      for (const vk of pd.ayahs) {
        const entry = dataCache.uthmani[vk];
        if (entry && !juzStarts.has(entry.j)) {
          juzStarts.set(entry.j, { page: pd.page, key: vk, hizb: entry.h });
        }
      }
    }
    const list = document.createElement('div');
    list.className = 'ruled-list';
    for (let j = 1; j <= 30; j++) {
      const info = juzStarts.get(j) || { page: 1, key: '1:1', hizb: (j - 1) * 2 + 1 };
      const sm = getSurahMeta(Number(info.key.split(':')[0]));
      const hStart = (j - 1) * 2 + 1;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'ruled-row';
      row.innerHTML = `
        <span class="ruled-row-main">
          <div class="ruled-row-title"></div>
          <div class="ruled-row-sub"></div>
        </span>
        <span class="ruled-row-meta tabular"></span>`;
      row.querySelector('.ruled-row-title').textContent = `${t('juzLabel')} ${formatNum(j)} · ${t('hizbLabel')} ${formatNum(hStart)}-${formatNum(hStart + 1)}`;
      row.querySelector('.ruled-row-sub').textContent = `${sm ? sm.name : ''} (${info.key})`;
      row.querySelector('.ruled-row-meta').textContent = `${t('pageLabel')} ${formatNum(info.page)}`;
      row.addEventListener('click', () => {
        toggleDrawer(false);
        openPage(info.page, info.key);
      });
      list.appendChild(row);
    }
    body.appendChild(list);
    return;
  }

  // Saved (Bookmarks + Reading History)
  const [bookmarks, history] = await Promise.all([dbGetAll('bookmarks'), dbGetAll('readingLog')]);
  bookmarks.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  history.sort((a, b) => (b.ts || 0) - (a.ts || 0));

  body.appendChild(mkDrawerHead(t('revealBookmarks')));
  if (!bookmarks.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state-body';
    empty.textContent = t('noBookmarks');
    body.appendChild(empty);
  } else {
    const list = document.createElement('div');
    list.className = 'ruled-list';
    for (const bm of bookmarks) {
      const targetAyah = bm.ayahKey || bm.key;
      const [sNum] = targetAyah.split(':').map(Number);
      const sm = getSurahMeta(sNum);
      const row = document.createElement('div');
      row.className = 'ruled-row';
      const main = document.createElement('button');
      main.type = 'button';
      main.className = 'ruled-row-main';
      main.innerHTML = `<div class="ruled-row-title"></div><div class="ruled-row-sub tabular"></div>`;
      main.querySelector('.ruled-row-title').textContent = bm.isPageMark
        ? `${t('pageLabel')} ${formatNum(bm.page || 1)} · ${sm ? sm.name : ''}`
        : `${sm ? sm.name : 'Surah'} ${targetAyah}`;
      main.querySelector('.ruled-row-sub').textContent = `${t('pageLabel')} ${formatNum(bm.page || 1)}`;
      main.addEventListener('click', () => {
        toggleDrawer(false);
        openPage(bm.page || 1, bm.isPageMark ? null : targetAyah);
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn-text';
      del.textContent = t('delete');
      del.addEventListener('click', async () => {
        await dbDelete('bookmarks', bm.key);
        renderDrawerBody();
      });
      row.append(main, del);
      list.appendChild(row);
    }
    body.appendChild(list);
  }

  body.appendChild(mkDrawerHead(t('continueReading')));
  if (!history.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state-body';
    empty.textContent = t('noHistory');
    body.appendChild(empty);
  } else {
    const list = document.createElement('div');
    list.className = 'ruled-list';
    for (const h of history.slice(0, 12)) {
      const sm = getSurahMeta(h.surah || 1);
      const pd = getPageData(h.page);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'ruled-row';
      row.innerHTML = `<span class="ruled-row-main"><div class="ruled-row-title"></div><div class="ruled-row-sub"></div></span>`;
      row.querySelector('.ruled-row-title').textContent = `${t('pageLabel')} ${formatNum(h.page)}`;
      row.querySelector('.ruled-row-sub').textContent = `${sm ? sm.name : ''} · ${t('juzLabel')} ${formatNum(pd ? pd.juz : 1)}`;
      row.addEventListener('click', () => {
        toggleDrawer(false);
        openPage(h.page);
      });
      list.appendChild(row);
    }
    body.appendChild(list);
  }
}
