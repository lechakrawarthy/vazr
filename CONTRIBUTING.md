# Contributing to vazr

Check the open issues before starting work.

## Never opened a pull request before? Start here.

You don't need git, Node.js, or a terminal for most issues labeled [`good first issue`](https://github.com/lechakrawarthy/vazr/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). You can make many documentation edits in the GitHub web editor.

1. Open the file GitHub tells you to edit (the issue will link it, e.g. `README.md`).
2. Click the pencil icon (✏️) in the top-right corner of the file to edit it in your browser.
3. Make the change exactly as described in the issue.
4. Scroll down, add a short commit message, and choose **"Create a new branch and start a pull request."**
5. Click **Propose changes**, then **Create pull request**.

If a step is unclear, ask on the issue.

**Before you start:** comment on the issue (e.g. "I'd like to try this") so two people don't work on the same thing at once. If someone is already working on it, pick another open issue.

If your pull request has a merge conflict and you need help, ask in the pull request.

## Getting started

```bash
git clone https://github.com/lechakrawarthy/vazr
cd vazr
npm install
node index.js --dry-run
```

## What we're looking for

- Bug fixes with a clear reproduction case
- New scan categories (with justification for why they belong)
- Cross-platform compatibility improvements (especially macOS/Linux edge cases)
- UX improvements to the interactive checkbox UI
- Documentation fixes

## What we're not looking for right now

- Major architectural rewrites
- Feature requests without an associated issue discussion first

## How to contribute

1. Look for an open issue tagged `good first issue`
2. Open an issue before starting significant work (saves time for both of us)
3. Fork the repo and create a branch: `git checkout -b fix/your-description`
4. Make your changes and test on your platform
5. Open a PR against `main` with a clear description of what and why

## Code style

- Use plain Node.js and CommonJS
- Match the surrounding code style
- Test your change with `--dry-run` before submitting

## Issues

Found a bug? Open an issue with:
- Your OS and Node.js version
- The command you ran
- What you expected vs what happened

## License

By contributing, you agree your changes will be released under the MIT license.
