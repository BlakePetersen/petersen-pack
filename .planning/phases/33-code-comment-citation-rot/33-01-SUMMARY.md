---
phase: 33-code-comment-citation-rot
plan: 01
subsystem: testing
tags: [velite, comments, documentation, bp-io-content-pipeline]

# Dependency graph
requires:
  - phase: 27-schema-foundations
    provides: "D-01..D-07 / SCHEMA-04/08 / Risk #3 decisions whose rationale the comments now inline"
  - phase: 31
    provides: "velite-fields.ts extraction that relocated the config-file citations into their current homes"
provides:
  - "velite-prepare.ts comments decode without the .planning archive (9 citation sites rewritten self-contained)"
  - "velite.config.ts bare-slug JSDoc explains the path-shaped-slug constraint without D-19/SCHEMA-03"
affects: [33-02, code-comment-citation-rot]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Citation-free WHY comments: encode the constraint, not the planning-artifact pointer"

key-files:
  created: []
  modified:
    - apps/blakepetersen.io/src/lib/velite-prepare.ts
    - apps/blakepetersen.io/velite.config.ts

key-decisions:
  - "Did not run repo prettier across velite-prepare.ts — the file predates .prettierrc.json and a full reformat would bury the comment diff in pre-existing formatting drift (Pitfall 5). Comment-only edits introduce no prettier violations; lint-staged runs prettier only on JSON/MD, not TS."

patterns-established:
  - "Comment rewrite preserves every encoded constraint verbatim in prose; only the .planning pointer is removed (CLAUDE.md: never remove a comment unless provably false)"

requirements-completed: [COMMENT-01, COMMENT-02, COMMENT-03]

# Metrics
duration: 15min
completed: 2026-07-14
---

# Phase 33 Plan 01: Comment Citation Rot (Cluster 1) Summary

**The bp.io content-pipeline source files (`velite-prepare.ts`, `velite.config.ts`) now carry self-contained WHY comments — every `.planning`-artifact-ID citation (D-01..D-07, SCHEMA-03/04/08, Risk #3, Bug 012) was rewritten into the constraint it encoded, with zero behavior change.**

## Performance

- **Duration:** ~15 min
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Rewrote all 9 citation sites in `velite-prepare.ts` (COMMENT-01, COMMENT-03): cross-ref integrity header + block, artifact-versioning header + block, two payload-hash comments, the Bug-012 clobber comment, and the sort/serial-write pair. Every encoded constraint (draft-filter order, cross-collection refs, accumulate-then-throw, payload-only hash gate, git-tracked manifest, single-process serial write) survives verbatim in plain prose.
- Rewrote the `velite.config.ts` bare-slug uniqueness JSDoc (COMMENT-02): dropped the "deviates from D-19 / SCHEMA-03" archaeology, kept the real constraint — path-shaped `s.path()` slugs over bare `s.slug()`, why swapping would force `slug:` frontmatter onto every MDX file, and the `meta.config.cache` reuse note.
- Full regression net green: 43 suites / 300 tests pass, typecheck clean — proving comment-only edits, no behavior change.

## Task Commits

Each task was committed atomically:

1. **Task 1: Rewrite velite-prepare.ts citation comments** - `763c177` (refactor)
2. **Task 2: Rewrite velite.config.ts bare-slug JSDoc** - `5d8c2e9` (refactor)

## Files Created/Modified
- `apps/blakepetersen.io/src/lib/velite-prepare.ts` - 9 citation comment sites rewritten self-contained
- `apps/blakepetersen.io/velite.config.ts` - bare-slug uniqueness JSDoc rewritten self-contained

## Verification Evidence
- `rg "D-[0-9]|Risk #|Bug [0-9]|SCHEMA-[0-9]" velite-prepare.ts` → 0 matches (exit 1)
- `rg "D-[0-9]|SCHEMA-[0-9]" velite.config.ts` → 0 matches (exit 1)
- Constraint strings preserved: `distributed-payload`, `accumulate`, `prose-only frontmatter`, `serially in a single build` (velite-prepare.ts); `path-shaped`, `meta.config.cache`, `onto every existing MDX file` (velite.config.ts)
- `git diff` limited to comment blocks — no logic/assertion lines touched
- `velite-fields.ts` untouched (`git status` clean)
- `pnpm --filter blakepetersen.io test` → 43 suites / 300 tests pass
- `pnpm --filter blakepetersen.io typecheck` → clean

## Decisions Made
- **Skipped the whole-file prettier pass the plan suggested.** `velite-prepare.ts` was never conformant to the repo's root `.prettierrc.json` (it retains trailing commas and `(x) =>` arrow parens that the config forbids). Running `pnpm format`/`prettier --write` reformatted the entire file (~100 insertions / 75 deletions), which is exactly the Pitfall-5 churn the plan warns against. Since my edits are comment-only (prettier never rewrites comment text) and lint-staged runs prettier only on `*.{json,md}` — not `.ts` — I reverted the reformat and applied only the 6 targeted comment edits. eslint `--fix` ran clean at commit time with no reformatting.

## Deviations from Plan

### Blocking issues auto-resolved (Rule 3)

**1. [Rule 3 - Blocking] Built `blink-registry` before the velite-prepare test run**
- **Found during:** Task 1 verification
- **Issue:** `pnpm --filter blakepetersen.io test -- velite-prepare` failed with `Cannot find module 'blink-registry'` — the direct jest invocation skips turbo's dependency build.
- **Fix:** `pnpm --filter blink-registry build` (tsup, sub-second).
- **Verification:** Test suite then passed 16/16.
- **Committed in:** N/A — build artifact is gitignored; no source change.

**2. [Rule 3 - Blocking] Generated `.velite/` content before typecheck**
- **Found during:** Task 2 verification
- **Issue:** `typecheck` failed with `Cannot find module '#content'` — the fresh worktree had no generated `.velite/` directory (normally produced by the turbo build chain).
- **Fix:** `pnpm --filter blakepetersen.io velite`.
- **Verification:** Typecheck then passed clean.
- **Committed in:** N/A — generated directory is gitignored; no source change.

---

**Total deviations:** 2 environment-setup (both Rule 3 blocking, both gitignored build artifacts). 1 planned-step skipped (whole-file prettier — see Decisions).
**Impact on plan:** No scope creep. Both blocking fixes were workspace-build prerequisites, not code changes. The prettier skip keeps the diff to the intended comment blocks.

## Issues Encountered
- A `fatal: ... multi.json is outside repository` line prints during the versioning test run. It is a pre-existing git-history test exercising a temp dir outside the worktree — not caused by this plan, and the suite passes regardless.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Cluster 1 (bp.io content-pipeline source files) is citation-clean. 33-02 covers the phase27 test files, `perf-baseline.ts`, and `migrate-content.ts` per the RESEARCH inventory §C–§E.

## Self-Check: PASSED
- Commit `763c177` (Task 1) — FOUND
- Commit `5d8c2e9` (Task 2) — FOUND
- `apps/blakepetersen.io/src/lib/velite-prepare.ts` — modified, comment-only diff
- `apps/blakepetersen.io/velite.config.ts` — modified, comment-only diff
- `33-01-SUMMARY.md` — FOUND

---
*Phase: 33-code-comment-citation-rot*
*Completed: 2026-07-14*
