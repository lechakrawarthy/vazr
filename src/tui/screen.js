'use strict';

const chalk = require('chalk');
const {
  ESC, SPIN, vlen, rpad, lpad, clamp,
  tok, fmtBytesC, fmtBytes, fmtN,
  semanticBar, actLabel, resolveAction,
} = require('./tokens');

// ── Screen ─────────────────────────────────────────────────────
class Screen {
  constructor() {
    this._buf = [];
    this._lastFlush = 0;
    process.stdout.on('resize', () => { });
  }

  get W() { return (process.stdout.columns || 100) - 1; }
  get H() { return (process.stdout.rows || 30) - 1; }

  push(s) {
    if (this._buf.length < this.H) this._buf.push(s);
  }

  blank(n = 1) {
    for (let i = 0; i < n; i++) {
      if (this._buf.length < this.H) this._buf.push('');
    }
  }

  flush() {
    process.stdout.write(ESC.home + this._buf.join(ESC.eraseRight + '\n') + ESC.eraseDown);
    this._buf = [];
    this._lastFlush = Date.now();
  }

  tick() {
    if (Date.now() - this._lastFlush >= 80) this.flush();
    else this._buf = [];
  }

  // ── Shared header & footer ──────────────────────────────────
  _header(metaLeft, metaRight) {
    const art = [
      "██╗   ██╗  █████╗ ███████╗██████╗           ☠  ELIMINATE DISK BLOAT  ☠",
      "██║   ██║ ██╔══██╗╚══███╔╝██╔══██╗         ╔═══════════════════════════╗",
      "╚██╗ ██╔╝ ███████║  ███╔╝ ██████╔╝         ║  FIND · REVIEW · DESTROY  ║",
      " ╚████╔╝  ██╔══██║███████╗██╔══██╗         ╚═══════════════════════════╝",
    ];
    for (const a of art) this.push(tok.brand(a));
    this.push(tok.brandDim('─'.repeat(this.W)));

    const mlLen = vlen(metaLeft);
    const mrLen = vlen(metaRight);
    if (mlLen + mrLen + 2 > this.W) {
      this.push(metaLeft);
      this.push(lpad(metaRight, this.W));
    } else {
      const space = Math.max(0, this.W - mlLen - mrLen);
      this.push(metaLeft + ' '.repeat(space) + metaRight);
    }
    this.push(tok.brandDim('─'.repeat(this.W)));
  }

  _footer(info) {
    this.push(tok.brandDim('─'.repeat(this.W)));
    const dkill = tok.muted('VAZR v2');
    const dLen = vlen(dkill);
    const iLen = vlen(info);

    if (iLen + dLen + 2 > this.W) {
      this.push('  ' + info);
    } else {
      const space = Math.max(0, this.W - iLen - dLen);
      this.push(info + ' '.repeat(space) + dkill);
    }
  }

  // ── SCAN frame ────────────────────────────────────────────────
  renderScan(_version, scanText, foundCount, foundBytes) {
    const spin = tok.brand(SPIN[Math.floor(Date.now() / 80) % SPIN.length]);
    const mw = this.W - 30;
    const st = scanText.length > mw ? '…' + scanText.slice(-mw) : scanText;
    const ml = spin + '  ' + tok.primary(st);
    const bytesLabel = foundBytes > 0 ? ' · ~' + fmtBytes(foundBytes) + ' reclaimable' : '';
    const mr = tok.muted(fmtN(foundCount) + ' found' + bytesLabel);
    this._header(ml, mr);
    this.blank(2);

    const phase = (Date.now() % 1600) / 1600;
    const wave = 0.15 + 0.25 * Math.abs(Math.sin(phase * Math.PI));
    this.push('  ' + semanticBar(1e9, wave, Math.max(10, this.W - 4)));

    this.blank(Math.max(1, this.H - this._buf.length - 2));
    this._footer(tok.muted('Press Ctrl+C to exit'));
  }

