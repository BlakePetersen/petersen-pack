---
phase: 35-dead-unlinted-code-sweep
plan: 03
subsystem: dependencies / build residue
tags: [playwright, storybook, sweep]
provides:
  - "bp.io manifest without the redundant bare playwright devDep"
  - "storybook-static residue gone, with a test keeping it gone"
affects: [apps/blakepetersen.io, packages/artax-ui]
metrics:
  completed: 2026-08-21
  tasks: 2
requirements: [SWEEP-05, SWEEP-06]
---

# Phase 35 Plan 03: Point Cleanups Summary

## Task 1 — bare `playwright` devDep (`abd21e2f`)

`@playwright/test` declares `bin: { playwright }` and pulls `playwright` transitively, so the direct devDep was dead weight. Removed; lockfile reconciled in the same commit per the plan. `pnpm --filter blakepetersen.io exec playwright --version` still resolves (1.60.0), and `pnpm install --frozen-lockfile` passes against the reconciled lockfile.

## Task 2 — storybook-static (`7b49c8c8`)

`storybook-removal.test.ts` guarded the stories directory, the config directory, the devDependencies, and the scripts — but not the build output. 7.8 MB of `storybook-static/` was still sitting in the working tree, gitignored (`.gitignore:44`) and untracked (`git ls-files` → 0 entries), so removing it deleted nothing under version control. New assertion mirrors the existing block shape.

## Verification Evidence
- `node -e` gate: `devDependencies.playwright === undefined && devDependencies['@playwright/test']` → exit 0
- `pnpm install --frozen-lockfile` → clean
- `test ! -d packages/artax-ui/storybook-static` → passes
- `pnpm --filter artax-ui test -t "storybook removal"` → 5 tests pass (was 4)
