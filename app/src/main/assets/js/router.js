// v5.5 Place Router, Branded Top App Bar with Center Search & Deterministic Android Back Handler

import { getPrefs, getState, setState } from './store.js';
import { t } from './i18n.js';
import { closeDialog, dismissToast } from './bridge.js';
import { openQuickSettingsDialog } from './quick-settings.js';

const PLACE_TITLES = {
  home: 'appTitle',
  leaf: 'navLeaf',
  listen: 'navListen',
  prayer: 'navPrayer',
  library: 'navLibrary',
  search: 'navSearch',
  settings: 'navSettings',
  about: 'navAbout',
  planner: 'navPlanner',
  study: 'navStudy',
  tajweed: 'navTajweed',
  catalog: 'navLibrary'
};

const hooks = {
  onPlaceEnter: null,
  onPlaceLeave: null,
  onCloseMargin: null,
  onCloseReveal: null,
  onCloseDrawer: null
};

let headSearchWired = false;
let searchRenderTrigger = null;

export function registerRouterHooks(map) {
  Object.assign(hooks, map);
}

export function registerHeadSearchTrigger(fn) {
  searchRenderTrigger = fn;
}

export function syncHeadSearchBar(value = null) {
  const input = document.getElementById('headSearchInput');
  const clearBtn = document.getElementById('headSearchClear');
  if (!input) return;
  if (value !== null && input.value !== value) input.value = value;
  if (clearBtn) clearBtn.hidden = !input.value.trim();
}

export function wireHeadSearchBar() {
  if (headSearchWired) return;
  const input = document.getElementById('headSearchInput');
  const clearBtn = document.getElementById('headSearchClear');
  if (!input) return;
  headSearchWired = true;

  input.addEventListener('input', () => {
    const val = input.value;
    setState({ searchDraft: val }, 'search-draft');
    if (clearBtn) clearBtn.hidden = !val.trim();
    if (val.trim().length > 0 && getState().place !== 'search') {
      navigateTo('search');
    } else if (getState().place === 'search' && searchRenderTrigger) {
      searchRenderTrigger(val);
    }
  });

  input.addEventListener('focus', () => {
    if (getState().place !== 'search' && input.value.trim().length > 0) {
      navigateTo('search');
    }
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (getState().place !== 'search') navigateTo('search');
      else if (searchRenderTrigger) searchRenderTrigger(input.value);
    }
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      input.value = '';
      clearBtn.hidden = true;
      setState({ searchDraft: '' }, 'search-draft');
      if (getState().place === 'search' && searchRenderTrigger) searchRenderTrigger('');
      input.focus();
    });
  }
}

export function renderHeadCornerActions() {
  const actionsEl = document.getElementById('headActions');
  if (!actionsEl) return;
  actionsEl.innerHTML = '';
  const cornerBtns = [
    ['i-download', t('navLibrary'), 'head-library-btn', () => navigateTo('library')],
    ['i-settings', t('quickSettings'), 'head-quick-settings-btn', () => openQuickSettingsDialog()]
  ];
  for (const [iconId, label, testId, onClick] of cornerBtns) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'icon-btn';
    b.setAttribute('aria-label', label);
    b.setAttribute('data-testid', testId);
    b.innerHTML = `<svg class="icon"><use href="#${iconId}"/></svg>`;
    b.addEventListener('click', onClick);
    actionsEl.appendChild(b);
  }
}

export function navigateTo(place, { pushHistory = true } = {}) {
  const target = PLACE_TITLES[place] ? place : 'home';
  const prev = getState().place;

  if (prev && prev !== target && hooks.onPlaceLeave) {
    hooks.onPlaceLeave(prev);
  }

  const history = [...getState().placeHistory];
  if (pushHistory && prev && prev !== target) {
    history.push(prev);
    if (history.length > 12) history.shift();
  }

  document.querySelectorAll('.place').forEach((el) => {
    el.classList.toggle('is-active', el.id === `place-${target}`);
  });

  const isPureLeaf = target === 'leaf' && getPrefs().readingMode !== 'surah';
  const head = document.getElementById('runningHead');
  const titleEl = document.getElementById('headTitle');
  if (head) {
    head.hidden = isPureLeaf;
    if (titleEl && !isPureLeaf) {
      titleEl.textContent = t(PLACE_TITLES[target]);
    }
    if (!isPureLeaf) {
      wireHeadSearchBar();
      renderHeadCornerActions();
      if (target === 'search') {
        syncHeadSearchBar(getState().searchDraft || '');
      } else {
        if (getState().searchDraft) setState({ searchDraft: '' }, 'search-clear');
        syncHeadSearchBar('');
      }
    }
  }

  setState({ place: target, placeHistory: history }, 'route');
  window.scrollTo(0, 0);

  if (hooks.onPlaceEnter) {
    hooks.onPlaceEnter(target);
  }
}

export function initBackHandler() {
  window.handleAndroidBack = () => {
    if (dismissToast()) return true;
    if (closeDialog()) return true;

    const st = getState();
    if (st.marginAyah && hooks.onCloseMargin) {
      hooks.onCloseMargin();
      return true;
    }
    if (st.revealOpen && hooks.onCloseReveal) {
      hooks.onCloseReveal();
      return true;
    }
    if (st.drawerOpen && hooks.onCloseDrawer) {
      hooks.onCloseDrawer();
      return true;
    }
    if (st.placeHistory.length > 0) {
      const history = [...st.placeHistory];
      const prevPlace = history.pop();
      setState({ placeHistory: history }, 'back');
      navigateTo(prevPlace, { pushHistory: false });
      return true;
    }
    if (st.place !== 'home') {
      navigateTo('home', { pushHistory: false });
      return true;
    }
    return false;
  };
}
