/* Zero to Offer — translations.
   Every piece of text the site shows (lessons, problems, buttons, captions) is looked up in a
   dictionary for the chosen language and swapped in place. Code is never translated: <pre>, <code>
   blocks, editors and anything marked translate="no" are skipped.

   Dictionaries live in i18n/<lang>-core.js (menus, homepage, common UI; loaded first) and
   i18n/<lang>-content.js (lessons and problems; loaded right after). Keys are a hash of the English
   text with numbers replaced by {0}, {1}… so "Solved 3 of 263" and "Solved 4 of 263" share one entry.
   Load this file first, in <head>, before any other script. */
(function () {
  'use strict';
  const LANGS = {
    en: 'English', hi: 'हिन्दी', bn: 'বাংলা', te: 'తెలుగు', mr: 'मराठी', ta: 'தமிழ்',
    es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', ru: 'Русский',
    ar: 'العربية', zh: '中文', ja: '日本語', ko: '한국어', id: 'Bahasa Indonesia'
  };
  if (Array.isArray(window.ZI18N_READY)) for (const k of Object.keys(LANGS)) if (k !== 'en' && !window.ZI18N_READY.includes(k)) delete LANGS[k];
  const RTL = { ar: 1 };
  const KEY = 'zto-lang';

  const hash = s => { // cyrb53 → base36
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0, ch; i < s.length; i++) { ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  };
  const NUM = /\d+(?:[.,]\d+)*/g;
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const mask = s => { const nums = []; const m = s.replace(NUM, x => { nums.push(x); return '{' + (nums.length - 1) + '}'; }); return { m, nums }; };
  const LETTER = /\p{L}/u;

  function pick() {
    const q0 = new URLSearchParams(location.search).get('lang'); if (q0 && (LANGS[q0] || q0 === 'xx')) return q0;
    try { const s = localStorage.getItem(KEY); if (s && LANGS[s]) return s; } catch (e) {}
    const q = new URLSearchParams(location.search).get('lang'); if (q && (LANGS[q] || q === 'xx')) return q;
    for (const l of navigator.languages || [navigator.language || 'en']) {
      const b = String(l).toLowerCase().split('-')[0];
      if (LANGS[b]) return b;
    }
    return 'en';
  }
  const lang = pick();
  const D = window.ZI18N_DICT = window.ZI18N_DICT || {};
  const api = window.ZI18N = {
    lang, langs: LANGS, hash, mask, norm,
    /** Translate one English string (HTML allowed). Returns the English if there is no translation. */
    t(s) { const r = lookup(norm(String(s))); return r == null ? s : r; },
    set(l) { if (!LANGS[l]) return; try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); },
    /** The English text of an element the translator changed, or its current text. */
    orig(el) { return ORIG.get(el) ?? el.textContent; }
  };
  document.documentElement.lang = lang;
  if (RTL[lang]) document.documentElement.dir = 'rtl';
  const fill = () => document.querySelectorAll('select.lsel').forEach(sel => {
    if (sel.options.length) return;
    for (const [k, n] of Object.entries(LANGS)) sel.add(new Option(n, k, false, k === lang));
    sel.addEventListener('change', () => api.set(sel.value));
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();
  if (lang === 'en') return;

  const base = (document.currentScript && document.currentScript.src || '').replace(/js\/i18n\.js(\?.*)?$/, '');
  document.write('<script src="' + base + 'i18n/' + lang + '-core.js"><\/script>');

  function lookup(s, el) {
    if (!s || !LETTER.test(s)) return null;
    if (window.ZI18N_SEEN && (!window.ZI18N_VISIBLE || !el || (el.nodeType === 3 ? el.parentElement : el)?.checkVisibility?.())) window.ZI18N_SEEN.add(/\d/.test(s) ? mask(s).m : s);
    if (!/\d/.test(s)) { const t = D[hash(s)]; return t == null ? null : t; }
    const { m, nums } = mask(s); const t = D[hash(m)];
    return t == null ? null : t.replace(/\{(\d+)\}/g, (_, i) => nums[i] ?? '');
  }

  /* What counts as one piece of text: an element whose children are only inline formatting
     (b, code, a, span…). We translate the largest such element, so a sentence with <b> inside stays whole. */
  const INLINE = new Set(['B', 'I', 'EM', 'STRONG', 'CODE', 'KBD', 'BR', 'SUB', 'SUP', 'SMALL', 'SPAN', 'A', 'MARK', 'U', 'S', 'ABBR', 'WBR', 'Q', 'VAR', 'SAMP', 'TIME']);
  const SKIP_TAG = new Set(['SCRIPT', 'STYLE', 'SVG', 'PRE', 'TEXTAREA', 'NOSCRIPT', 'TEMPLATE', 'INPUT', 'SELECT', 'IFRAME', 'CANVAS']);
  const SKIP_SEL = '[translate="no"],.notranslate,.vzcode,#code';
  const skipped = el => SKIP_TAG.has(el.tagName) || (el.matches && el.matches(SKIP_SEL));
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const DONE = new WeakMap(), ORIG = new WeakMap(); let gen = 0;

  function inlineOnly(el) {
    if (skipped(el)) return false;
    for (const d of el.getElementsByTagName('*')) if (!INLINE.has(d.tagName) || skipped(d)) return false;
    return true;
  }
  const isUnit = el => el && el.nodeType === 1 && !(el.tagName === 'CODE' || el.tagName === 'KBD') && inlineOnly(el) && LETTER.test(el.textContent);
  const insideSkipped = el => !!(el.closest && el.closest('script,style,svg,pre,textarea,noscript,template,select,' + SKIP_SEL));

  function doUnit(el) {
    const h = el.innerHTML;
    if (DONE.get(el) === gen + h && !window.ZI18N_SEEN) return;
    const r = lookup(norm(h), el);
    if (r != null) { if (!ORIG.has(el)) ORIG.set(el, el.textContent); el.innerHTML = r; }
    DONE.set(el, gen + el.innerHTML);
  }
  function doText(n) {
    const v = n.nodeValue; if (!LETTER.test(v)) return;
    if (DONE.get(n) === gen + v && !window.ZI18N_SEEN) return;
    const r = lookup(norm(v), n);
    if (r != null) { const lead = v.match(/^\s*/)[0], tail = v.match(/\s*$/)[0]; n.nodeValue = lead + r.replace(/<[^>]+>/g, '') + tail; }
    DONE.set(n, gen + n.nodeValue);
  }
  function doAttrs(el) {
    for (const a of ATTRS) {
      const v = el.getAttribute && el.getAttribute(a);
      if (v && LETTER.test(v)) { const r = lookup(norm(v), el); if (r != null && r !== v) el.setAttribute(a, r.replace(/<[^>]+>/g, '')); }
    }
  }
  const attrsDeep = el => { doAttrs(el); for (const d of el.getElementsByTagName('*')) doAttrs(d); };
  /* Walk a subtree: returns true when the whole subtree is inline-only (so the parent may be the unit).
     Units are translated before their attributes, because a unit's key includes its English attributes. */
  function walk(el) {
    if (skipped(el)) return false;
    let allInline = true; const kids = [];
    for (let c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1) { const ok = walk(c); kids.push([c, ok]); if (!ok || !INLINE.has(c.tagName)) allInline = false; }
      else if (c.nodeType === 3) kids.push([c, true]);
    }
    if (allInline) return true; // the unit is higher up; the caller handles it
    for (const [c, ok] of kids) {
      if (c.nodeType === 3) doText(c);
      else if (ok) { if (c.tagName !== 'CODE' && c.tagName !== 'KBD' && LETTER.test(c.textContent)) doUnit(c); attrsDeep(c); }
    }
    doAttrs(el);
    return false;
  }
  function apply(root) {
    if (root.nodeType === 3) { const p = root.parentElement; if (p) apply(p); return; }
    if (root.nodeType !== 1 || insideSkipped(root)) return;
    let top = root; // climb to the largest inline-only ancestor
    while (top.parentElement && top.parentElement !== document.body && isUnit(top.parentElement)) top = top.parentElement;
    if (isUnit(top)) { doUnit(top); attrsDeep(top); return; }
    if (walk(top)) attrsDeep(top);
  }
  api.apply = () => apply(document.body);

  let pending = new Set(), queued = false;
  const flush = () => { queued = false; const s = pending; pending = new Set(); for (const n of s) if (n.isConnected) apply(n); };
  const mo = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'attributes') { doAttrs(m.target); continue; }
      if (m.type === 'characterData') { pending.add(m.target.parentElement || m.target); continue; }
      if (m.addedNodes.length) pending.add(m.target);
    }
    if (!queued && pending.size) { queued = true; queueMicrotask(flush); }
  });
  const start = () => {
    const tt = lookup(norm(document.title)); if (tt != null) document.title = tt.replace(/<[^>]+>/g, '');
    apply(document.body);
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    const s = document.createElement('script');
    s.src = base + 'i18n/' + lang + '-content.js';
    s.onload = () => { gen++; apply(document.body); };
    document.head.appendChild(s);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
