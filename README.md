# @lechakrawarthy/vazr

[![npm version](https://img.shields.io/npm/v/@lechakrawarthy/vazr.svg)](https://www.npmjs.com/package/@lechakrawarthy/vazr)
[![npm downloads](https://img.shields.io/npm/dm/@lechakrawarthy/vazr.svg)](https://www.npmjs.com/package/@lechakrawarthy/vazr)
[![CI](https://github.com/lechakrawarthy/vazr/actions/workflows/ci.yml/badge.svg)](https://github.com/lechakrawarthy/vazr/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js >=18](https://img.shields.io/badge/node-%3E%3D18-brightgreen)]()

> **Surgical disk cleanup for people who know what they're doing.**

**Quick Links:** [Features](#features) · [Quick Start](#quick-start) · [CLI Reference](#cli-reference) · [Profiles](#profiles-v13) · [Export](#export-v12) · [Config](#config-file) · [Contributing](CONTRIBUTING.md)

🌍 **Languages:** English (default) · [Español](README.es.md) — want to add yours? Look for an issue labeled [`translation`](https://github.com/lechakrawarthy/vazr/issues?q=is%3Aissue+is%3Aopen+label%3Atranslation), or open one for a language that isn't listed.

---

## Why vazr

Every other disk cleaner asks *"how much can I delete?"*  
vazr asks *"what actually shouldn't be here?"*

That's a fundamentally different frame. vazr is built for developers who want surgical precision - not a blunt nuke. It scans by category, shows you a breakdown before you act, lets you define reusable cleanup profiles, and exports results to pipe into other tools. Safe defaults. Zero surprises.

## TUI Preview

![Vazr dry-run demo showing the scan results and confirming that no files were deleted](https://raw.githubusercontent.com/lechakrawarthy/vazr/main/docs/vazr-demo.gif)

Preview what you could reclaim without deleting or moving files:

```bash
npx @lechakrawarthy/vazr@latest --dry-run
```

[View the static terminal screenshot](https://raw.githubusercontent.com/lechakrawarthy/vazr/main/vazr_preview.png).

---

## Quick Start

No install needed:

```bash
npx @lechakrawarthy/vazr@latest
```

Or install globally:

```bash
npm install -g @lechakrawarthy/vazr
vazr
```

---

## Features

### Core
- **Interactive TUI** - keyboard-driven review with live size breakdown before you commit to anything
- **5 scan categories** - temp/cache, old downloads, large media, dev artifacts (node_modules, dist, .cache...), other large files
- **Safe delete by default** - deletes go to OS Trash/Recycle Bin; permanent delete requires `--force-delete` and typing `DELETE` to confirm
- **Move to external drive** - preserves original folder structure on the destination
- **`--dry-run`** - full scan and preview with zero side effects
- **Audit log** - timestamped record of every operation at `~/.vazr/logs/cleanup.log`
- **Cross-platform** - Windows, macOS, Linux

### v1.2 - Sharpen the Blade
- **Category summary before TUI** - see total size per category and percentage share before entering the interactive review; strategic decision before tactical one
- **Sort in TUI** - press `S` to cycle sort modes (size → name → count); `--sort` sets the default
- **`--export`** - dump scan results as JSON or CSV without opening the TUI; pipe into other tools or save to file
- **Smarter age detection** - old downloads now use `max(mtime, atime)` so recently-opened files aren't falsely flagged
- **Enhanced `--version`** - reports `vazr/x.y.z node/vX platform/arch` for easier debugging

### v1.3 - Profiles
- **Named profiles** - save and reuse cleanup configurations in `~/.vazr/profiles/`
- **5 built-in profiles** - `minimal`, `aggressive`, `media`, `dry-run`, `downloads` - zero setup needed
- **Profile CLI** - `vazr profile list / create / export / import / delete`
- **Project-local config** - drop a `.vazr.json` in any directory and vazr auto-applies it; commit it to a repo so the whole team gets the same behavior
- **`--profile`** flag - `vazr --profile minimal` to apply any named profile; explicit CLI flags always win

### v1.4 - The Performance Update
- **~1.5x faster scans** - the dev-artifacts, large-media, catch-all, and old-downloads scans used to independently re-walk the same directory trees (up to 4x over on a repo-heavy machine); they're now one unified pass. Measured on a real dev machine: ~58% fewer `readdir` calls, ~50% fewer `stat` calls
- **Live space estimate** - the scan screen now shows a running "~X reclaimable" total as it finds things, instead of only revealing it once scanning finishes
- **`--exclude <paths>`** - skip specific paths during scanning (comma-separated, repeatable, or set `excludePaths` in a config file); excluded paths are pruned before they're even read, so this speeds up scans too, not just filters them
- **`--verbose`** - see exactly which roots are being scanned, which folders get flagged as dev artifacts, and which paths get skipped
- **Update notices** - a one-line, opt-out nudge at the end of a run if a newer version is on npm; never blocks a scan, fails silently offline

### v1.5 - The Trust Update
- **Project-aware detection** - a `node_modules`, `build/`, `target/`, `bin/`… folder is only flagged when its project proves what it is (`package.json`, `Cargo.toml`, `*.csproj`, `pyvenv.cfg`…). Your hand-made `Documents/build` folder is never a candidate
- **Idle vs. active projects** - vazr reads each project's last activity (files + git index) and only pre-selects artifacts from projects idle for 30+ days. The repo you're working in today stays untouched unless you ask. Tune with `--stale-days`
- **More ecosystems** - .NET, Python virtualenvs and tool caches, Angular, Dart/Flutter, Swift, Elixir, Haskell, Zig; each artifact is tagged with its ecosystem in exports
- **Last-line safety check** - every delete/move refuses filesystem roots, your home folder, scan roots, and system directories, even in a dry run
- **Script-safe `--export`** - never prompts, and stdout is only the report, so `vazr --export json > report.json` works in CI and pipes

### v1.6 - The Precision Update
- **Pick individual items** - press `→` on any category to see its items largest-first and toggle them one by one; dev artifacts show their ecosystem and how long the project has been idle
- **Undo** - every run is journaled to `~/.vazr/history`. `vazr undo` moves files back where they came from (and tells you where deleted items went); `vazr history` lists recent runs
- **Tool caches** - npm, pnpm, Yarn, pip, Cargo, Gradle, NuGet, Go, Playwright/Puppeteer browsers, Xcode DerivedData, sized and listed in their own category (never pre-selected)
- **Unattended runs** - `vazr --only temp,devArt --yes` cleans without the TUI for cron/Task Scheduler; it needs `--only` or `--profile`, refuses `--force-delete`, and exits 2 if anything failed
- **Faster focused runs** - `--only` and profiles skip the scans they don't need (`--only caches`: 7m48s → 15s on a real machine)

---

## Common Workflows

| Goal | Command |
|---|---|
| Safe preview | `vazr --dry-run` |
| Full interactive cleanup | `vazr` |
| Only node_modules + temp | `vazr --profile minimal` |
| Everything, aggressive | `vazr --profile aggressive` |
| Export scan to JSON | `vazr --export json > bloat-report.json` |
| Export scan to CSV | `vazr --export csv --export-output report.csv` |
| Move files to another drive | `vazr --target "D:\Archive"` |
| Custom thresholds | `vazr --min-media 50 --old-days 14` |
| Treat projects idle for 2 weeks as stale | `vazr --stale-days 14` |
| Sort by name in TUI | `vazr --sort name` |
| Skip a path entirely | `vazr --exclude "D:\Backups,E:\Media"` |
| See exactly what's being scanned | `vazr --verbose` |
| Clean only some categories, no TUI | `vazr --only temp,devArt --yes` |
| Weekly unattended cleanup | `vazr --profile minimal --yes` (cron / Task Scheduler) |
| Put back what the last run moved | `vazr undo` |

---

## CLI Reference

```
Usage: vazr [options] [command]

Options:
  -v, --version              vazr/x.y.z  node/vX  platform/arch
  -t, --target <path>        Destination for moved files (e.g. D:\Archive)
  --config <path>            Path to JSON config file
  --log-file <path>          Path to audit log file
  --dry-run                  Preview without touching anything
  --force-delete             Permanent delete - bypasses Trash/Recycle Bin
  --min-media <mb>           Flag media files larger than N MB (default: 100)
  --min-large <mb>           Flag all files larger than N MB (default: 500)
  --old-days <days>          Flag downloads not accessed in N days (default: 60)
  --stale-days <days>        Pre-select build artifacts of projects idle N+ days (default: 30)
  --sort <mode>              Initial TUI sort: size (default) | name | count
  --profile <name>           Apply a named profile (built-in or user-defined)
  --exclude <paths>          Comma-separated paths to skip while scanning (repeatable)
  --verbose                  Print detailed scan activity to stderr
  --only <keys>              Only these categories: temp, downloads, media, devArt,
                             devArtActive, caches, catchAll
  -y, --yes                  Unattended: clean without the TUI (needs --only or --profile)
  --export [format]          Output results as json or csv, skip TUI (default: json)
  --export-output <path>     Write export to file instead of stdout
  --no-update-check          Skip checking npm for a newer version on startup
  -h, --help                 Show help

Commands:
  profile                    Manage cleanup profiles
  profile list               List all profiles (built-in + user)
  profile create <name>      Create a new profile interactively
  profile export <name>      Print a profile as JSON (pipe to share)
  profile import <file>      Import a profile from a JSON file (use - for stdin)
  profile delete <name>      Delete a user-defined profile
  history                    List recent cleanup runs
  undo [id]                  Move files from the last run (or run <id>) back
```

### TUI keyboard controls

| Key | Action |
|---|---|
| `↑` / `↓` | Navigate categories |
| `Space` | Toggle category on/off |
| `→` / `Tab` | Open the category and pick individual items (`Space` toggles, `A` all/none, `←` back) |
| `D` | Set action to Delete |
| `M` | Set action to Move (requires `--target`) |
| `S` | Cycle sort mode (size → name → count) |
| `Enter` | Confirm and proceed |
| `Q` | Quit without changes |

---

## What It Scans

| Category | What | Default Action |
|---|---|---|
| Temp & Cache | OS temp dirs, browser cache, npm cache | Delete |
| Old Downloads | Files in Downloads not accessed in N days | Move to drive |
| Large Media | mp4, mkv, iso, avi, mov… above size threshold | Move to drive |
| Dev Artifacts — idle | node_modules, target, build, .venv, bin/obj… in projects idle 30d+ (only when a project marker proves it) | Delete (pre-selected) |
| Dev Artifacts — active | the same, in projects touched recently | Delete (not pre-selected) |
| Tool Caches | npm, pnpm, Yarn, pip, Cargo, Gradle, NuGet, Go, Playwright, Xcode DerivedData | Delete (not pre-selected) |
| Other Large Files | Catch-all for large files not caught above | Move to drive |

---

## Profiles (v1.3)

Profiles let you define how you want to clean once, save it, and run it repeatedly.

### Built-in profiles

```bash
vazr --profile minimal      # temp + node_modules only - safe for everyday use
vazr --profile aggressive   # everything, lower thresholds
vazr --profile media        # large media files only
vazr --profile dry-run      # full scan, zero side effects
vazr --profile downloads    # old downloads only
```

### Create your own

```bash
vazr profile create myprofile \
  --description "Weekly dev cleanup" \
  --categories temp,devArt \
  --old-days 30
```

Profiles are stored in `~/.vazr/profiles/<name>.json`. You can edit them directly.

### Share profiles across machines

```bash
# Export
vazr profile export myprofile > myprofile.json

# Import on another machine
vazr profile import myprofile.json

# Or pipe directly
vazr profile export myprofile | ssh otherbox "vazr profile import -"
```

### Project-local config

Drop a `.vazr.json` in any project directory (or any parent up to 8 levels):

```json
{
  "scanCategories": ["temp", "devArt"],
  "oldDays": 30,
  "dryRun": false
}
```

vazr auto-detects it and applies it. Commit it to the repo so every developer on the team gets consistent cleanup behavior.

---

## Export (v1.2)

Skip the TUI entirely and dump raw scan results:

```bash
# JSON to stdout
vazr --export json > bloat-report.json

# CSV to file
vazr --export csv --export-output report.csv

# Pipe into jq
vazr --export | jq '.categories[] | {label, totalSizeBytes}'

# Combine with a profile
vazr --profile aggressive --export json > aggressive-scan.json
```

JSON output shape:
```json
{
  "generated": "2026-05-30T...",
  "meta": { "version": "1.3.0", "scanDurationMs": 4200, ... },
  "categories": [
    {
      "key": "devArt",
      "label": "Dev Artifacts — idle 30d+",
      "count": 12,
      "totalSizeBytes": 4294967296,
      "items": [{
        "path": "/home/user/projects/old/node_modules",
        "sizeBytes": 512000000,
        "ecosystem": "Node",
        "project": "/home/user/projects/old",
        "lastActivity": "2026-03-02T10:15:00.000Z"
      }]
    }
  ]
}
```

---

## Config File

Set persistent defaults in JSON. Config is applied at lower priority than CLI flags.

```json
{
  "target": "H:\\Archive",
  "minMediaMB": 100,
  "minLargeMB": 500,
  "oldDays": 60,
  "staleDays": 30,
  "logFile": "C:\\Users\\you\\.vazr\\logs\\cleanup.log",
  "forceDelete": false,
  "excludePaths": ["H:\\Archive", "D:\\Backups"]
}
```

Config search order (highest priority first):
1. `--config <path>` CLI flag
2. `VAZR_CONFIG` environment variable
3. `.vazr.json` in current directory (or any parent, up to 8 levels)
4. `~/.vazr/config.json`
5. `~/.vazr.json`

---

## Safety Model

- **Default deletes go to Trash/Recycle Bin** - you can recover mistakes
- **`vazr undo`** - moves files from the last run back to where they were; never overwrites anything new at the original path
- **`--force-delete`** bypasses the Trash and requires typing `DELETE` at a confirmation prompt
- **Protected paths** - system directories are never touched regardless of what's in them
- **`--dry-run`** - zero side effects; scans and shows results, does nothing

---

## Audit Log

Every operation is logged to `~/.vazr/logs/cleanup.log` with timestamps. Override with `--log-file`.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Nothing found | Lower `--min-media`, `--min-large`, or `--old-days` |
| Target drive unavailable | Choose another drive at the prompt or run in delete-only mode |
| Permission errors | Run from a shell that has access to the target files |
| Windows path issues | Wrap paths in quotes: `--target "D:\Archive"` |
| Old downloads not found | Ensure the downloads folder exists and the days threshold isn't too high |

---

## Contributing

vazr is open source and welcomes contributions.

1. **Report bugs** → [Open an issue](https://github.com/lechakrawarthy/vazr/issues)
2. **Suggest features** → [Start a discussion](https://github.com/lechakrawarthy/vazr/discussions)
3. **Write code** → Read [CONTRIBUTING.md](CONTRIBUTING.md) then [DEVELOPMENT.md](DEVELOPMENT.md)
4. **First contribution?** → Look for [good first issue](https://github.com/lechakrawarthy/vazr/issues?q=label%3A%22good+first+issue%22) labels

**Security issues** - please report via [SECURITY.md](SECURITY.md), not public issues.

---

## License

MIT
