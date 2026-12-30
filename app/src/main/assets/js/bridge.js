// v5.5 Native Android Bridge Adapter, Orthogonal Appearance Sync, Toast & Grid Dialog

import { getPrefs, setState } from './store.js';

let toastTimer = null;

export function initInsetsBridge() {
  window.__setInsets = (insets) => {
    if (!insets) return;
    const root = document.documentElement.style;
    root.setProperty('--safe-top', `${Math.max(0, Number(insets.top) || 0)}px`);
    root.setProperty('--safe-right', `${Math.max(0, Number(insets.right) || 0)}px`);
    root.setProperty('--safe-bottom', `${Math.max(0, Number(insets.bottom) || 0)}px`);
    root.setProperty('--safe-left', `${Math.max(0, Number(insets.left) || 0)}px`);
  };
  if (window.__pendingInsets) window.__setInsets(window.__pendingInsets);
}

export function isSystemNightMode() {
  try {
    if (window.AndroidThemeBridge && typeof window.AndroidThemeBridge.isSystemDarkMode === 'function') {
      return !!window.AndroidThemeBridge.isSystemDarkMode();
    }
  } catch (_) {}
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

export function resolvePolarity(polarityPref = getPrefs().themePolarity) {
  if (polarityPref === 'light' || polarityPref === 'dark') return polarityPref;
  return isSystemNightMode() ? 'dark' : 'light';
}

export function resolveActiveTheme(prefTheme) {
  if (prefTheme === 'day' || prefTheme === 'sepia' || prefTheme === 'night') return prefTheme;
  return isSystemNightMode() ? 'night' : 'sepia';
}

export function applyThemeToDomAndNative(override = null) {
  const prefs = getPrefs();
  let polarity = prefs.themePolarity || 'auto';
  let surface = prefs.themeSurface || 'sepia';
  let accent = prefs.themeAccent || 'terracotta';

  if (typeof override === 'string') {
    if (override === 'day') { polarity = 'light'; surface = 'ivory'; }
    else if (override === 'sepia') { polarity = 'light'; surface = 'sepia'; }
    else if (override === 'night') { polarity = 'dark'; surface = 'sepia'; }
    else if (override === 'auto-sepia') { polarity = 'auto'; }
  } else if (override && typeof override === 'object') {
    if (override.polarity) polarity = override.polarity;
    if (override.surface) surface = override.surface;
    if (override.accent) accent = override.accent;
  }

  const resolvedPolarity = resolvePolarity(polarity);
  const el = document.documentElement;
  el.setAttribute('data-polarity', resolvedPolarity);
  el.setAttribute('data-surface', surface);
  el.setAttribute('data-accent', accent);
  el.setAttribute('data-theme', resolvedPolarity === 'dark' ? 'night' : (surface === 'ivory' ? 'day' : 'sepia'));
  if (prefs.arabicLeading) el.style.setProperty('--arabic-leading', String(prefs.arabicLeading));
  if (prefs.tafsirSize) el.style.setProperty('--tafsir-size', `${prefs.tafsirSize}px`);

  setState({
    resolvedPolarity,
    resolvedTheme: resolvedPolarity === 'dark' ? 'night' : surface
  }, 'theme');

  try {
    if (window.AndroidThemeBridge && typeof window.AndroidThemeBridge.setSystemTheme === 'function') {
      const nativeMode = resolvedPolarity === 'dark' ? 'sepia-dark' : (surface === 'ivory' ? 'light' : 'sepia-light');
      window.AndroidThemeBridge.setSystemTheme(nativeMode);
    }
  } catch (_) {}
}

export function initThemeBridge(onThemeChange) {
  window.onNativeSystemNightModeChanged = () => {
    if ((getPrefs().themePolarity || 'auto') === 'auto') {
      applyThemeToDomAndNative();
      if (onThemeChange) onThemeChange();
    }
  };
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) {
      mq.addEventListener('change', () => {
        if ((getPrefs().themePolarity || 'auto') === 'auto') {
          applyThemeToDomAndNative();
          if (onThemeChange) onThemeChange();
        }
      });
    }
  }
  applyThemeToDomAndNative();
}

