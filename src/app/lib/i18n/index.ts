import { ZH, ZH_PATTERNS } from './zh';

// Demo scaffolding: shows the prototype in Chinese for clients who read it.
// The app is written in English; when Chinese is on, a watcher swaps every
// piece of text and every label on screen for its Chinese. Text people type
// stays as typed. Pick the language in the Use cases widget, or open the
// link with ?lang=zh.

export type Lang = 'en' | 'zh';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'zh', label: '中文' },
];

const KEY = 'demo-lang';

export function getLang(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'zh' || q === 'en') return q;
  return localStorage.getItem(KEY) === 'zh' ? 'zh' : 'en';
}

/** Switches language. The page reloads so every screen starts over in it. */
export function setLang(lang: Lang) {
  localStorage.setItem(KEY, lang);
  const url = new URL(location.href);
  if (lang === 'zh') url.searchParams.set('lang', 'zh');
  else url.searchParams.delete('lang');
  location.replace(url.toString());
}

/** Chinese for one string, or null when there is none. */
export function translate(s: string, depth = 0): string | null {
  const hit = ZH[s];
  if (hit !== undefined) return hit;
  if (depth > 3) return null;
  if (s.includes('\n')) {
    const lines = s.split('\n').map((l) => (l.trim() ? translate(l, depth + 1) ?? l : l));
    return lines.join('\n');
  }
  for (const [re, fn] of ZH_PATTERNS) {
    const m = s.match(re);
    if (m) {
      const out = fn(m, (x: string) => translate(x, depth + 1) ?? x);
      if (out !== null) return out;
    }
  }
  // Breadcrumbs and "name · time" lines: translate each part.
  for (const sep of [' › ', ' · ', ' • ']) {
    if (s.includes(sep)) {
      const parts = s.split(sep);
      const t = parts.map((p) => (p.trim() ? translate(p, depth + 1) : null));
      if (t.some((x) => x !== null)) return parts.map((p, i) => t[i] ?? p).join(sep);
    }
  }
  return null;
}

/** Keeps the spaces around a piece of text, translates the rest. */
function swap(raw: string): string | null {
  const t = raw.trim();
  if (!t || !/[A-Za-z]/.test(t)) return null;
  const zh = translate(t);
  if (zh === null || zh === t) return null;
  const at = raw.indexOf(t);
  return raw.slice(0, at) + zh + raw.slice(at + t.length);
}

/**
 * Seeded text that sits in fields (a ticket's title and description) is set
 * through the value property, which no watcher sees. Showing it translated
 * means catching the setter. Typing in a field is never touched.
 */
function patchFieldValues() {
  for (const proto of [HTMLInputElement.prototype, HTMLTextAreaElement.prototype]) {
    const d = Object.getOwnPropertyDescriptor(proto, 'value');
    if (!d?.set || !d.get) continue;
    Object.defineProperty(proto, 'value', {
      configurable: true,
      enumerable: d.enumerable,
      get() { return d.get!.call(this); },
      set(v: unknown) {
        const zh = typeof v === 'string' && document.activeElement !== this ? ZH[v.trim()] : undefined;
        d.set!.call(this, zh ?? v);
      },
    });
  }
}

const ATTRS = ['placeholder', 'title', 'aria-label'];
const SKIP = 'script,style,textarea,input,[contenteditable="true"],[data-no-translate]';

function doText(n: Text) {
  const el = n.parentElement;
  if (!el || el.closest(SKIP)) return;
  const out = swap(n.data);
  if (out !== null) n.data = out;
}

function doEl(el: Element) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v) {
      const out = swap(v);
      if (out !== null) el.setAttribute(a, out.trim());
    }
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return doText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (el.matches(SKIP) && !el.matches('input,textarea')) return;
  doEl(el);
  el.querySelectorAll('[placeholder],[title],[aria-label]').forEach(doEl);
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = w.nextNode())) doText(n as Text);
}

export function startTranslation() {
  if (getLang() !== 'zh') return;
  localStorage.setItem(KEY, 'zh');
  patchFieldValues();
  document.documentElement.lang = 'zh-CN';
  document.title = translate(document.title) ?? document.title;
  walk(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target as Text);
      else if (m.type === 'attributes') doEl(m.target as Element);
      else m.addedNodes.forEach(walk);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
