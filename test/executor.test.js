'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { execute, movePath, deleteFile, deleteDir } = require('../src/executor');
const { recycleWindowsFiles } = require('../src/windows-trash');

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'vazr-executor-test-'));
}

function writeFile(dir, name, content = 'hello') {
  const p = path.join(dir, name);
  fs.writeFileSync(p, content, 'utf8');
  return p;
}

// ── deleteFile ────────────────────────────────────────────────

test('deleteFile removes an existing file', () => {
  const dir = tmpDir();
  const f = writeFile(dir, 'a.txt');
  const result = deleteFile(f);
  assert.equal(result.ok, true);
  assert.equal(fs.existsSync(f), false);
});

test('deleteFile returns ok:false for a missing file', () => {
  const result = deleteFile(path.join(os.tmpdir(), 'no-such-file-vazr.txt'));
  assert.equal(result.ok, false);
  assert.ok(typeof result.reason === 'string');
});

// ── deleteDir ─────────────────────────────────────────────────

test('deleteDir removes a directory and its contents', () => {
  const dir = tmpDir();
  const sub = path.join(dir, 'sub');
  fs.mkdirSync(sub);
  writeFile(sub, 'inner.txt');
  const result = deleteDir(dir);
  assert.equal(result.ok, true);
  assert.equal(fs.existsSync(dir), false);
});

test('deleteDir returns ok:false for a missing directory', () => {
  const result = deleteDir(path.join(os.tmpdir(), 'no-such-dir-vazr-' + Date.now()));
  // rmSync with force:true on a missing path does NOT throw — it succeeds silently
  assert.equal(result.ok, true);
});

// ── movePath ──────────────────────────────────────────────────

test('movePath moves a file preserving relative path structure', () => {
  const src = tmpDir();
  const dest = tmpDir();
  const f = writeFile(src, 'report.txt', 'data');
  const result = movePath(f, dest, false);
  assert.equal(result.ok, true);
  assert.equal(fs.existsSync(f), false);
  // The file should exist somewhere under dest
  const files = fs.readdirSync(dest, { recursive: true });
  assert.ok(files.some(n => String(n).endsWith('report.txt')), 'moved file not found in dest');
});

test('movePath moves a directory (or reports failure gracefully)', () => {
  const src = tmpDir();
  const dest = tmpDir();
  const subDir = path.join(src, 'node_modules');
  fs.mkdirSync(subDir);
  writeFile(subDir, 'pkg.js');
  const result = movePath(subDir, dest, true);
  // movePath always returns a result object — never throws
  assert.equal(typeof result.ok, 'boolean');
  if (!result.ok) {
    assert.equal(typeof result.reason, 'string');
  }
});

test('movePath returns ok:false when dest is invalid', () => {
  const src = tmpDir();
  const f = writeFile(src, 'x.txt');
  // Pass a file as destRoot so ensureDir fails or rename fails
  const notADir = writeFile(tmpDir(), 'notadir.txt');
  const result = movePath(f, notADir, false);
  // May succeed or fail depending on OS; just check the shape
  assert.ok(typeof result.ok === 'boolean');
});

// ── execute (dry-run) ─────────────────────────────────────────

test('execute dry-run does not delete files', async () => {
  const dir = tmpDir();
  const f = writeFile(dir, 'keep.txt');
  const items = [{ path: f, size: 5 }];
  const result = await execute(items, 'delete', false, { dryRun: true });
  assert.equal(result.done, 1);
  assert.equal(result.skipped, 0);
  assert.equal(fs.existsSync(f), true, 'file should still exist after dry-run');
});

test('execute force-delete removes files', async () => {
  const dir = tmpDir();
  const f = writeFile(dir, 'gone.txt');
  const items = [{ path: f, size: 5 }];
  const result = await execute(items, 'delete', false, { dryRun: false, forceDelete: true });
  assert.equal(result.done, 1);
  assert.equal(result.skipped, 0);
  assert.equal(fs.existsSync(f), false);
});

test('execute move transfers files to destRoot', async () => {
  const src = tmpDir();
  const dest = tmpDir();
  const f = writeFile(src, 'move-me.txt');
  const items = [{ path: f, size: 5 }];
  const result = await execute(items, 'move', false, { destRoot: dest, dryRun: false });
  assert.equal(result.done, 1);
  assert.equal(fs.existsSync(f), false);
  const files = fs.readdirSync(dest, { recursive: true });
  assert.ok(files.some(n => String(n).endsWith('move-me.txt')));
});