export function signalAppReady() {
  try {
    if (window.AndroidThemeBridge && typeof window.AndroidThemeBridge.notifyReady === 'function') {
      window.AndroidThemeBridge.notifyReady();
    }
  } catch (_) {}
  try {
    if (typeof window.__ready === 'function') window.__ready();
  } catch (_) {}
}

export function showToast(message) {
  const el = document.getElementById('appToast');
  if (!el) return;
  clearTimeout(toastTimer);
  el.textContent = message;
  el.hidden = false;
  toastTimer = setTimeout(() => {
    el.hidden = true;
    el.textContent = '';
  }, 3800);
}

export function dismissToast() {
  const el = document.getElementById('appToast');
  if (!el || el.hidden) return false;
  clearTimeout(toastTimer);
  el.hidden = true;
  el.textContent = '';
  return true;
}

let activeModalOpts = null;
let modalResizeBound = false;

function syncActiveModalSize() {
  const backdrop = document.getElementById('dialogBackdrop');
  const panel = document.getElementById('dialogPanel');
  if (!backdrop || !panel || backdrop.hidden) return;
  const head = panel.querySelector('.modal-head');
  const prog = panel.querySelector('.wizard-progress');
  const scroll = panel.querySelector('.modal-body');
  const foot = panel.querySelector('.modal-foot');

  const vh = Math.max(320, Math.round(window.innerHeight || document.documentElement.clientHeight || 640));
  const pad = 24;
  const maxH = Math.max(260, vh - pad);
  backdrop.style.height = `${vh}px`;
  panel.style.maxHeight = `${maxH}px`;

  if (!scroll) return;
  const fixedH = (head ? head.offsetHeight : 0) + (prog ? prog.offsetHeight : 0) + (foot ? foot.offsetHeight : 0);
  const availBody = Math.max(120, maxH - fixedH);

  if (activeModalOpts && activeModalOpts.full) {
    panel.style.height = `${maxH}px`;
    scroll.style.height = `${availBody}px`;
    scroll.style.maxHeight = `${availBody}px`;
    return;
  }

  panel.style.height = 'auto';
  scroll.style.height = 'auto';
  scroll.style.maxHeight = `${availBody}px`;
  const needed = fixedH + scroll.scrollHeight;
  if (needed >= maxH) {
    panel.style.height = `${maxH}px`;
    scroll.style.height = `${availBody}px`;
  }
}

export function refreshOpenModalLayout() {
  syncActiveModalSize();
  requestAnimationFrame(syncActiveModalSize);
}

