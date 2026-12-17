# @lechakrawarthy/vazr

[![npm version](https://img.shields.io/npm/v/@lechakrawarthy/vazr.svg)](https://www.npmjs.com/package/@lechakrawarthy/vazr)
[![npm downloads](https://img.shields.io/npm/dm/@lechakrawarthy/vazr.svg)](https://www.npmjs.com/package/@lechakrawarthy/vazr)
[![CI](https://github.com/lechakrawarthy/vazr/actions/workflows/ci.yml/badge.svg)](https://github.com/lechakrawarthy/vazr/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js >=18](https://img.shields.io/badge/node-%3E%3D18-brightgreen)]()

Find and review files that take up disk space from your terminal.

**Quick Links:** [Features](#features) · [Quick Start](#quick-start) · [CLI Reference](#cli-reference) · [Profiles](#profiles-v13) · [Export](#export-v12) · [Config](#config-file) · [Contributing](CONTRIBUTING.md) · [First-run feedback](https://github.com/lechakrawarthy/vazr/discussions/45)

🌍 **Languages:** English · [Español](README.es.md). To contribute a translation, look for an issue labeled [`translation`](https://github.com/lechakrawarthy/vazr/issues?q=is%3Aissue+is%3Aopen+label%3Atranslation), or open one for a language that isn't listed.

---

## TUI Preview

![Vazr dry-run demo showing the scan results and confirming that no files were deleted](https://raw.githubusercontent.com/lechakrawarthy/vazr/main/docs/vazr-demo.gif)

Preview what you could reclaim without deleting or moving files:

```bash
npx @lechakrawarthy/vazr@latest --dry-run
```

[View the static terminal screenshot](https://raw.githubusercontent.com/lechakrawarthy/vazr/main/vazr_preview.png).

---

## Quick Start

Open the interactive review without a global install.

```bash
npx @lechakrawarthy/vazr@latest
```

To install globally, run the following commands.

```bash
npm install -g @lechakrawarthy/vazr
vazr
```

---

## Features

### Core
- **Interactive TUI**. Review files and sizes before confirming a cleanup.
- **Scan categories**. Temp files and caches, old downloads, large media, developer artifacts, and other large files.
- **Trash**. Deleted files go to Trash or Recycle Bin by default. Permanent deletion requires `--force-delete` and typing `DELETE`.
- **Move to external drive**. Preserves original folder structure on the destination
- **`--dry-run`**. Scan and review files without moving or deleting them.
- **Audit log**. Timestamped record of every operation at `~/.vazr/logs/cleanup.log`
- **Cross-platform**. Windows, macOS, Linux

### Scan results and exports (v1.2)
- **Category summary before TUI**. See the total size and percentage for each category before opening the review.
- **Sorting**. Press `S` to switch between size, name, and count. Set the initial sort with `--sort`.
- **`--export`**. Write scan results as JSON or CSV without opening the TUI.
- **Download age**. Vazr uses the later of the modification and access times to identify old downloads.
- **`--version`**. Shows the Vazr version, Node.js version, and platform.

### Profiles (v1.3)
- **Named profiles**. Save and reuse cleanup configurations in `~/.vazr/profiles/`
- **5 built-in profiles**. `minimal`, `aggressive`, `media`, `dry-run`, and `downloads`.
- **Profile CLI**. `vazr profile list / create / export / import / delete`
- **Project-local config**. Drop a `.vazr.json` in any directory and vazr auto-applies it; commit it to a repo so the whole team gets the same behavior
- **`--profile`** flag. `vazr --profile minimal` to apply any named profile; explicit CLI flags always win

### Scan performance (v1.4)
- **Single scan pass**. Developer artifacts, media, large files, and old downloads share one pass. On the test machine, the scan ran about 1.5 times as fast.
- **Live space estimate**. The scan screen now shows a running "~X reclaimable" total as it finds things, instead of only revealing it once scanning finishes
- **`--exclude <paths>`**. Skip directory trees with a comma-separated list, repeated flags, or `excludePaths` in the config file.
- **`--verbose`**. See exactly which roots are being scanned, which folders get flagged as dev artifacts, and which paths get skipped
- **Update notices**. An optional notice at the end of a run tells you when npm has a newer version.

### Developer artifact detection (v1.5)
- **Project-aware detection**. A `node_modules`, `build/`, `target/`, `bin/`… folder is only flagged when its project proves what it is (`package.json`, `Cargo.toml`, `*.csproj`, `pyvenv.cfg`…). A folder such as `Documents/build` needs a matching project marker to qualify.
- **Idle vs. active projects**. Vazr reads each project's last activity (files + git index) and only pre-selects artifacts from projects idle for 30+ days. Artifacts from active projects start unselected. Set the idle threshold with `--stale-days`.
- **More ecosystems**. .NET, Python virtualenvs and tool caches, Angular, Dart/Flutter, Swift, Elixir, Haskell, Zig; each artifact is tagged with its ecosystem in exports
- **Protected paths**. Vazr refuses to move or delete filesystem roots, your home folder, scan roots, and system directories.
- **Export for scripts**. `vazr --export json > report.json` writes only the report to stdout.

### Item selection and cleanup history (v1.6)
- **Item selection**. Press `→` on a category to see its files by size. Use Space to change the selection.
- **Cleanup history**. `vazr history` lists recent runs. `vazr undo` restores moves and tells you where deleted files went.
- **Tool caches**. Caches for npm, pnpm, Yarn, pip, Cargo, Gradle, NuGet, Go, Playwright, Puppeteer, and Xcode appear in a category you can select.
- **Unattended runs**. `vazr --only temp,devArt --yes` cleans without the TUI for cron/Task Scheduler; it needs `--only` or `--profile`, refuses `--force-delete`, and exits 2 if anything failed
- **Focused scans**. `--only` and profiles scan only the requested categories.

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
| Dev Artifacts (idle) | node_modules, target, build, .venv, bin/obj… in projects idle 30d+ (only when a project marker proves it) | Delete (pre-selected) |
| Dev Artifacts (active) | the same, in projects touched recently | Delete (not pre-selected) |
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
      "label": "Dev Artifacts \u2014 idle 30d+",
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

- **Default deletes go to Trash/Recycle Bin**. You can recover mistakes
- **`vazr undo`**. Moves files from the last run back to where they were; never overwrites anything new at the original path
- **`--force-delete`** bypasses the Trash and requires typing `DELETE` at a confirmation prompt
- **Protected paths**. System directories are never touched regardless of what's in them
- **`--dry-run`**. Shows the results without moving or deleting files.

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

Report security issues using [SECURITY.md](SECURITY.md).

---

## License

MIT
