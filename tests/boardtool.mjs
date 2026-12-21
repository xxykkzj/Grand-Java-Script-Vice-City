// Protect task board parsing, synchronization and merge bookkeeping.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
const board = 'docs/collab/BOARD.md';
const archive = 'docs/archive/BOARD-done.md';
const changelog = 'docs/archive/CHANGELOG.md';
const paths = [board, archive, changelog];
const script = 'tools/board.mjs';
const table = [
  '| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |',
  '| --- | --- | --- | --- | --- | --- | --- |',
];
const logHeader = ['# Changelog (newest first)', '', '`date · id · what · where`.', ''];
const previous = '- 2026-12-01 · A1 · Finished work · PR #8';
const crlf = '\r\n';
const lf = '\n';
const document = (lines, end = lf) => [...lines, ''].join(end);
const row = (id, status, branch = '—') => `| ${id} | Décor \\| lights | codex | ${status} | ${branch} | src/game.js |  |`;
const boardDocument = (rows, queue = [], end = lf) => document([
  '# Task board', '', ...table, ...rows, '## Dispatch queue', '', ...queue,
], end);
const archiveDocument = (rows, end = lf) => document(['# Finished tasks', '', ...table, ...rows], end);
const logDocument = (entry, end = lf) => document([
  ...logHeader, ...[entry, previous].filter(Boolean),
], end);
const pull = (number, headRefName, title, mergedAt) => ({ number, headRefName, title, mergedAt });

function fixture(t, contents = {}) {
  const temp = mkdtempSync(join(root, '.boardtool-'));
  t.after(() => {
    const target = realpathSync(temp);
    assert.equal(dirname(target), root);
    assert.ok(basename(target).startsWith('.boardtool-'));
    rmSync(target, { recursive: true });
  });
  for (const path of [...paths, script]) mkdirSync(dirname(join(temp, path)), { recursive: true });
  copyFileSync(join(root, script), join(temp, script));
  const defaults = { [board]: boardDocument([]), [archive]: archiveDocument([]), [changelog]: logDocument() };
  for (const path of paths) {
    writeFileSync(join(temp, path), contents[path] ?? defaults[path]);
  }
  return {
    read: path => readFileSync(join(temp, path), 'utf8'),
    mergedJson(prs) {
      const path = 'merged PRs.json';
      writeFileSync(join(temp, path), JSON.stringify(prs));
      return path;
    },
    run(status, ...args) {
      const result = spawnSync(process.execPath, [script, ...args], { cwd: temp, encoding: 'utf8' });
      assert.ifError(result.error);
      assert.equal(result.status, status, result.stdout + result.stderr);
      assert.equal(result.stderr, '');
      return result.stdout;
    },
  };
}

test('tidy archives finished rows in order, preserving row text and destination line endings', t => {
  const existing = row('A1', 'merged');
  const moved = [row('T-101', 'merged (PR #20)'), row('A12', 'done'), row('CI-003', 'dropped · duplicate')];
  // The live board also has rows with no trailing Notes cell.
  const legacy = row('D-008', 'done').slice(0, -3);
  const active = row('T-025', 'T-025a done; T-025b open');
  const example = fixture(t, {
    [board]: boardDocument([moved[0], active, ...moved.slice(1), legacy], [], crlf),
    [archive]: archiveDocument([existing]),
  });
  example.run(0, 'tidy');
  assert.equal(example.read(board), boardDocument([active], [], crlf));
  assert.equal(example.read(archive), archiveDocument([existing, ...moved, legacy]));
  assert.equal(example.read(changelog), logDocument());
});

test('tidy prunes finished queue entries and retains mixed, reopened, and unknown IDs', t => {
  const removed = ['0. T-079', '   - A12 and D-008', '   - CI-003'];
  const kept = ['1. Manual review', '   - T-079, T-025b and CI-003', '   - T-020c recurring', '   - R-123 undecided'];
  const open = [row('T-025b', 'review'), row('T-020c', 'todo')];
  const queue = [...removed.slice(0, 1), kept[0], removed[1], ...kept.slice(1), removed[2],
    '## Other heading', '- D-008'];
  const example = fixture(t, {
    [board]: boardDocument([row('CI-003', 'done'), ...open], queue),
    [archive]: archiveDocument(['T-079', 'A12', 'D-008', 'T-020c'].map(id => row(id, 'merged'))),
  });
  example.run(0, 'tidy');
  assert.equal(example.read(board), boardDocument(open, [...kept, '## Other heading', '- D-008']));
});

