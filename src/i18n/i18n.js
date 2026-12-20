// In the Chinese UI, use the address book's Chinese names for labels and directions.
// The big map pairs them with smaller English names to match street signs and shopfronts.
// Gameplay, saves and physical signage use the original names.
import * as catalog from 'i18n:zh';
import { DISTRICTS, NEIGHBOURHOODS, REGIONS } from '../world/addresses.js';

// The translator supplies one object (default or named export).
const table = new Map(Object.entries(Object.values(catalog)[0])
  .filter(([, value]) => typeof value === 'string' && value.trim()));
// Current callers pass both title-case names and upper-case labels.
const placeNames = new Map([...REGIONS, ...DISTRICTS, ...NEIGHBOURHOODS]
  .map(({ name, aliasZh }) => [name.toLowerCase(), aliasZh]));
const tokenTranslation = text => placeNames.get(text.toLowerCase()) ?? table.get(text);
const patterns = [];
for (const [key, value] of table) {
  const parts = key.split(/\{(\d+)\}/);
  if (parts.length === 1) continue;
  const slots = [], literal = parts.filter((_, i) => !(i % 2)).join('');
  if (!literal.trim()) continue; // a bare placeholder would swallow every unknown key
  const source = parts.map((part, i) => {
    if (!(i % 2)) return part.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');
    if (slots.includes(part)) return '\\' + (slots.indexOf(part) + 1);
    slots.push(part);
    return '(.+?)';
  }).join('');
  patterns.push({ re: new RegExp('^' + source + '$'), slots, value, weight: literal.length });
}
patterns.sort((a, b) => b.weight - a.weight);

let lang = /^zh/i.test(navigator.language) ? 'zh' : 'en';
try {
  const saved = localStorage.getItem('neon-lang');
  if (saved === 'en' || saved === 'zh') lang = saved;
} catch { /* storage may be disabled */ }

function patternTranslation(text) {
  for (const { re, slots, value } of patterns) {
    const match = re.exec(text);
    if (!match) continue;
    return value.replace(/\{(\d+)\}/g, (token, id) => {
      const slot = slots.indexOf(id);
      if (slot < 0) return token;
      const arg = match[slot + 1];
      return tokenTranslation(arg) ?? arg;
    });
  }
  return null;
}

export function t(text) {
  if (lang === 'en' || typeof text !== 'string' || !text) return text;
  const direct = tokenTranslation(text);
  if (direct != null) return direct;
  // Jobs append live counters. Translate the objective before a trailing slot can swallow the counter.
  const progress = /^(.*)( \(\d+\/\d+\))$/.exec(text);
  if (progress) {
    const objective = t(progress[1]);
    if (objective !== progress[1]) return objective + progress[2];
  }
  const translated = patternTranslation(text);
  if (translated != null) return translated;
  // A shopkeeper's name and line come from separate data tables.
  const speech = /^(.+?): “(.+)”$/.exec(text);
  if (speech && table.has(speech[2])) return t(speech[1]) + '：“' + table.get(speech[2]) + '”';
  // Other chips join several labels.
  if (text.includes(' · ')) return text.split(' · ').map(t).join(' · ');
  return text;
}

// Track the source on each text node so a switch also repaints cached HUD labels and open
// menus. Weak keys let discarded menus go. Never parse a translation as markup.
const originals = new WeakMap();
export function localText(text) {
  const node = document.createTextNode(t(text));
  originals.set(node, text);
  return node;
}
const skip = 'script,style,svg,textarea,input,kbd,[data-lang],#perf,#codes,#log,#sub .txt[data-dialogue]';
export function localLabel(node, source) {
  const rendered = t(source);
  node.setAttribute('aria-label', rendered);
  originals.set(node.getAttributeNode('aria-label'), { source, rendered });
}
function paint(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const source = originals.get(node) ?? node.data;
    if (!/[a-z]/i.test(source) && !originals.has(node)) return;
    const key = source.trim().replace(/\s+/g, ' ');
    const translated = t(key);
    const next = translated === key ? source : source.replace(source.trim(), () => translated);
    if (next !== node.data) {
      originals.set(node, source);
      node.data = next;
    }
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE || node.matches(skip)) return;
  for (const attr of ['aria-label', 'title', 'alt']) {
    const a = node.getAttributeNode(attr);
    if (!a) continue;
    const prev = originals.get(a);
    const source = prev?.rendered === a.value ? prev.source : a.value;
    const rendered = t(source);
    if (a.value !== rendered) a.value = rendered;
    originals.set(a, { source, rendered });
  }
  for (const child of node.childNodes) paint(child);
}

// Shared outputs outside hud.js (shops including estate/salon, title/loading, cards,
// Sunny and the album) replace textContent or append rows. Observe only those writes,
// never frame-by-frame style changes, canvas textures, user input or save codes.
const updates = new MutationObserver(records => {
  for (const { target, addedNodes } of records) {
    if (!addedNodes.length || target.closest(skip)) continue;
    for (const child of addedNodes) if (!originals.has(child)) paint(child);
  }
});
function refresh() {
  updates.disconnect();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  paint(document.body);
  if (lang === 'zh') updates.observe(document.body, { childList: true, subtree: true });
}

export function setLanguage(next) {
  if (next !== 'en' && next !== 'zh') return;
  lang = next;
  try { localStorage.setItem('neon-lang', next); } catch { /* session only */ }
  refresh();
  document.dispatchEvent(new Event('neon-language'));
}
refresh();