  // ── REVIEW frame ──────────────────────────────────────────────
  renderReview(_version, categories, cursorIdx, checked, flags) {
    // Rendered in the caller's order: cursorIdx indexes into this same array, so
    // re-sorting here would highlight one row while Space toggles another.
    const sorted = categories;
    const totalSize = sorted.reduce((s, c) => s + c.size, 0);
    const totalCount = sorted.reduce((s, c) => s + c.count, 0);
    const maxSize = Math.max(1, ...sorted.map(c => c.size));

    const sizeFor = act => sorted
      .filter(c => checked.has(c.key) && resolveAction(c.defaultAction, flags.destAvailable) === act)
      .reduce((s, c) => s + c.size, 0);
    const toDel = sizeFor('delete');
    const toMov = sizeFor('move');
    const freeable = toDel + toMov;

    const flicker = Math.floor(Date.now() / 900) % 2 === 0;
    const pill = chalk.bgHex('#1a2a1a').green(' ' + (flicker ? tok.brand('◉') : tok.brandDim('◉')) + ' SCAN COMPLETE ') +
      tok.primary(` — ${categories.length} cats · ${fmtN(totalCount)} files`) +
      (flags.dryRun ? '  ' + tok.warnBold('· DRY RUN') : '') +
      (flags.forceDelete ? '  ' + tok.dangerBold('· FORCE DELETE') : '');

    const freeMsg = tok.muted('FREE: ') + (freeable > 0 ? tok.brand('↑ ' + fmtBytes(freeable)) + ' ' : tok.muted('---'));
    this._header(pill, freeMsg);

    const W = this.W;
    const isSplit = W >= 90;
    const rW = 34;
    const lW = isSplit ? W - rW - 3 : W;

    const numW = 2;
    const barW = 10;
    const pctW = 4;
    const sizeW = 10;
    const actW = 10;
    const catW = Math.max(10, lW - numW - sizeW - barW - pctW - actW - 14);

    const leftCols = [];
    leftCols.push(
      tok.muted(rpad(' #', numW + 1)) + ' ' +
      tok.muted(rpad('CATEGORY', catW + 4)) +
      tok.muted(lpad('SIZE', sizeW)) + '  ' +
      tok.muted(rpad('RECLAIM %', barW + pctW + 2)) +
      tok.muted(rpad('ACTION', actW))
    );
    leftCols.push(tok.brandDim('─'.repeat(lW)));

    sorted.forEach((cat, i) => {
      const active = i === cursorIdx;
      const isChk = checked.has(cat.key);
      const hasItems = cat.count > 0;

      const ptr = active ? tok.brand('▶') : ' ';
      const chk = isChk ? tok.brand('✓') : tok.brandDim('·');

      const baseLbl = cat.label.length > catW ? cat.label.substring(0, catW - 1) + '…' : cat.label;
      const lbl = hasItems ? tok.primary(baseLbl) : tok.muted(baseLbl);

      const ratio = maxSize > 0 && hasItems ? cat.size / maxSize : 0;
      const barFilled = Math.round(clamp(ratio, 0, 1) * barW);
      const bColor = cat.size >= 1e9 ? chalk.red : cat.size >= 100e6 ? chalk.yellow : tok.brand;
      const barStr = hasItems ? bColor('▓'.repeat(barFilled)) + tok.dim('░'.repeat(barW - barFilled)) : tok.dim('░'.repeat(barW));
      const pctStr = hasItems ? fmtPct(cat.size, totalSize) : '  0%';

      const sz = hasItems ? fmtBytesC(cat.size) : tok.muted('       0 B');
      const act = hasItems ? actLabel(cat.defaultAction, flags.destAvailable) : tok.muted('──────');
      const num = tok.muted(String(i + 1).padStart(numW));

      const rowContent = num + '  ' + ptr + ' ' + chk + ' ' + rpad(lbl, catW) + '  ' +
        lpad(sz, sizeW) + '  ' +
        barStr + ' ' + tok.muted(rpad(pctStr, pctW)) + '  ' +
        act;

      if (active) {
        leftCols.push(chalk.bgHex('#0a200a')(rpad(rowContent, lW)));
      } else {
        leftCols.push(rpad(rowContent, lW));
      }
    });

    const rightCols = [];
    if (isSplit) {
      rightCols.push(tok.muted('FILES IN FOCUS'.padEnd(rW)));
      rightCols.push(tok.brandDim('─'.repeat(rW)));

      const activeCat = sorted[cursorIdx];
      if (activeCat && activeCat.items && activeCat.items.length > 0) {
        const topFiles = [...activeCat.items].sort((a, b) => (b.size || 0) - (a.size || 0)).slice(0, 6);
        for (let i = 0; i < topFiles.length; i++) {
          const item = topFiles[i];
          const conn = i === topFiles.length - 1 ? '└─' : '├─';
          const sz = fmtBytesC(item.size || 0);
          const mw = Math.max(5, rW - 14);
          const p = item.path.length > mw ? '…' + item.path.slice(-(mw - 1)) : item.path;
          rightCols.push(tok.brandDim(conn) + ' ' + lpad(sz, 8) + ' ' + tok.muted(p));
        }
      } else {
        rightCols.push(tok.muted('No file data.'));
      }

      // padH reserved for future vertical padding between file list and summary

      const summary = [];
      const selSize = sorted.filter(c => checked.has(c.key)).reduce((s, c) => s + c.size, 0);
      summary.push(tok.brandDim('─'.repeat(rW)));
      summary.push(tok.muted('Total found   ') + lpad(tok.primary(fmtBytes(totalSize)), rW - 14 + vlen(tok.primary(''))));
      summary.push(tok.muted('Selected      ') + lpad(tok.primary(fmtBytes(selSize)), rW - 14 + vlen(tok.primary(''))));
      summary.push(tok.muted('To delete     ') + lpad(tok.danger(fmtBytes(toDel)), rW - 14 + vlen(tok.danger(''))));
      summary.push(tok.muted('To move       ') + lpad(tok.warn(fmtBytes(toMov)), rW - 14 + vlen(tok.warn(''))));
      summary.push('');
      const frees = freeable > 0 ? tok.brand('↑ FREE ' + fmtBytes(freeable)) : tok.muted('Select categories');
      summary.push(chalk.bgHex('#0a1a0a')(rpad('  ' + frees, rW)));

      while (rightCols.length + summary.length < leftCols.length) rightCols.push('');
      rightCols.push(...summary);
    }

    const maxH = isSplit ? Math.max(leftCols.length, rightCols.length) : leftCols.length;
    for (let i = 0; i < maxH; i++) {
      let L = leftCols[i] || '';
      if (isSplit) L = rpad(L, lW);

      if (isSplit) {
        const R = rightCols[i] || '';
        this.push(L + ' ' + tok.brandDim('│') + ' ' + R);
      } else {
        if (leftCols[i]) this.push(leftCols[i]);
      }
    }

    if (!isSplit) {
      const selSize = sorted.filter(c => checked.has(c.key)).reduce((s, c) => s + c.size, 0);
      if (this._buf.length + 6 < this.H) {
        this.push(tok.brandDim('─'.repeat(this.W)));
        this.push(tok.muted('Selected      ') + tok.primary(fmtBytes(selSize)));
        this.push(tok.muted('To delete     ') + tok.danger(fmtBytes(toDel)));
        this.push(tok.muted('To move       ') + tok.warn(fmtBytes(toMov)));
        const frees = freeable > 0 ? tok.brand('↑ FREE ' + fmtBytes(freeable)) : tok.muted('Select categories');
        this.push(frees);
      }
    }

    this.blank(Math.max(0, this.H - this._buf.length - 2));

    const sortLabel = 'sort:' + (flags.currentSort || 'size');
    const binds = [
      ['↑↓', 'nav'], ['Space', 'tog'], ['→', 'items'], ['D', 'del'],
      ['M', 'mov'], ['S', sortLabel], ['Enter', 'run'], ['Q', 'quit'],
    ];
    let bstrs = [];
    let curLen = 0;
    for (const [k, d] of binds) {
      const str = chalk.bgHex('#1a2a1a').green(' ' + k + ' ') + tok.muted(' ' + d);
      const l = vlen(str);
      if (curLen + l + 3 < this.W) { bstrs.push(str); curLen += l + 3; }
    }
    this._footer(bstrs.join('   '));
  }

