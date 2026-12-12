'use strict';
/* Collects every user-visible string of a document (text nodes, placeholder, title, aria-label, alt, value of buttons, <title>, meta description),
   keyed by a stable DOM path, so two states of the UI can be compared. Hidden elements ARE included (modals that are closed still hold text). */
function pathOf(el) {
  const parts = [];
  for (let n = el; n && n.nodeType === 1 && n.tagName !== 'HTML'; n = n.parentElement) {
    let s = n.tagName.toLowerCase();
    if (n.id) { parts.unshift(s + '#' + n.id); break; }
    const sib = n.parentElement ? [...n.parentElement.children].filter(c => c.tagName === n.tagName) : [];
    if (sib.length > 1) s += ':' + sib.indexOf(n);
    parts.unshift(s);
  }
  return parts.join('>');
}
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'data-tip', 'aria-description'];
function dump(doc, opts = {}) {
  const out = new Map();
  const skip = opts.skip || (() => false);
  const walk = el => {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'svg', 'TEMPLATE'].includes(el.tagName)) return;
    if (skip(el)) return;
    for (const a of ATTRS) { const v = el.getAttribute && el.getAttribute(a); if (v && v.trim()) out.set(pathOf(el) + '@' + a, v.trim()); }
    if ((el.tagName === 'INPUT' || el.tagName === 'BUTTON') && el.type !== 'file' && el.value && el.tagName === 'BUTTON') out.set(pathOf(el) + '@value', el.value);
    let i = 0;
    for (const ch of el.childNodes) {
      if (ch.nodeType === 3) { const t = ch.nodeValue.replace(/\s+/g, ' ').trim(); if (t) out.set(pathOf(el) + '#t' + (i++), t); }
      else if (ch.nodeType === 1) walk(ch);
    }
  };
  walk(doc.body);
  out.set('<title>', doc.title);
  out.set('<html lang>', doc.documentElement.lang);
  for (const sel of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) { const m = doc.querySelector(sel); if (m) out.set(sel, m.getAttribute('content')); }
  return out;
}
function diff(a, b) {
  const rows = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) if (a.get(k) !== b.get(k)) rows.push({ k, switched: a.get(k), fresh: b.get(k) });
  return rows;
}
module.exports = { dump, diff, pathOf };
