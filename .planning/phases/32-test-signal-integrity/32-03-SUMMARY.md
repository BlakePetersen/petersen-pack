---
phase: 32-test-signal-integrity
plan: 03
subsystem: test-config / task-graph / build fixtures
tags: [jest, turbo, velite, cross-references, test-signal]
requires:
  - phase: 32 plan 02
    provides: "runVeliteFixture result carries `signal`, enabling the clean-exit assertion"
provides:
  - "jest.config.ts free of moduleNameMapper entries nothing imports"
  - "Build-level proof that cross-ref validation accumulates every broken ref"
  - "@blink/cli builds its own dist before its test task on a clean checkout"
affects: [apps/blakepetersen.io/jest.config.ts, turbo.json, apps/blakepetersen.io/tests/phase27-dangling-cross-ref.test.ts]
key-files:
  modified:
    - apps/blakepetersen.io/jest.config.ts
    - apps/blakepetersen.io/test-fixtures/phase27/dangling-cross-ref/content/guides/orphan.mdx
    - apps/blakepetersen.io/tests/phase27-dangling-cross-ref.test.ts
    - turbo.json
key-decisions:
  - "Left scaffold-roundtrip.test.ts's relative deep import as-is rather than replacing the deleted aliases with a new one (YAGNI — the import never matched them)"
metrics:
  completed: 2026-08-21
  tasks: 3
  files: 4
requirements: [TEST-06, TEST-07, TEST-09]
---

# Phase 32 Plan 03: Test-Config & Task-Graph Hygiene Summary

**Three pieces of latent/dishonest signal removed: config that lied about what was wired, a fixture that under-proved its own invariant, and a task-graph gap that only CI's build-everything ordering was hiding.**

## Task 1 — Dead jest moduleNameMapper entries (TEST-06) — `84f9c893`

`^@/scaffold/(.*)$` and `^@/writer$` pointed into `packages/blink-cli/src/`, and a re-confirming grep over `src/` and `tests/` found **zero importers**. Both deleted; `^@/(.*)$` and `^#content$` kept.

`scaffold-roundtrip.test.ts` reaches blink-cli through a *relative* deep import (`../../../packages/blink-cli/src/scaffold/generator`), which never matched the deleted aliases — left untouched deliberately rather than swapped for a fresh alias nobody else would use.

## Task 2 — Multi-error cross-ref accumulation at build level (TEST-07) — `02a4b013`

The `dangling-cross-ref` fixture carried a single broken ref, so accumulate-then-throw (D-04) was only ever proven at the unit level; a last-write-wins regression would have passed. `orphan.mdx` now carries two broken refs in different collections, and the build-level test asserts both slugs plus `/Broken cross-references in content \(2\)/` — the count is what makes last-write-wins fail.

Consolidated from 32-02's plan-check: the same block now asserts `expect(result.signal).toBeNull()`. A schema rejection is a *clean* non-zero exit; without this, a killed build (OOM/SIGKILL) would satisfy `exitCode !== 0` and masquerade as a schema rejection. This depends on the `signal` field 32-02 added to the runner result.

## Task 3 — `@blink/cli#test` self-build override (TEST-09) — `d13854d2`

The global `test` task depends on `^build` — *dependency* builds only — so `@blink/cli`'s own `dist/cli.mjs` was never a precondition of its own test task, even though `build.test.ts` asserts that exact file. Added a `@blink/cli#test` override mirroring the existing `blakepetersen.io#test` entry. Global `test` left at `["^build"]`.

**RED proven before GREEN.** With the override stashed and `dist/` deleted:

```
@blink/cli:test: FAIL tests/build.test.ts
  ● dist/cli.mjs file exists
  ● first line is a shebang
  ● dist/ contains exactly one .mjs file (no chunk splitting)
  ● running node dist/cli.mjs shows help with subcommands
  ● apply --help shows slug positional arg and flags
    ENOENT: no such file or directory, open '.../packages/blink-cli/dist/cli.mjs'
```

With the override restored, from the same dist-less state: **28 suites / 279 tests passed**, `dist/cli.mjs` present. `turbo.json` re-validated as parseable JSON.

## Verification Evidence
- `grep "@/scaffold\|@/writer" apps/blakepetersen.io/jest.config.ts` → no match; `^@/(.*)$` retained
- `pnpm --filter blakepetersen.io test -- scaffold-roundtrip` → green (deep import still resolves)
- `pnpm --filter blakepetersen.io test -- phase27-dangling-cross-ref` → green, both slugs named
- `rm -rf packages/blink-cli/dist && turbo run test --filter=@blink/cli` → 3/3 tasks successful, 279 tests
- `node -e "JSON.parse(...)"` on `turbo.json` → valid

## Deviations from Plan
1. **Task 3 executed inline by the orchestrator.** The plan's executor was stopped after Tasks 1–2 with `turbo.json` edited but uncommitted. The staged edit matched the plan verbatim; it was verified (RED + GREEN, both from a deleted `dist/`) and committed as-is. No content was rewritten.
2. **Added a RED demonstration not required by the plan.** The plan's verify only asked for the green run. Stashing the override and re-running proved the gap was real rather than assumed — five `build.test.ts` assertions fail without it.

## Self-Check: PASSED
- All three tasks committed: `84f9c893`, `02a4b013`, `d13854d2`
- `must_haves.truths` — dead mappers gone; two broken refs named plus accumulator count; `@blink/cli` self-builds on a clean checkout
