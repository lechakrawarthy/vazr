'use strict';

const fs = require('fs');
const path = require('path');

// trash already uses 200-item chunks on Windows. Budget for quoting, the
// executable path and Windows' 32,767-character command-line limit.
const MAX_FILES = 200;
const MAX_ARGUMENT_CHARS = 24_000;

function* batches(items) {
  let batch = [];
  let chars = 0;
  for (const item of items) {
    const file = path.resolve(item.path);
    const cost = file.length + 3;
    if (batch.length && (batch.length === MAX_FILES || chars + cost > MAX_ARGUMENT_CHARS)) {
      yield batch;
      batch = [];
      chars = 0;
    }
    batch.push({ item, file });
    chars += cost;
  }
  if (batch.length) yield batch;
}

async function recycleBatch(entries, recycle, results, signal) {
  if (entries.length === 0 || signal?.aborted) return;
  let error;
  try {
    await recycle(entries.map(({ file }) => file));
  } catch (err) {
    // Windows may have recycled some files before an error stopped the batch.
    error = err;
  }

  const pending = [];
  for (const entry of entries) {
    try {
      const current = fs.lstatSync(entry.file, { throwIfNoEntry: false });
      if (!current) {
        results.set(entry, { ok: true, method: 'trash' });
      } else if (current.ino !== entry.stat.ino || current.dev !== entry.stat.dev ||
                 current.birthtimeMs !== entry.stat.birthtimeMs) {
        results.set(entry, { ok: false, reason: 'path changed during cleanup' });
      } else {
        pending.push(entry);
      }
    } catch (err) {
      results.set(entry, { ok: false, reason: err.message });
    }
  }

  if (!error || entries.length === 1) {
    for (const entry of pending) {
      results.set(entry, { ok: false, reason: error?.message ?? 'file still exists after recycling' });
    }
  } else if (pending.length) {
    const middle = Math.ceil(pending.length / 2);
    await recycleBatch(pending.slice(0, middle), recycle, results, signal);
    await recycleBatch(pending.slice(middle), recycle, results, signal);
  }
}

async function recycleWindowsFiles(items, { checkRemovable, recycle, report, signal }) {
  for (const batch of batches(items)) {
    if (signal?.aborted) break;
    const results = new Map();
    const candidates = [];
    const seen = new Set();
    for (const entry of batch) {
      try {
        const guard = checkRemovable(entry.file);
        if (!guard.ok) {
          results.set(entry, guard);
          continue;
        }
        const key = entry.file.toLowerCase();
        if (seen.has(key)) {
          results.set(entry, { ok: false, reason: 'path already selected in this batch' });
          continue;
        }
        seen.add(key);
        entry.stat = fs.lstatSync(entry.file);
        if (!entry.stat.isFile() && !entry.stat.isSymbolicLink()) {
          results.set(entry, { ok: false, reason: 'expected a file or symbolic link' });
          continue;
        }
        candidates.push(entry);
      } catch (err) {
        results.set(entry, { ok: false, reason: err.message });
      }
    }

    await recycleBatch(candidates, recycle, results, signal);
    for (const entry of batch) {
      const result = results.get(entry);
      if (result) report(entry.item, result);
    }
  }
}

module.exports = { recycleWindowsFiles };