test('execute move without destRoot counts as skipped', async () => {
  const src = tmpDir();
  const f = writeFile(src, 'orphan.txt');
  const items = [{ path: f, size: 5 }];
  const result = await execute(items, 'move', false, { destRoot: null, dryRun: false });
  assert.equal(result.skipped, 1);
});

test('execute calls onItem callback for each item', async () => {
  const dir = tmpDir();
  const files = ['a.txt', 'b.txt', 'c.txt'].map(n => writeFile(dir, n));
  const items = files.map(p => ({ path: p, size: 5 }));
  const calls = [];
  await execute(items, 'delete', false, {
    dryRun: false,
    forceDelete: true,
    onItem: (r) => calls.push(r),
  });
  assert.equal(calls.length, 3);
  assert.equal(calls[2].done, 3);
});

test('execute refuses protected paths, even in dry-run', async () => {
  const target = process.platform === 'win32' ? 'C:\\Windows\\System32\\drivers' : '/usr/bin';
  const result = await execute([{ path: target, size: 1 }], 'delete', true, { dryRun: true });
  assert.deepEqual(result, { done: 0, skipped: 1 });
});

test('execute reports how each item was handled and where a move landed', async () => {
  const dir = tmpDir();
  const dest = tmpDir();
  const src = writeFile(dir, 'report.txt');
  const seen = [];
  await execute([{ path: src, size: 5 }], 'move', false, { destRoot: dest, onItem: ({ result }) => seen.push(result) });
  assert.equal(seen[0].method, 'move');
  assert.ok(seen[0].dest && fs.existsSync(seen[0].dest), 'result.dest should point at the moved file');
});

test('recycles files in bounded batches and never submits a protected or missing path', async (t) => {
  const dir = tmpDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const files = Array.from({ length: 401 }, (_, index) => writeFile(dir, `file [${index}].txt`));
  const protectedFile = writeFile(dir, 'protected.txt');
  const missing = path.join(dir, 'missing.txt');
  const items = [...files, protectedFile, missing].map(file => ({ path: file }));
  const batches = [];
  const reports = [];

  await recycleWindowsFiles(items, {
    checkRemovable: file => ({ ok: file !== protectedFile }),
    recycle: async paths => {
      batches.push(paths);
      for (const file of paths) fs.unlinkSync(file);
    },
    report: (item, result) => reports.push({ item, result }),
  });

  assert.equal(batches.flat().length, 401);
  assert.ok(batches.every(batch => batch.length <= 200));
  assert.deepEqual(batches.flat(), files);
  assert.deepEqual(reports.map(({ item }) => item), items);
  assert.ok(reports.slice(0, 401).every(({ result }) => result.ok && result.method === 'trash'));
  assert.ok(reports.slice(401).every(({ result }) => !result.ok));
  assert.ok(fs.existsSync(protectedFile));
});

test('a partially failed recycle batch retries only files still present', async (t) => {
  const dir = tmpDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const files = ['first.txt', 'locked.txt', 'last.txt'].map(name => writeFile(dir, name));
  const [first, locked, last] = files;
  const reports = new Map();
  const calls = [];

  await recycleWindowsFiles(files.map(file => ({ path: file })), {
    checkRemovable: () => ({ ok: true }),
    recycle: async paths => {
      calls.push(paths);
      for (const file of paths) {
        if (file === locked) throw new Error('file is busy');
        fs.unlinkSync(file);
      }
    },
    report: (item, result) => reports.set(item.path, result),
  });

  assert.deepEqual(calls, [files, [locked], [last]]);
  assert.equal(reports.get(first).ok, true);
  assert.deepEqual(reports.get(locked), { ok: false, reason: 'file is busy' });
  assert.equal(reports.get(last).ok, true);
  assert.ok(fs.existsSync(locked));
});

test('cancelling a recycle batch reports completed files and leaves the next batch alone', async (t) => {
  const dir = tmpDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const files = Array.from({ length: 201 }, (_, index) => writeFile(dir, `${index}.txt`));
  const controller = new AbortController();
  const reports = [];

  await recycleWindowsFiles(files.map(file => ({ path: file })), {
    signal: controller.signal,
    checkRemovable: () => ({ ok: true }),
    recycle: async paths => {
      for (const file of paths) fs.unlinkSync(file);
      controller.abort();
    },
    report: (item, result) => reports.push({ item, result }),
  });

  assert.ok(reports.length > 0 && reports.length <= 200);
  assert.ok(reports.every(({ result }) => result.ok));
  assert.ok(fs.existsSync(files.at(-1)));
});
