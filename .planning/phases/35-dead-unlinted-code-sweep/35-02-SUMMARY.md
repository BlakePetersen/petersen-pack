---
phase: 35-dead-unlinted-code-sweep
plan: 02
subsystem: blink-cli / test typing
tags: [eslint, typescript, test-doubles, sweep]
provides:
  - "@blink/cli lints with zero errors"
  - "pnpm lint exits 0 repo-wide"
affects: [packages/blink-cli]
key-decisions:
  - "Blake (2026-08-21): type all 36 `any` sites rather than relax no-explicit-any for test directories"
metrics:
  completed: 2026-08-21
  tasks: 2
requirements: [SWEEP-02, SWEEP-03]
---

# Phase 35 Plan 02: Clear the @blink/cli Lint Wave Summary

**The plan's inventory listed 2 errors. Turning the lint script on surfaced 40 — the inventory had been taken over `src/` only, and `eslint .` also covers `tests/`.**

## Task 1 — E2/E3 (`838c4c5f`)

`isDir`/`isFile` were initialized to `false` then unconditionally reassigned from `statSync`; the `catch` bails via `continue` before either is read, so the initializers were provably dead. Declared without initializers, exactly the restructure the plan specified. statSync semantics (decision 28-02) unchanged.

## Task 2 — dead bindings (`cbbe6653`)

`stat` and `infos` in `doctor.ts`, `extname` in `staging.ts`, `KNOWN_KEYS` in `transforms.ts` — the last confirmed fully dead by grep before removal, per the plan's gate. `list.ts` and `status.ts` untouched: their two `no-console` warnings are intentional CLI output.

## Unplanned: 38 test-file errors, and Blake's call

`eslint .` surfaced 36 × `@typescript-eslint/no-explicit-any` across 8 command tests plus 2 × `no-require-imports`, all pre-existing and all in mock plumbing. SWEEP-02 requires `pnpm lint` to exit 0, so this had to be resolved rather than noted.

Presented as a decision: relax the rule for `**/tests/**` (there is precedent — that block already turns off `component-hook-factories`), type every site, or narrow the lint script to `src`. **Blake chose: type all 36 sites** (`84fece71`).

What that meant concretely:
- the citty `defineCommand` mock became a generic identity, `<T>(config: T): T => config` — which is what the mock actually *is*
- command-run contexts cast through citty's exported `CommandContext` instead of `any`
- fixtures typed with `RegistryIndex` / `RegistryArtifact` from blink-registry, and manifest builders with `ReturnType<typeof makeEntry>`
- CLI arg bags as `Record<string, string | boolean | undefined>`
- `process.exit` spies as `typeof process.exit`
- `execSync` failures read through a local `ExecFailure` shape rather than `catch (e: any)`
- `writer.test.ts` imports `readdirSync` instead of `require`-ing it mid-test

The typing pass exposed six more dead bindings (including `origResolveManifest`/`origResolveDest` in `apply.test.ts`, superseded by `mockRestore()`), which were removed.

## Deviations from Plan
1. **Scope was 19× the plan's estimate** (2 errors → 40), for the reason above.
2. **The `no-console` deferral to Phase 34 is now moot.** Phase 34 shipped its node-side `no-console: off` block scoped to bp.io build tooling only, so blink-cli's two CLI-output warnings stand as warnings. They do not fail the gate (`eslint .` runs without `--max-warnings`).

## Verification Evidence
- `pnpm --filter @blink/cli exec eslint .` → 0 errors, 2 warnings (both the intentional CLI `no-console` sites)
- `pnpm --filter @blink/cli typecheck` → clean
- `pnpm --filter @blink/cli test` → 28 suites / 279 tests pass
- `pnpm lint` → **5/5 tasks successful**
