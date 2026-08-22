# Phase 35 — Deferred Items

Out-of-scope discoveries logged during execution. Not fixed.

## From 35-02 / 35-04

### D1. `.github/scripts/**` has neither a lint gate nor a typecheck gate

**Found during:** 35-04 verification.

**Detail — two independent gaps:**

1. **ESLint cannot parse the directory.** `npx eslint .github/scripts/ai-review.ts` fails with
   `Parsing error: ... was not found by the project service. Consider either including it in the
   tsconfig.json or including it in allowDefaultProject`. The type-aware config's project service
   has no tsconfig covering `.github/scripts`, so every file there is unlintable — including the
   pre-existing `ai-triage.ts`.
2. **Its `tsconfig.test.json` sets `types: ["node"]`,** which excludes the jest globals. Running
   `tsc -p .github/scripts/tsconfig.test.json` on `main` today emits **120 errors**, all
   `Cannot find name 'describe' / 'it' / 'expect'`. The config exists but has never been a usable
   gate.

**Why deferred:** both are pre-existing and neither blocks `pnpm lint`, `pnpm typecheck`, or
`pnpm test:scripts` (jest transpiles without typechecking). Fixing them means adding a real
tsconfig for the directory and wiring it into the eslint project service — a config change with
its own blast radius, not a drive-by.

**Consequence to hold onto:** `ai-review.ts`, `review-engine.ts`, and their tests ship with no
static analysis behind them. `pnpm test:scripts` is their only gate.

**Suggested fix:** give `.github/scripts` a `tsconfig.json` that includes `**/*.ts` with
`types: ["node", "jest"]`, point `tsconfig.test.json` at it, add the directory to the eslint flat
config's `projectService` allow-list, then clear whatever the two gates surface.

### D2. `apps/blakepetersen.io/tsconfig.typecheck.json` excludes `scripts/**`

**Found during:** carried over from 32-02's verification note.

**Detail:** the include list is `next-env.d.ts`, `src/**`, `tests/**`, `.velite/**`. Nothing in
`apps/blakepetersen.io/scripts/` is typechecked by `pnpm typecheck` — `perf-baseline.ts`,
`migrate-content.ts`, and `migration-discovery.ts` get type coverage only incidentally, via
ts-jest during the test run.

**Why deferred:** same class as D1 — a typecheck-scope change that should be made deliberately
and its findings cleared in one pass.

## From 35-04

### D3. AI review runs on every PR push with thinking disabled

**Detail:** `ai-review.yml` triggers on `pull_request: [opened, synchronize]`, so every push to an
open PR spends an Anthropic call. `DEFAULT_REVIEW_MAX_TOKENS` is 4096 with
`thinking: { type: 'disabled' }`, mirroring the triage pipeline.

**Why deferred:** it is the honest first cut, and real cost/quality data needs live runs. Not a
defect — a tunable.

**Levers, in the order worth trying:** enable thinking with a budget under `max_tokens`; narrow
the trigger to `opened` plus `ready_for_review`; or skip pushes whose diff is under some size.
`skip-ai` on a PR already opts out entirely.

### D4. `.github/scripts` is pinned to CJS-era `@actions` packages

**Found during:** 35-04's first live workflow run.

**Detail:** `@actions/core` and `@actions/github` went ESM-only at v3 / v9 respectively. The
scripts run under tsx as CommonJS, so those versions fail at load with
`ERR_PACKAGE_PATH_NOT_EXPORTED`. Both are pinned back to their last CJS releases
(`2.0.3` / `8.0.1`), guarded by `__tests__/actions-runtime.test.ts`.

**Why deferred:** the forward fix is to make `.github/scripts` an ESM package — a
`package.json` with `"type": "module"`, extension-ful relative imports, and its jest config
moved to the ts-jest ESM preset (`NODE_OPTIONS=--experimental-vm-modules`). That is a
self-contained migration with its own verification surface, not a drive-by inside a sweep phase.

**Consequence to hold onto:** the pin holds the packages a major behind, and dependabot will keep
proposing the bump. The guard test will fail that PR — which is the intended behavior, not a
flake. Do the ESM migration first, then take the bump.

### D5. `jest.config.ts` mocks `@actions/*` for every test in the directory

**Detail:** `moduleNameMapper` redirects both packages to `__mocks__` globally, so no test has
ever loaded the real implementations. That is what let D4 sit undetected.

**Why deferred:** the mocks are legitimate for the helper tests. The gap is that nothing exercised
the entry points at all. D4's guard covers the resolution failure specifically; broader smoke
coverage of `ai-triage.ts` / `ai-review.ts` (spawning them against a fixture event payload) is
the fuller fix.
