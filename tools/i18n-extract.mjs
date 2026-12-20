#!/usr/bin/env node
// Rebuild the translator's index from source. With --check, verify an existing
// index or create it on a fresh checkout. First use wins.
// Static candidates include authored data as well as the sites that display it. Review
// dynamic patterns before translating: arbitrary runtime expressions become {0}, {1}, ...
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';

const root = fileURLToPath(new URL('../', import.meta.url));
const keys = new Map();
function add(text, file, line) {
  const key = text.trim().replace(/^·\s+/, '').replace(/\s+/g, ' ');
  if (key.length < 2 || /^Key[A-Z]$/.test(key) || !/[a-z]/i.test(key) || keys.has(key) || /^(?:https?:|#[a-f\d]{3,8}$)/i.test(key)) return;
  keys.set(key, file + ':' + line + (/\{\d+\}/.test(key) ? ' [pattern]' : ''));
}
function html(source, file, start) {
  // Preserve line numbers when skipping scripts, styles and key caps.
  const body = source.replace(/<!--[\s\S]*?-->|<(style|script|svg|kbd)\b[^>]*>[\s\S]*?<\/\1>/gi,
    block => '<skip>' + block.replace(/[^\n]/g, ' '));
  const decode = s => s.replaceAll('&nbsp;', ' ').replaceAll('&amp;', '&').replaceAll('&gt;', '>').replaceAll('&lt;', '<');
  for (const m of body.matchAll(/<[^>]*>|[^<]+/g)) {
    const line = start + body.slice(0, m.index).split('\n').length - 1;
    if (!m[0].startsWith('<')) add(decode(m[0]), file, line);
    else for (const a of m[0].matchAll(/\b(?:aria-label|title)="([^"]+)"/g)) add(decode(a[1]), file, line);
  }
}

const literal = n => n?.type === 'Literal' && typeof n.value === 'string';
function pattern(n) {
  let index = 0;
  function part(node) {
    if (literal(node)) return node.value;
    if (node.type === 'BinaryExpression' && node.operator === '+') return part(node.left) + part(node.right);
    if (node.type === 'TemplateLiteral') {
      return node.quasis.map((q, i) => q.value.cooked + (node.expressions[i] ? part(node.expressions[i]) : '')).join('');
    }
    return '{' + index++ + '}';
  }
  // Adjacent dynamic parts have no delimiter. Keep them in one capture rather
  // than guessing where to split a name, a numeric expression or an optional suffix.
  const text = part(n);
  let next = 0;
  return text.replace(/(?:\{\d+\})+/g, () => '{' + next++ + '}');
}

function scan(file, source) {
  const ast = parse(source, { sourceType: 'module', ecmaVersion: 'latest', locations: true });
  function output(n, markup = false) {
    if (!n) return;
    if (n.type === 'ConditionalExpression') { output(n.consequent, markup); output(n.alternate, markup); return; }
    if (n.type === 'LogicalExpression') { output(n.left, markup); output(n.right, markup); return; }
    const value = pattern(n);
    if (markup) html(value, file, n.loc.start.line);
    else add(value, file, n.loc.start.line);
  }
  function visit(n, parent, data = '') {
    if (n.type === 'VariableDeclarator') data = n.id.name;
    if (n.type === 'FunctionDeclaration') data = n.id?.name;
    if (n.type === 'Property' && n.kind === 'get') data = n.key.name;
    const name = n.callee?.property?.name ?? n.callee?.name;
    if (n.type === 'CallExpression') {
      if (['toast', 'say', 'judge', 'card', 'localText', 't'].includes(name)) {
        for (const arg of n.arguments.slice(0, 2)) output(arg);
      } else if (['progress', 'label', 'button', 'localLabel'].includes(name)) output(n.arguments[1]);
      else if (name === 'P' && file.endsWith('/bigmap.js')) for (const arg of n.arguments.slice(3, 5)) output(arg);
      else if (name === 'setAttribute' && n.arguments[0]?.value === 'aria-label') output(n.arguments[1]);
      else if (name === 'append') for (const arg of n.arguments) output(arg);
    }
    if (n.type === 'AssignmentExpression') {
      const field = n.left.property?.name;
      if (n.left.object?.property?.name === 'perf') return;
      if (field === 'innerHTML') output(n.right, true);
      if (['textContent', 'alt', 'title', 'text', 'label', 'phase', 'note', 'why'].includes(field) ||
          ['msg', 'title', 'text', 'extra', 'label', 'sub'].includes(n.left.name)) output(n.right);
    }
    if (n.type === 'VariableDeclarator' && ['msg', 'title', 'text', 'label', 'sub'].includes(data)) output(n.init);
    if (n.type === 'Property' && /^(name|title|blurb|text|passed|tag|lose|hint|note|label|desc|hours|rivalName|gift|perk|why|phase|features|tier|district|foot)$/.test(n.key.name)) output(n.value);
    if (n.type === 'ArrayExpression') {
      const [first, second, shot, gesture] = n.elements;
      // Speaker, dialogue, camera, gesture tuples and [shortcut, hint] pairs.
      const dialogue = /^[A-Z][A-Z0-9_]+$/.test(first?.value) && (
        n.elements.length === 4 && literal(second) && /^(cu|ots|two|wide)$/.test(shot?.value) &&
        /^(wave|nod|point|talk|shrug|think)$/.test(gesture?.value) ||
        /\/(story2?|missions|jobs2|events|places)\.js$/.test(file)
      );
      if (literal(first) && (dialogue || /^(?:[A-Z]|WASD|Key[A-Z]|Space|Enter|Escape|Shift|Drag|Digit\d|Arrow\w+|Backspace|Esc|Click|Door|.* \/ .*|1-8)$/.test(first.value))) output(second);
    }
    if (n.type === 'ReturnStatement' && (/^(title|label|foot|ago|summary|zoneName|parkZoneName|keyZone|greet)$/.test(data) ||
        /\/(venues|homes|salon|places|boats)\.js$/.test(file) && (literal(n.argument) || n.argument?.type === 'TemplateLiteral'))) output(n.argument);
    if (n.type === 'Property' && /^(USE_HINT|SHOP_NAME|LABEL|DONE|PARK_ZONES|PITCH)$/.test(data)) output(n.value);
    if (file.endsWith('parkAlbum.js') && n.type === 'Property' && /^(subject|action|when)$/.test(n.key.name) && literal(n.value)) {
      add(n.value.value.toUpperCase(), file, n.loc.start.line);
    }
    // Prose arrays: barks, park lines, map descriptions and menu data. Do not mine
    // texture labels, model names, technical ids or the pose and shot fields.
    if (literal(n) && parent?.type === 'ArrayExpression' &&
        (/^(SUNNY_LINES|DESC|DINER_SIT|JUKEBOX|MOTEL_WAKE|WISHES|TRIVIA.*|.*_GREET|.*_LINES)$/.test(data) ||
         (/^(COUNTER_LINES.*|BARK.*|.*_COUNTER_LINES|.*_BARKS)$/.test(data) && /[ .!?]/.test(n.value)))) output(n);
    if (n.type === 'ConditionalExpression' && (parent.type === 'TemplateLiteral' || parent.type === 'ConditionalExpression' || parent.type === 'BinaryExpression' && parent.operator === '+')) {
      for (const choice of [n.consequent, n.alternate]) if (literal(choice) && /[A-Z]{2}/.test(choice.value)) output(choice);
    }
    for (const value of Object.values(n)) {
      if (value?.type) visit(value, n, data);
      else if (Array.isArray(value)) for (const child of value) if (child?.type) visit(child, n, data);
    }
  }
  visit(ast);
}

function walk(dir) {
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const file = dir + '/' + entry.name;
    if (entry.isDirectory()) { if (entry.name !== 'i18n') walk(file); continue; }
    if (file.endsWith('.js')) {
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      // World textures and models are English scenery, not UI.
      if (/\/(themes|input|dress|redress)\.js$/.test(file)) continue;
      if (/^src\/world\//.test(file) && !/\/(layout|park|key|environment|pier)\.js$/.test(file) && !/\.toast\(/.test(source)) continue;
      scan(file, source);
    } else if (file.endsWith('.html')) html(fs.readFileSync(path.join(root, file), 'utf8'), file, 1);
  }
}
walk('src');
const out = path.join(root, 'src/i18n/strings.en.json');
const isPattern = value => value.endsWith('[pattern]');
if (process.argv.includes('--check') && fs.existsSync(out)) {
  // Source locations guide translators, but moving a string doesn't change coverage.
  const index = JSON.parse(fs.readFileSync(out, 'utf8'));
  function report(issue, key) {
    console.error(issue, key);
    process.exitCode = 2; // Let i18ntest distinguish a stale index from an extractor error.
  }
  for (const [key, value] of keys) {
    if (!Object.hasOwn(index, key)) report('Missing key:', key);
    else if (isPattern(index[key]) !== isPattern(value)) report('Pattern mismatch:', key);
  }
  for (const key of Object.keys(index)) {
    if (!keys.has(key)) report('Extra key:', key);
  }
} else {
  const index = Object.fromEntries([...keys.keys()].sort().map(k => [k, keys.get(k)]));
  // Coverage and builds may run at the same time. Publish only complete JSON.
  const temp = `${out}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(index, null, 2) + '\n');
    fs.renameSync(temp, out);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}
console.log(keys.size + ' keys, ' + [...keys.values()].filter(isPattern).length + ' patterns');