  // ── ITEMS frame (one category, item by item) ─────────────────
  renderItems(_version, cat, items, cursorIdx, skip) {
    const kept = items.filter(i => !skip.has(i.path));
    const keptSize = kept.reduce((s, i) => s + (i.size || 0), 0);
    const ml = tok.brand(' ' + cat.label) + tok.muted(`  ${fmtN(kept.length)} of ${fmtN(items.length)} selected`);
    this._header(ml, tok.muted('SELECTED: ') + tok.brand(fmtBytes(keptSize)));

    // Keep the cursor roughly centred once the list is taller than the screen.
    const rows = Math.max(3, this.H - this._buf.length - 3);
    const top = clamp(cursorIdx - Math.floor(rows / 2), 0, Math.max(0, items.length - rows));
    const labelW = Math.max(10, this.W - 20);
    for (let i = top; i < Math.min(items.length, top + rows); i++) {
      const item = items[i];
      const active = i === cursorIdx;
      const off = skip.has(item.path);
      const text = itemLabel(item);
      const shown = text.length > labelW ? '…' + text.slice(-(labelW - 1)) : text;
      const row = ' ' + (active ? tok.brand('▶') : ' ') + ' ' + (off ? tok.brandDim('·') : tok.brand('✓')) + ' ' +
        lpad(fmtBytesC(item.size || 0), 10) + '  ' + (off ? tok.muted(shown) : tok.primary(shown));
      this.push(active ? chalk.bgHex('#0a200a')(rpad(row, this.W)) : row);
    }

    this.blank(Math.max(0, this.H - this._buf.length - 2));
    const binds = [['↑↓', 'nav'], ['Space', 'tog'], ['A', 'all/none'], ['←', 'back']];
    this._footer(binds.map(([k, d]) => chalk.bgHex('#1a2a1a').green(' ' + k + ' ') + tok.muted(' ' + d)).join('   '));
  }

