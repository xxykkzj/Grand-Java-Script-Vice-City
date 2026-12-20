import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const boardPath = 'docs/collab/BOARD.md';
const archivePath = 'docs/archive/BOARD-done.md';
const changelogPath = 'docs/archive/CHANGELOG.md';
const tableHeader = '| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |';
const id = /(?:[A-Z]+-\d{3}[a-z]?(?:-[a-z0-9]+)*|[A-Z]+\d+|TW)(?![\w-])/;
const taskIdPattern = new RegExp(`^${id.source}$`);
const references = new RegExp(String.raw`(?<!\w)${id.source}`, 'g');
const titlePrefix = new RegExp(`^${id.source}(?:(?:[ ,/&+]+| and )${id.source})*`);
const modelNote = /\s+\((?:codex|claude|antigravity|gemini|gpt(?:-[\w.-]+)?|sonnet|opus|haiku|astra|sol)(?:\s*[,/ ]\s*(?:gpt-[\w.-]+|sonnet|opus|haiku|astra|sol|\d[\w.]*))*\)$/i;
const finishedStatus = /^(?:merged|done|dropped)\b/i;
const numberedId = /^([A-Z]+-?)(\d+)$/;
const logEntry = /^- (\d{4}-\d{2}-\d{2}) · /;
const reviewNumber = /^review\s*\(\[#([1-9]\d*)\]/i;

function readDocument(path) {
  const url = new URL(`../${path}`, import.meta.url);
  const original = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(readFileSync(url));
  const before = Array.from(original.matchAll(/([^\r\n]*)(\r\n|\n|\r|$)/g),
    ([, text, end]) => ({ text, end }));
  before.pop(); // The regex also matches the empty string at EOF.
  return { path, url, original, before, lines: [...before], end: before.find(line => line.end)?.end ?? '\n' };
}

function insertLines(doc, index, texts) {
  if (!texts.length) return;
  const previous = doc.lines[index - 1];
  const noFinalNewline = index === doc.lines.length && previous && !previous.end;
  if (noFinalNewline) doc.lines[index - 1] = { ...previous, end: doc.end };
  doc.lines.splice(index, 0, ...texts.map((text, offset) => ({
    text,
    end: noFinalNewline && offset === texts.length - 1 ? '' : doc.end,
  })));
}

function readTable(doc) {
  const header = doc.lines.findIndex(line => line.text.trim() === tableHeader);
  const lastHeader = doc.lines.findLastIndex(line => line.text.trim() === tableHeader);
  if (header < 0 || header !== lastHeader ||
      !/^\s*\|(?:\s*:?-+:?\s*\|){7}\s*$/.test(doc.lines[header + 1]?.text ?? '')) {
    throw new Error(`Expected one task table in ${doc.path}`);
  }
  const rows = [];
  let index = header + 2;
  for (; index < doc.lines.length && /^\s*\|/.test(doc.lines[index].text); index++) {
    const line = doc.lines[index];
    const pipes = Array.from(line.text.matchAll(/\\.|(\|)/g))
      .filter(match => match[1]).map(match => match.index);
    // Some existing rows omit the final, empty Notes cell.
    if (pipes.length < 7 || pipes.length > 8 || line.text.slice(pipes.at(-1) + 1).trim()) {
      throw new Error(`Invalid task row in ${doc.path}:${index + 1}`);
    }
    const cell = n => line.text.slice(pipes[n] + 1, pipes[n + 1]).trim();
    const taskId = cell(0);
    if (!taskIdPattern.test(taskId)) {
      throw new Error(`Invalid task ID in ${doc.path}:${index + 1}`);
    }
    rows.push({ line, index, id: taskId, status: cell(3), branch: cell(4), pipes });
  }
  return { rows, end: index };
}

function mentionsOpenRange(text, mentions, open) {
  for (let index = 1; index < mentions.length; index++) {
    const left = mentions[index - 1];
    const right = mentions[index];
    if (!/^\s*(?:…|\.{2,3}|[–—])\s*$/.test(text.slice(left.index + left[0].length, right.index))) continue;
    const first = left[0].match(numberedId);
    const last = right[0].match(numberedId);
    if (!first || !last || first[1] !== last[1] || first[2].length !== last[2].length) continue;
    for (const task of open) {
      const candidate = task.match(numberedId);
      if (candidate?.[1] === first[1] && candidate[2].length === first[2].length &&
          first[2] < candidate[2] && candidate[2] < last[2]) return true;
    }
  }
  return false;
}

function tidy(board, archive) {
  const { rows, end } = readTable(board);
  const archived = readTable(archive);
  const moving = rows.filter(row => finishedStatus.test(row.status));
  const open = new Set(rows.filter(row => !finishedStatus.test(row.status)).map(row => row.id));
  const finished = new Set([...archived.rows, ...moving].map(row => row.id));
  const saved = new Set(archived.rows.map(row => row.line.text));
  const remove = new Set(moving.map(row => row.line));
  insertLines(archive, archived.end, moving.map(row => row.line.text).filter(line => {
    if (saved.has(line)) return false;
    saved.add(line);
    return true;
  }));

  const queue = board.lines.findIndex((line, index) => index >= end && /^## Dispatch queue(?:\s|$)/.test(line.text));
  for (let index = queue + 1; queue >= 0 && index < board.lines.length; index++) {
    const line = board.lines[index];
    if (/^#{1,2}\s/.test(line.text)) break;
    if (!/^\s*(?:\d+[.)]|[-*+])\s+/.test(line.text)) continue;
    const mentioned = [...line.text.matchAll(references)];
    if (mentioned.length && mentioned.every(([task]) => finished.has(task) && !open.has(task)) &&
        !mentionsOpenRange(line.text, mentioned, open)) remove.add(line);
  }
  board.lines = board.lines.filter(line => !remove.has(line));
}

function splitTitle(title) {
  const cleanTitle = title.trim().replace(modelNote, '');
  const prefix = cleanTitle.match(titlePrefix)?.[0];
  return {
    ids: prefix?.match(references) ?? [],
    description: prefix ? cleanTitle.slice(prefix.length).replace(/^[\s:–—-]+/, '') : cleanTitle,
  };
}

function loggedPrs(changelog) {
  const numbers = new Set();
  for (const { text } of changelog.lines) {
    if (!logEntry.test(text)) continue;
    const where = text.split(' · ').at(-1);
    for (const [mentions] of where.matchAll(/\bPRs?\s+\[?#\d+\]?(?:\s*,\s*\[?#\d+\]?)*/gi)) {
      for (const [, number] of mentions.matchAll(/#(\d+)/g)) numbers.add(number);
    }
  }
  return numbers;
}

function addMergeLog(changelog, pr, title, taskIds, date) {
  const header = changelog.lines.findIndex(line => /^# Changelog\b/i.test(line.text.replace(/^\uFEFF/, '')));
  if (header < 0) throw new Error(`Changelog header missing in ${changelog.path}`);
  let index = changelog.lines.length;
  for (let i = header + 1; i < changelog.lines.length; i++) {
    const entry = changelog.lines[i].text.match(logEntry);
    if (!entry) continue;
    index = i + 1;
    if (entry[1] <= date) {
      index = i;
      break;
    }
  }
  const { ids, description } = splitTitle(title);
  const label = [...new Set(taskIds.length ? taskIds : ids)].join(', ') || '—';
  insertLines(changelog, index, [`- ${date} · ${label} · ${description} · PR #${pr}`]);
}

function markMerged(board, { line, index, pipes }, pr) {
  const start = pipes[3] + 1;
  const end = pipes[4];
  const cell = line.text.slice(start, end);
  const leading = cell.match(/^\s*/)[0];
  const trailing = cell.slice(leading.length).match(/\s*$/)[0];
  const status = `${leading}merged (PR #${pr})${trailing}`;
  board.lines[index] = { ...line, text: line.text.slice(0, start) + status + line.text.slice(end) };
}

function mergeTask(board, archive, changelog, { pr, branch, title }) {
  if (loggedPrs(changelog).has(pr)) return;

  const { ids } = splitTitle(title);
  const { rows } = readTable(board);
  // Leave reviews pointing at a different PR for sync, even on a shared branch.
  const eligible = rows.filter(row => {
    const reviewed = row.status.match(reviewNumber)?.[1];
    return !reviewed || reviewed === pr;
  });
  const direct = eligible.filter(row => row.branch === branch || row.status.match(reviewNumber)?.[1] === pr);
  const matches = direct.length ? direct : eligible.filter(row => ids.includes(row.id));
  for (const row of matches) markMerged(board, row, pr);

  // Recover the ID if an earlier run archived the row before writing the log.
  const recovered = readTable(archive).rows.filter(row => row.status === `merged (PR #${pr})`);
  const taskIds = (matches.length ? matches : recovered).map(row => row.id);
  addMergeLog(changelog, pr, title, taskIds, new Date().toISOString().slice(0, 10));
  if (matches.length) tidy(board, archive);
}

function syncMerges(board, archive, changelog, path) {
  const prs = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  if (!Array.isArray(prs)) throw new Error('Expected an array of merged PRs');
  const merges = prs.map(entry => {
    const { number, headRefName, title, mergedAt } = entry ?? {};
    const time = typeof mergedAt === 'string' ? Date.parse(mergedAt) : NaN;
    if (!Number.isSafeInteger(number) || number < 1 || typeof headRefName !== 'string' || !headRefName.trim() ||
        typeof title !== 'string' || !title.trim() || /[\r\n]/.test(title) || !Number.isFinite(time)) {
      throw new Error(`Invalid merged PR record in ${path}`);
    }
    return { pr: String(number), branch: headRefName, title, time };
  }).sort((a, b) => a.time - b.time || Number(a.pr) - Number(b.pr));

  const byNumber = new Map(merges.map(merge => [merge.pr, merge]));
  const byBranch = new Map(merges.map(merge => [merge.branch, merge]));
  const taskIds = new Map();
  function remember(pr, id) {
    if (!taskIds.has(pr)) taskIds.set(pr, []);
    taskIds.get(pr).push(id);
  }

  for (const row of readTable(archive).rows) {
    const pr = row.status.match(/^merged \(PR #(\d+)\)$/)?.[1];
    if (byNumber.has(pr)) remember(pr, row.id);
  }
  for (const row of readTable(board).rows) {
    if (finishedStatus.test(row.status)) continue;
    // A linked review identifies the PR even when a branch name was reused.
    const reviewed = row.status.match(reviewNumber)?.[1];
    const merge = byNumber.get(reviewed) ?? byBranch.get(row.branch);
    if (!merge) continue;
    remember(merge.pr, row.id);
    markMerged(board, row, merge.pr);
  }

  const recorded = loggedPrs(changelog);
  for (const { pr, title, time } of merges) {
    if (recorded.has(pr)) continue;
    addMergeLog(changelog, pr, title, taskIds.get(pr) ?? [], new Date(time).toISOString().slice(0, 10));
    recorded.add(pr);
  }
  tidy(board, archive);
}

function printDiff(doc) {
  console.log(`--- a/${doc.path}\n+++ b/${doc.path}`);
  const anchors = new Map(doc.lines.map((line, index) => [line, index]));
  let oldStart = 0;
  let newStart = 0;
  function hunk(oldEnd, newEnd) {
    const removed = doc.before.slice(oldStart, oldEnd);
    const added = doc.lines.slice(newStart, newEnd);
    if (!removed.length && !added.length) return;
    console.log(`@@ -${oldStart + Number(removed.length > 0)},${removed.length} +${newStart + Number(added.length > 0)},${added.length} @@`);
    for (const [prefix, lines] of [['-', removed], ['+', added]]) {
      for (const line of lines) {
        console.log(prefix + line.text);
        if (!line.end) console.log('\\ No newline at end of file');
      }
    }
  }
  for (const [index, line] of doc.before.entries()) {
    if (!anchors.has(line)) continue;
    const next = anchors.get(line);
    hunk(index, next);
    oldStart = index + 1;
    newStart = next + 1;
  }
  hunk(doc.before.length, doc.lines.length);
}

function replaceDocument(doc, result) {
  const temp = new URL(`.board-${randomUUID()}.tmp`, doc.url);
  try {
    writeFileSync(temp, result, { flag: 'wx', mode: statSync(doc.url).mode & 0o777 });
    renameSync(temp, doc.url);
  } finally {
    rmSync(temp, { force: true });
  }
}

function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    pr: { type: 'string' }, branch: { type: 'string' }, title: { type: 'string' },
    'merged-json': { type: 'string' }, check: { type: 'boolean' }, 'dry-run': { type: 'boolean' },
  } });
  const [command] = positionals;
  const mergeOptions = [values.pr, values.branch, values.title];
  const mergeFile = values['merged-json'];
  if (positionals.length !== 1 ||
      !((command === 'tidy' && mergeFile === undefined || command === 'sync' && mergeFile?.trim()) &&
        mergeOptions.every(value => value === undefined) ||
        command === 'merged' && mergeFile === undefined && /^[1-9]\d*$/.test(values.pr ?? '') &&
        values.branch?.trim() && values.title?.trim() && !/[\r\n]/.test(values.title))) {
    throw new Error('Usage: node tools/board.mjs tidy | merged --pr N --branch B --title T | sync --merged-json FILE [--check | --dry-run]');
  }

  const board = readDocument(boardPath);
  const archive = readDocument(archivePath);
  // Archive first so an interrupted write cannot lose a finished row.
  const docs = [archive, board];
  if (command === 'tidy') tidy(board, archive);
  else {
    const changelog = readDocument(changelogPath);
    if (command === 'sync') syncMerges(board, archive, changelog, mergeFile);
    else mergeTask(board, archive, changelog, values);
    docs.push(changelog);
  }

  let changed = false;
  for (const doc of docs) {
    const result = doc.lines.map(line => line.text + line.end).join('');
    if (result === doc.original) continue;
    changed = true;
    if (values.check || values['dry-run']) printDiff(doc);
    else replaceDocument(doc, result);
  }
  if (!changed) console.log('No changes.');
  if (values.check && changed) process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