test('tidy retains a queue range with an open task between finished endpoints', t => {
  const open = row('T-102', 'in progress');
  const original = boardDocument([open], ['1. T-101…T-103']);
  const example = fixture(t, {
    [board]: original,
    [archive]: archiveDocument(['T-101', 'T-103'].map(id => row(id, 'merged'))),
  });
  example.run(0, 'tidy', '--check');
  assert.equal(example.read(board), original);
});

test('merged matches exact branch before title and logs the title without its model note', t => {
  const task = row('CI-003', 'review', 'agent/codex/CI-003-board');
  const open = row('T-101', 'todo', 'agent/codex/CI-003-board-next');
  const example = fixture(t, {
    [board]: boardDocument([task, open], ['1. CI-003', '2. T-101']),
    [archive]: archiveDocument([], crlf),
    [changelog]: logDocument(undefined, crlf),
  });
  const args = ['merged', '--pr', '21', '--branch', 'agent/codex/CI-003-board',
    '--title', 'T-101 Repair board: merge handling (codex, gpt-6.2-sol)'];
  example.run(0, ...args);
  assert.equal(example.read(board), boardDocument([open], ['2. T-101']));
  assert.equal(example.read(archive), archiveDocument([task.replace('review', 'merged (PR #21)')], crlf));
  assert.equal(example.read(changelog), logDocument(
    `- ${new Date().toISOString().slice(0, 10)} · CI-003 · Repair board: merge handling · PR #21`, crlf,
  ));
  example.run(0, ...args, '--check');
});

