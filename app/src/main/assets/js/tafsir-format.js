// v5.5 Safe DOM Rich Tafsir Formatter (Headings, Paragraphs, Lists & Inline RTL Arabic Runs)

const ARABIC_RUN_RE = /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*)/g;

export function renderRichTafsir(container, rawText, { dir = 'ltr' } = {}) {
  if (!container) return;
  container.innerHTML = '';
  container.classList.add('tafsir-prose');
  container.setAttribute('dir', dir === 'rtl' ? 'rtl' : 'ltr');

  const input = String(rawText || '').trim();
  if (!input) return;

  // Detect structured HTML (e.g., from Quran Foundation API v4)
  if (/<(p|h[1-6]|div|br|ul|ol|li)\b/i.test(input)) {
    const normalized = input
      .replace(/<\/(p|h[1-6]|div|li|blockquote|b|strong|em|i|span)>([^\s<.,;:!?)\]}"'»])/gi, '</$1> $2')
      .replace(/([^\s>(\[{"'«])<(b|strong|em|i|span)\b/gi, '$1 <$2');
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${normalized}</div>`, 'text/html');
    const root = doc.body.firstElementChild;
    if (root) {
      const frag = document.createDocumentFragment();
      walkHtmlBlocks(root, frag, dir === 'rtl');
      if (frag.childNodes.length) {
        container.appendChild(frag);
        return;
      }
    }
  }

  // Fallback / spa5k plain newline-delimited scholarly text parser
  const lines = input.replace(/\r\n/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
  const frag = document.createDocumentFragment();
  let listEl = null;

  const flushList = () => {
    if (listEl) {
      frag.appendChild(listEl);
      listEl = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^[-*•]\s+/.test(line)) {
      if (!listEl) {
        listEl = document.createElement('ul');
        listEl.className = 'tafsir-list';
      }
      const li = document.createElement('li');
      appendFormattedRuns(li, line.replace(/^[-*•]\s+/, ''), dir === 'rtl');
      listEl.appendChild(li);
      continue;
    }
    flushList();

    // Detect concise heading lines (short, no terminal period, title-like)
    const isShortHeading = dir !== 'rtl'
      && line.length >= 4
      && line.length <= 72
      && !/[.!?;,]$/.test(line)
      && (i === 0 || (lines[i - 1] && /[.!?]$/.test(lines[i - 1])) || line.split(' ').length <= 9);

    if (isShortHeading) {
      const h = document.createElement('h4');
      h.className = 'tafsir-section-heading';
      appendFormattedRuns(h, line, false);
      frag.appendChild(h);
    } else if (/^[("'`«]/.test(line) && line.length > 60 && line.length < 280) {
      const bq = document.createElement('blockquote');
      bq.className = 'tafsir-quote';
      appendFormattedRuns(bq, line, dir === 'rtl');
      frag.appendChild(bq);
    } else {
      // Split overly long run-on paragraphs softly on sentence boundaries if > 480 chars
      const chunks = line.length > 520 ? splitReadableParagraphs(line) : [line];
      for (const ch of chunks) {
        const p = document.createElement('p');
        p.className = 'tafsir-para';
        appendFormattedRuns(p, ch, dir === 'rtl');
        frag.appendChild(p);
      }
    }
  }
  flushList();
  container.appendChild(frag);
}

function hasBlockChildren(el) {
  for (const ch of el.childNodes) {
    if (ch.nodeType !== 1) continue;
    const t = ch.tagName.toLowerCase();
    if (/^(p|div|section|article|blockquote|ul|ol|h[1-6]|br)$/.test(t)) return true;
  }
  return false;
}

function walkHtmlBlocks(node, outFrag, isRtlRoot) {
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      const txt = child.nodeValue.replace(/\s+/g, ' ').trim();
      if (txt) {
        const p = document.createElement('p');
        p.className = 'tafsir-para';
        appendFormattedRuns(p, txt, isRtlRoot);
        outFrag.appendChild(p);
      }
      continue;
    }
    if (child.nodeType !== 1) continue;
    const tag = child.tagName.toLowerCase();
    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
      const txt = (child.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt) continue;
      const h = document.createElement('h4');
      h.className = tag === 'h1' || tag === 'h2' ? 'tafsir-section-heading is-major' : 'tafsir-section-heading';
      appendFormattedRuns(h, txt, isRtlRoot);
      outFrag.appendChild(h);
    } else if (tag === 'ul' || tag === 'ol') {
      const ul = document.createElement(tag);
      ul.className = 'tafsir-list';
      for (const liNode of child.querySelectorAll(':scope > li')) {
        const txt = (liNode.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt) continue;
        const li = document.createElement('li');
        appendFormattedRuns(li, txt, isRtlRoot);
        ul.appendChild(li);
      }
      if (ul.childNodes.length) outFrag.appendChild(ul);
    } else if (tag === 'p' || tag === 'blockquote') {
      if (hasBlockChildren(child)) {
        const innerFrag = document.createDocumentFragment();
        const hasBrOnly = !Array.from(child.children).some((el) => /^(p|div|section|article|blockquote|ul|ol|h[1-6])$/.test(el.tagName.toLowerCase()));
        if (hasBrOnly) {
          const parts = child.innerHTML.split(/<br\s*\/?>/i).map((s) => {
            const tmp = document.createElement('div');
            tmp.innerHTML = s;
            return (tmp.textContent || '').replace(/\s+/g, ' ').trim();
          }).filter(Boolean);
          for (const part of parts) {
            const el = document.createElement(tag === 'blockquote' ? 'blockquote' : 'p');
            el.className = tag === 'blockquote' ? 'tafsir-quote' : 'tafsir-para';
            appendFormattedRuns(el, part, isRtlRoot);
            innerFrag.appendChild(el);
          }
        } else {
          walkHtmlBlocks(child, innerFrag, isRtlRoot);
        }
        outFrag.appendChild(innerFrag);
        continue;
      }
      const txt = (child.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt) continue;
      const isBoldOnly = child.children.length === 1
        && /^(b|strong)$/.test(child.children[0].tagName.toLowerCase())
        && txt === (child.children[0].textContent || '').replace(/\s+/g, ' ').trim()
        && txt.length <= 120;
      const isArabicOnly = /^[\u0600-\u06FF\s\u064B-\u065F\u0670،؛:.()«»\-\uFDFA\uFDFB]+$/.test(txt) && txt.length > 6;
      if (isArabicOnly && !isRtlRoot) {
        const bq = document.createElement('div');
        bq.className = 'tafsir-arabic-block';
        bq.setAttribute('dir', 'rtl');
        bq.textContent = txt;
        outFrag.appendChild(bq);
      } else if (isBoldOnly) {
        const h = document.createElement('h4');
        h.className = 'tafsir-section-heading';
        appendFormattedRuns(h, txt, isRtlRoot);
        outFrag.appendChild(h);
      } else {
        const el = document.createElement(tag === 'blockquote' ? 'blockquote' : 'p');
        el.className = tag === 'blockquote' ? 'tafsir-quote' : 'tafsir-para';
        appendFormattedRuns(el, txt, isRtlRoot);
        outFrag.appendChild(el);
      }
    } else if (tag === 'div' || tag === 'section' || tag === 'article' || tag === 'span') {
      if (hasBlockChildren(child) || tag !== 'span') {
        walkHtmlBlocks(child, outFrag, isRtlRoot);
      } else {
        const txt = (child.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt) {
          const p = document.createElement('p');
          p.className = 'tafsir-para';
          appendFormattedRuns(p, txt, isRtlRoot);
          outFrag.appendChild(p);
        }
      }
    }
  }
}

function appendFormattedRuns(parent, text, isRtlRoot) {
  if (isRtlRoot) {
    parent.textContent = text;
    return;
  }
  const parts = String(text || '').split(ARABIC_RUN_RE);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;
    if (i % 2 === 1 && /[\u0600-\u06FF]/.test(part)) {
      const sp = document.createElement('span');
      sp.className = 'tafsir-inline-ar';
      sp.setAttribute('dir', 'rtl');
      sp.textContent = part;
      parent.appendChild(sp);
    } else {
      parent.appendChild(document.createTextNode(part));
    }
  }
}

function splitReadableParagraphs(text) {
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [text];
  const out = [];
  let buf = '';
  for (const s of sentences) {
    if (buf.length + s.length > 380 && buf.length > 140) {
      out.push(buf.trim());
      buf = s;
    } else {
      buf += s;
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}