  // ── CONFIRM frame ────────────────────────────────────────────
  renderConfirm(_version, plan) {
    this._header(tok.brand(' ☠ Confirm Plan'), tok.muted('review before running'));
    this.blank();

    for (const item of plan) {
      const icon = item.action === 'delete' ? tok.danger('✕ DELETE') : tok.warn('→  MOVE ');
      const maxL = Math.max(10, this.W - 30);
      const lText = item.label.length > maxL ? item.label.substring(0, maxL - 1) + '…' : item.label;
      const label = rpad(tok.primary(lText), maxL + 4);
      const sz = fmtBytesC(item.size);
      this.push('    ' + icon + '  ' + label + '  ' + sz);
    }
    this.blank(Math.max(1, this.H - this._buf.length - 2));

    const binds = [['Y', 'Yes, proceed'], ['N / Q', 'Cancel']];
    const info = tok.muted('Proceed?   ') + binds.map(([k, d]) => chalk.bgHex('#1a2a1a').green(' ' + k + ' ') + tok.muted(' ' + d)).join('   ');
    this._footer(info);
  }

  // ── EXECUTE frame ────────────────────────────────────────────
  renderExecute(_version, catLabel, action, done, total, { elapsedSeconds = 0, stopping = false, dryRun = false } = {}) {
    const ratio = total > 0 ? done / total : 0;
    const actC = action === 'delete' && !dryRun ? tok.danger : tok.warn;
    const verb = dryRun ? 'PREVIEWING' : action === 'delete' ? 'DELETING' : 'MOVING';

    const labelWidth = Math.max(1, this.W - verb.length - 2);
    const ml = actC(verb + '  ') + tok.primary(catLabel.substring(0, labelWidth));
    const mr = tok.muted(fmtN(done) + ' / ' + fmtN(total));

    if (this.W >= 70 && this.H >= 14) this._header(ml, mr);
    else {
      this.push(ml);
      this.push(mr);
    }
    const elapsed = Math.floor(elapsedSeconds / 60) + 'm ' + (elapsedSeconds % 60) + 's';
    this.push('  ' + tok.bold(Math.round(ratio * 100) + '%') + ' · Elapsed ' + elapsed);
    this.push('  ' + (stopping ? tok.warn('Stopping after the current operation…') : tok.primary('Ctrl+C to stop')));
    this.blank();
    this.push('  ' + semanticBar(action === 'delete' ? 1e9 : 500e6, ratio, Math.max(10, this.W - 4)));
  }