test('merged falls back to leading IDs and preserves meaningful parentheses', t => {
  const first = row('T-101', 'review');
  const second = row('A12', 'review');
  const open = row('D-008', 'todo');
  const example = fixture(t, { [board]: boardDocument([first, second, open]) });
  example.run(0, 'merged', '--pr=22', '--branch=unlisted', '--title=T-101, A12: Work (follow D-008)');
  assert.equal(example.read(board), boardDocument([open]));
  assert.equal(example.read(archive), archiveDocument([first, second].map(line => line.replace('review', 'merged (PR #22)'))));
  assert.match(example.read(changelog), / · T-101, A12 · Work \(follow D-008\) · PR #22\n/);
});

test('merged marks all rows explicitly claiming the same branch', t => {
  const tasks = [row('T-063', 'review', 'shared'), row('T-080', 'in progress', 'shared')];
  const example = fixture(t, { [board]: boardDocument(tasks) });
  example.run(0, 'merged', '--pr=23', '--branch=shared', '--title=T-063 Update both');
  assert.equal(example.read(board), boardDocument([]));
  assert.match(example.read(archive), /\| T-080 \| .* \| merged \(PR #23\) \| shared \|/);
  assert.match(example.read(changelog), / · T-063, T-080 · Update both · PR #23\n/);
});

test('an unmatched PR only adds its changelog entry', t => {
  const original = boardDocument([row('T-079', 'done')], ['1. T-079']);
  const example = fixture(t, { [board]: original });
  example.run(0, 'merged', '--pr=24', '--branch=unlisted', '--title=Maintenance for T-079 (Antigravity)');
  assert.equal(example.read(board), original);
  assert.equal(example.read(archive), archiveDocument([]));
  assert.match(example.read(changelog), / · — · Maintenance for T-079 · PR #24\n/);
});

test('sync recovers a skipped branch merge and a linked review on a reused branch', t => {
  const first = row('T-101', 'in progress', 'shared');
  const review = 'review ([#17](https://example.test/pull/17))';
  const second = row('A12', review, 'shared');
  const open = row('D-008', 'review ([#18](https://example.test/pull/18))', 'other');
  const example = fixture(t, {
    [board]: boardDocument([first, second, open], ['1. T-101', '2. A12', '3. D-008'], crlf),
    [changelog]: logDocument(undefined, crlf),
  });
  const file = example.mergedJson([
    pull(19, 'shared', 'T-101 Add lights (codex, gpt-6.2-sol)', '2026-12-03T09:00:00Z'),
    pull(17, 'earlier', 'A12: Adjust lights', '2026-11-30T09:00:00Z'),
  ]);
  example.run(0, 'sync', '--merged-json', file);
  assert.equal(example.read(board), boardDocument([open], ['3. D-008'], crlf));
  assert.equal(example.read(archive), archiveDocument([
    first.replace('in progress', 'merged (PR #19)'), second.replace(review, 'merged (PR #17)'),
  ]));
  assert.equal(example.read(changelog), document([
    ...logHeader,
    '- 2026-12-03 · T-101 · Add lights · PR #19',
    previous,
    '- 2026-11-30 · A12 · Adjust lights · PR #17',
  ], crlf));
});

test('sync repairs board rows for PRs already in a combined changelog entry without duplicating them', t => {
  const open = row('T-079', 'review ([#88](https://example.test/pull/88))');
  const combined = '- 2026-12-03 · D-008 · Plans mentioning issue #89 · PR #87, #88';
  const example = fixture(t, { [board]: boardDocument([open]), [changelog]: logDocument(combined) });
  const missing = pull(89, 'maintenance', 'Routine maintenance', '2026-12-04T09:00:00Z');
  const file = example.mergedJson([
    pull(88, 'archived', 'T-079 Update', '2026-12-03T09:00:00Z'), missing, missing,
  ]);
  example.run(0, 'sync', '--merged-json', file);
  assert.equal(example.read(board), boardDocument([]));
  assert.match(example.read(archive), /\| T-079 \| .* \| merged \(PR #88\) \|/);
  assert.equal(example.read(changelog), logDocument(combined));
});

test('sync leaves partial, recurring, and blocked rows open despite merged branches or links', t => {
  const partial = row('T-025', 'T-025a done (PR #62); T-025b still to do', 'palisade');
  const recurring = row('T-020c', 'todo (recurring; batch 2 = PR #51)', 'translation');
  const blocked = row('T-101', 'blocked after [#90](https://example.test/pull/90)', 'radio');
  const claimed = row('T-063', 'claimed for [#90](https://example.test/pull/90)', 'different');
  const progress = row('T-080', 'in-progress', 'radio');
  const example = fixture(t, { [board]: boardDocument([partial, recurring, blocked, claimed, progress]) });
  const file = example.mergedJson([
    pull(51, 'translation', 'T-020c Batch 2', '2026-12-02T09:00:00Z'),
    pull(62, 'palisade', 'T-025a Finish the first part', '2026-12-03T09:00:00Z'),
    pull(90, 'radio', 'T-063 Restore the radio and save', '2026-12-04T09:00:00Z'),
  ]);
  example.run(0, 'sync', '--merged-json', file);
  assert.equal(example.read(board), boardDocument([partial, recurring, blocked]));
  assert.equal(example.read(archive), archiveDocument([
    row('T-063', 'merged (PR #90)', 'different'), row('T-080', 'merged (PR #90)', 'radio'),
  ]));
  assert.equal(example.read(changelog), logDocument('- 2026-12-04 · T-063, T-080 · Restore the radio and save · PR #90'));
});

test('sync with 100 PRs logs only the PR whose row it archives in this run', t => {
  const alreadyArchived = row('A12', 'merged (PR #60)', 'past-60');
  const task = row('T-063', 'review', 'radio');
  const example = fixture(t, { [board]: boardDocument([task]), [archive]: archiveDocument([alreadyArchived]) });
  const merged = Array.from({ length: 100 }, (_, index) =>
    pull(index + 1, `past-${index + 1}`, 'Historical work', '2026-11-30T09:00:00Z'));
  merged[89] = pull(90, 'radio', 'T-063 Restore the radio', '2026-12-04T09:00:00Z');
  const file = example.mergedJson(merged);
  example.run(0, 'sync', '--merged-json', file);
  assert.equal(example.read(board), boardDocument([]));
  assert.equal(example.read(archive), archiveDocument([alreadyArchived, row('T-063', 'merged (PR #90)', 'radio')]));
  assert.equal(example.read(changelog), logDocument('- 2026-12-04 · T-063 · Restore the radio · PR #90'));
  assert.equal(example.run(0, 'sync', '--merged-json', file).trim(), 'No changes.');
});

test('triggering a shared branch leaves a different linked review for sync', t => {
  const review = 'review ([#17](https://example.test/pull/17))';
  const earlier = row('A12', review, 'shared');
  const recent = row('T-101', 'in progress', 'shared');
  const example = fixture(t, { [board]: boardDocument([earlier, recent]) });
  const file = example.mergedJson([
    pull(17, 'earlier', 'A12 Adjust lights', '2026-11-30T09:00:00Z'),
    pull(19, 'shared', 'T-101 Add lights', '2026-12-03T09:00:00Z'),
  ]);
  example.run(0, 'merged', '--pr=19', '--branch=shared', '--title=T-101 Add lights');
  assert.equal(example.read(board), boardDocument([earlier]));
  example.run(0, 'sync', '--merged-json', file);
  assert.equal(example.read(archive), archiveDocument([
    recent.replace('in progress', 'merged (PR #19)'), earlier.replace(review, 'merged (PR #17)'),
  ]));
});

test('sync dry-run leaves files intact and a second sync changes nothing', t => {
  const original = boardDocument([row('A12', 'review', 'lane'), row('T-101', 'done')]);
  const example = fixture(t, { [board]: original });
  const file = example.mergedJson([pull(22, 'lane', 'A12 Update lamps', '2026-12-04T13:00:00Z')]);
  const args = ['sync', '--merged-json', file];
  assert.match(example.run(0, ...args, '--dry-run'), /\+.* · A12 · Update lamps · PR #22/);
  assert.equal(example.read(board), original);
  assert.equal(example.read(archive), archiveDocument([]));
  assert.equal(example.read(changelog), logDocument());
  example.run(0, ...args);
  const expected = paths.map(example.read);
  assert.equal(example.run(0, ...args).trim(), 'No changes.');
  assert.deepEqual(paths.map(example.read), expected);
  assert.equal(example.run(0, ...args, '--check').trim(), 'No changes.');
});

test('check and dry-run show the same diff and never write', t => {
  const original = boardDocument([row('A12', 'done')], ['1. A12']);
  const example = fixture(t, { [board]: original });
  const dry = example.run(0, 'tidy', '--dry-run');
  assert.equal(example.run(1, 'tidy', '--check'), dry);
  assert.match(dry, /^-1\. A12$/m);
  assert.match(dry, /^\+\| A12 \|/m);
  assert.equal(example.read(board), original);
  assert.equal(example.read(archive), archiveDocument([]));
  example.run(0, 'tidy');
  assert.equal(example.run(0, 'tidy', '--check').trim(), 'No changes.');
});

test('existing BOM, mixed endings, and missing final newline survive tidy', t => {
  const moved = row('A12', 'done');
  const archived = row('CI-001', 'merged');
  const queue = ['1. No task here'];
  const boardStart = '\uFEFF' + boardDocument([moved], queue, crlf).replace('board\r\n', 'board\n');
  const archiveStart = archiveDocument([archived]).trimEnd();
  const example = fixture(t, { [board]: boardStart, [archive]: archiveStart });
  example.run(0, 'tidy');
  assert.equal(example.read(board), boardStart.replace(moved + crlf, ''));
  assert.equal(example.read(archive), `${archiveStart}\n${moved}`);
});

test('tidy and check agree on a temporary copy of the current board', t => {
  const snapshot = Object.fromEntries(paths.map(path => [path, readFileSync(join(root, path))]));
  const example = fixture(t, snapshot);
  example.run(0, 'tidy');
  assert.equal(example.run(0, 'tidy', '--check').trim(), 'No changes.');
  for (const path of paths) assert.deepEqual(readFileSync(join(root, path)), snapshot[path]);
});