export function openModalShell({
  title,
  stepMeta = null,
  progress = null,
  bodyEl,
  footerEl = null,
  onClose = null,
  wide = false,
  full = false,
  dismissOnBackdrop = true
}) {
  const backdrop = document.getElementById('dialogBackdrop');
  const panel = document.getElementById('dialogPanel');
  if (!backdrop || !panel) return;

  activeModalOpts = { onClose, full, dismissOnBackdrop };
  if (!modalResizeBound) {
    modalResizeBound = true;
    window.addEventListener('resize', syncActiveModalSize);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && activeModalOpts && activeModalOpts.dismissOnBackdrop) {
        const cb = activeModalOpts.onClose;
        closeDialog();
        if (cb) cb();
      }
    });
  }

  panel.innerHTML = '';
  panel.classList.toggle('is-wide', !!wide || !!full);
  panel.classList.toggle('is-full', !!full);

  const head = document.createElement('div');
  head.className = 'modal-head';
  const headText = document.createElement('div');
  headText.className = 'modal-head-text';
  const h = document.createElement('h2');
  h.className = 'modal-title';
  h.textContent = title || '';
  headText.appendChild(h);
  if (stepMeta) {
    const sm = document.createElement('div');
    sm.className = 'modal-step-meta';
    sm.textContent = stepMeta;
    headText.appendChild(sm);
  }
  const xBtn = document.createElement('button');
  xBtn.type = 'button';
  xBtn.className = 'icon-btn';
  xBtn.setAttribute('aria-label', 'Close');
  xBtn.innerHTML = '<svg class="icon"><use href="#i-close"/></svg>';
  xBtn.addEventListener('click', () => {
    const cb = activeModalOpts && activeModalOpts.onClose;
    closeDialog();
    if (cb) cb();
  });
  head.append(headText, xBtn);
  panel.appendChild(head);

  if (progress && progress.total > 1) {
    const bar = document.createElement('div');
    bar.className = 'wizard-progress';
    for (let i = 0; i < progress.total; i++) {
      const seg = document.createElement('span');
      seg.className = `wizard-progress-seg${i <= progress.current ? ' is-done' : ''}`;
      bar.appendChild(seg);
    }
    panel.appendChild(bar);
  }

  const scroll = document.createElement('div');
  scroll.className = 'modal-body';
  if (bodyEl) scroll.appendChild(bodyEl);
  panel.appendChild(scroll);

  if (footerEl) {
    footerEl.classList.add('modal-foot');
    panel.appendChild(footerEl);
  }

  backdrop.hidden = false;
  scroll.scrollTop = 0;
  syncActiveModalSize();
  requestAnimationFrame(syncActiveModalSize);
  setTimeout(syncActiveModalSize, 80);
}

export function showDialog({ title, body, confirmLabel = 'OK', cancelLabel = null, onConfirm = null }) {
  const p = document.createElement('p');
  p.className = 'empty-state-body';
  p.textContent = body || '';

  const foot = document.createElement('div');
  foot.className = 'dialog-actions';
  if (cancelLabel) {
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn-line';
    cancelBtn.textContent = cancelLabel;
    cancelBtn.addEventListener('click', () => closeDialog());
    foot.appendChild(cancelBtn);
  }
  const okBtn = document.createElement('button');
  okBtn.type = 'button';
  okBtn.className = 'btn-accent';
  okBtn.textContent = confirmLabel;
  okBtn.addEventListener('click', () => {
    closeDialog();
    if (onConfirm) onConfirm();
  });
  foot.appendChild(okBtn);
  openModalShell({ title, bodyEl: p, footerEl: foot });
}

export function closeDialog() {
  const backdrop = document.getElementById('dialogBackdrop');
  const panel = document.getElementById('dialogPanel');
  if (!backdrop || backdrop.hidden) return false;
  backdrop.hidden = true;
  backdrop.style.height = '';
  if (panel) {
    panel.style.height = '';
    panel.style.maxHeight = '';
    panel.classList.remove('is-full', 'is-wide');
  }
  activeModalOpts = null;
  return true;
}

export function requestCoarseLocation() {
  try {
    if (window.AndroidLocationBridge && typeof window.AndroidLocationBridge.requestTemporaryLocation === 'function') {
      window.AndroidLocationBridge.requestTemporaryLocation();
      return true;
    }
  } catch (_) {}
  return false;
}

export function updateNativeMediaState(payload) {
  try {
    if (window.AndroidMediaBridge && typeof window.AndroidMediaBridge.updateMediaState === 'function') {
      window.AndroidMediaBridge.updateMediaState(
        payload.surah, payload.verse, payload.surahName, payload.surahArabic,
        payload.reciterName, !!payload.isPlaying,
        Math.max(0, Math.round(payload.positionMs || 0)),
        Math.max(0, Math.round(payload.durationMs || 0)),
        Number(payload.playbackRate) || 1.0
      );
    }
  } catch (_) {}
}

export function stopNativeMediaNotification() {
  try {
    if (window.AndroidMediaBridge && typeof window.AndroidMediaBridge.stopMediaNotification === 'function') {
      window.AndroidMediaBridge.stopMediaNotification();
    }
  } catch (_) {}
}