  // ── DONE frame ──────────────────────────────────────────────
  renderDone(_version, results, destRoot, dryRun) {
    const title = dryRun ? tok.warnBold('DRY RUN COMPLETE') : tok.successBold('✓ ALL DONE!');
    const scanSec = results.scanDurationMs != null
      ? (results.scanDurationMs / 1000).toFixed(1) + 's'
      : null;
    const metaRight = scanSec ? tok.muted('scan ' + scanSec) : '';
    this._header(title, metaRight);
    this.blank();

    this.push('  ' + tok.muted('Processed  ') + tok.success(fmtN(results.done) + ' items'));
    if (results.moved > 0) this.push('  ' + tok.muted('Moved to   ') + tok.warn((destRoot || '').substring(0, Math.max(10, this.W - 20))));
    if (results.skipped > 0) this.push('  ' + tok.muted('Skipped    ') + tok.muted(fmtN(results.skipped) + ' (locked or in use)'));
    if (results.scanned != null) this.push('  ' + tok.muted('Scanned    ') + tok.muted(fmtN(results.scanned) + ' items found'));
    this.blank();
    if (dryRun) this.push('  ' + tok.dim('Re-run without --dry-run to apply changes.'));

    this.blank(Math.max(0, this.H - this._buf.length - 2));
    this._footer(tok.muted('Press any key to dismiss'));
  }

  // ── FORCE DELETE frame ────────────────────────────────────────
  renderForceDelete(_version) {
    this._header(tok.dangerBold('!! FORCE DELETE !!'), tok.muted('v' + _version));
    this.blank();
    this.push('  ' + tok.dangerBold('PERMANENT DELETION — files will NOT go to Trash / Recycle Bin.'));
    this.blank();
    this.push('  ' + tok.danger('All selected DELETE actions will bypass the OS trash.'));
    this.push('  ' + tok.danger('This cannot be undone.'));
    this.blank();
    this.push('  ' + tok.muted('Press Ctrl+C to abort.'));
    this.flush();
  }
}

// Helper used by fmtPct inside renderReview (pulled from tokens)
const { fmtPct } = require('./tokens');

/**
 * One line describing an item in the item picker. Dev artifacts and tool caches
 * also say what they are and, for projects, how long they have been idle.
 * @param {{ path: string, ecosystem?: string, lastActivityMs?: number }} item
 * @returns {string}
 */
function itemLabel(item) {
  if (!item.ecosystem) return item.path;
  const idleDays = item.lastActivityMs ? Math.floor((Date.now() - item.lastActivityMs) / 86400000) : null;
  return item.path + '  ' + item.ecosystem + (idleDays !== null ? ' · idle ' + idleDays + 'd' : '');
}

module.exports = { Screen, itemLabel };
