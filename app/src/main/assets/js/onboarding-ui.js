// v5.5 Shared DOM builders for the Setup Wizard steps

export function mkStepHead(title, sub) {
  const d = document.createElement('div');
  d.className = 'wizard-step-head';
  d.innerHTML = '<h3 class="wizard-step-title"></h3><p class="wizard-step-sub"></p>';
  d.querySelector('.wizard-step-title').textContent = title;
  d.querySelector('.wizard-step-sub').textContent = sub;
  return d;
}

export function mkLabel(text) {
  const el = document.createElement('div');
  el.className = 'qs-group-label';
  el.textContent = text;
  return el;
}

export function mkMetaSpan(text) {
  const s = document.createElement('div');
  s.className = 'ruled-row-meta tabular';
  s.textContent = text;
  return s;
}

export function mkSeg(label, active, testId, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `seg-btn${active ? ' is-active' : ''}`;
  b.setAttribute('data-testid', testId);
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

export function mkChip(label, active, testId, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `chip-btn${active ? ' is-active' : ''}`;
  if (testId) b.setAttribute('data-testid', testId);
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

export function mkChipRow(entries) {
  const row = document.createElement('div');
  row.className = 'chip-strip';
  for (const [label, active, testId, fn] of entries) {
    row.appendChild(mkChip(label, active, testId, fn));
  }
  return row;
}

export function mkRedirectRow(label, value, testId, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'setup-picker-row';
  btn.setAttribute('data-testid', testId);
  btn.innerHTML = '<span class="setup-picker-main"><div class="setup-picker-lbl"></div><div class="setup-picker-val"></div></span><span class="setup-picker-cta">Choose &rsaquo;</span>';
  btn.querySelector('.setup-picker-lbl').textContent = label;
  btn.querySelector('.setup-picker-val').textContent = value;
  btn.addEventListener('click', onClick);
  return btn;
}

export function mkCheckRow(title, sub, checked, onChange) {
  const row = document.createElement('label');
  row.className = 'picker-check-row';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.className = 'picker-checkbox';
  cb.checked = !!checked;
  cb.addEventListener('change', () => onChange(cb.checked));
  const txt = document.createElement('span');
  txt.className = 'ruled-row-main';
  const tEl = document.createElement('div');
  tEl.className = 'ruled-row-title';
  tEl.textContent = title;
  const sEl = document.createElement('div');
  sEl.className = 'ruled-row-sub';
  sEl.textContent = sub;
  txt.append(tEl, sEl);
  row.append(cb, txt);
  return row;
}
