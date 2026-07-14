---
phase: 33-code-comment-citation-rot
plan: 02
subsystem: testing
tags: [velite, comments, documentation, bp-io-content-pipeline, phase27-tests]

# Dependency graph
requires:
  - phase: 33-code-comment-citation-rot
    provides: "33-01's citation-free rewrite pattern (encode the constraint, drop the planning pointer)"
  - phase: 27-schema-foundations
    provides: "The D-0x/SCHEMA-0x decisions whose rationale the test comments now inline"
provides:
  - "bp.io scripts (perf-baseline, migrate-content, 000-noop) with no numbered-step restatements, clean ABOUTMEs, ESM shim WHYs"
  - "phase27 test suite with self-contained comments/labels — no Phase 27 temporal prefixes, no D-0x/27-VALIDATION.md prose"
  - "SCHEMA-xx describe()/it() requirement tags preserved (requirement→test traceability intact)"
affects: [code-comment-citation-rot]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Citation-free WHY comments: encode the constraint, not the planning-artifact pointer (carried from 33-01)"

key-files:
  created: []
  modified:
    - apps/blakepetersen.io/scripts/perf-baseline.ts
    - apps/blakepetersen.io/scripts/migrate-content.ts
    - apps/blakepetersen.io/scripts/migrations/000-noop.ts
    - apps/blakepetersen.io/tests/phase27-perf-baseline.test.ts
    - apps/blakepetersen.io/tests/phase27-manifest-shape.test.ts
    - apps/blakepetersen.io/tests/phase27-dangling-cross-ref.test.ts
    - apps/blakepetersen.io/tests/velite-prepare-cross-refs.test.ts
    - apps/blakepetersen.io/tests/velite-prepare-versioning.test.ts
    - apps/blakepetersen.io/tests/phase27-voice-field.test.ts
    - apps/blakepetersen.io/tests/phase27-calver-hash-gate.test.ts
    - apps/blakepetersen.io/tests/phase27-registry-import.test.ts
    - apps/blakepetersen.io/tests/phase27-migrate-harness.test.ts
    - apps/blakepetersen.io/tests/phase27-duplicate-slug.test.ts
    - apps/blakepetersen.io/tests/lib/phase27-velite-runner.ts
    - apps/blakepetersen.io/tests/scaffold-roundtrip.test.ts
    - apps/blakepetersen.io/tests/schema-parity.test.ts
    - apps/blakepetersen.io/test-fixtures/phase27/calver-hash-gate/content/configs/sample-config.artifact.md

key-decisions:
  - "Stripped phase27-duplicate-slug.test.ts ABOUTME (not in plan inventory) — the zero-'Phase 27' grep gate covers all of tests/, and the file carried the same temporal prefix class (Rule 3)"
  - "Rewrote the 'Phase 27' fixture-description data string in phase27-calver-hash-gate.test.ts (ARTIFACT_BASELINE) and its on-disk fixture mirror — behavior-neutral (test regex-matches ^description: and compares hashes relative within a run; manifest deleted on reset), required to pass the grep gate (Rule 3)"
  - "Skipped the whole-file pnpm format pass (plan step) per 33-01's recorded Pitfall-5 decision — kept diffs to the targeted comment blocks"

patterns-established:
  - "Requirement-ID tags inside describe()/it() strings are structured traceability, not citation rot — keep them; only explanatory (D-0x) parentheticals and temporal ABOUTME prefixes are rewritten"

requirements-completed: [COMMENT-04, COMMENT-05, COMMENT-06, COMMENT-07]

# Metrics
duration: 15min
completed: 2026-07-14
---

# Phase 33 Plan 02: Comment Citation Rot (Scripts + Phase27 Tests) Summary

**The bp.io build scripts and phase27 test suite now carry self-contained comments — 4 numbered-step restatements deleted (regex + strategy WHYs kept), every `Phase 27 SCHEMA-0x`/`SCAFFOLD-05` ABOUTME prefix stripped, all explanatory `(D-0x)`/`27-VALIDATION.md` prose rewritten into the constraint it encoded, ESM shim WHYs added — with zero behavior change (300 bp.io tests + repo-wide suite green).**

## Performance

- **Duration:** ~15 min
- **Tasks:** 2
- **Files modified:** 17

## Accomplishments
- **Task 1 (scripts):** Deleted the 4 provably-restating `// N.` numbered steps in `perf-baseline.ts` (D4/D5/D7/D8) and de-numbered the cold-build WHY (D3); kept the regex explanation ("Compiled successfully in 5.2s") and the strategy WHYs (`// Warm next dev — spawn...`, `// Content count:`, `// Positional: execute`) verbatim. Stripped `Phase 27 SCHEMA-0x` from all three ABOUTMEs; added the one-line `tsx runs this as native ESM, where __dirname is undefined — derive it.` WHY above both `fileURLToPath` shims.
- **Task 2 (tests):** Applied all 9 §C rewrites (C1–C9): perf-baseline manual-verification ABOUTME now explains WHY (machine-specific wall-times) instead of citing 27-VALIDATION.md; accumulator-then-throw comment self-contained; `(D-02)`/`(D-04)`/`(D-05)`/`(D-06)` parentheticals dropped from labels; versioning ABOUTME states the payload-hash-gates-CalVer constraint. Stripped temporal `Phase 27` prefixes from 7 more ABOUTMEs/prose lines plus `SCAFFOLD-05` from scaffold-roundtrip's ABOUTME.
- **Traceability preserved:** `describe('SCHEMA-04: ...')`, `describe('SCHEMA-08: ...')`, `describe('SCHEMA-01 / SCHEMA-02 ...')` requirement tags untouched — the requirement→test trail in v1.4-INTEGRATION-CHECK.md still resolves.
- **Regression net green:** bp.io 43 suites / 300 tests; repo-wide `pnpm typecheck` (6/6 tasks) and `pnpm test` (8/8 tasks, 1173 tests across workspaces) all pass — proving label-only changes, zero assertion drift.

## Task Commits

Each task was committed atomically (worktree `refactor/comment-citations`):

1. **Task 1: Clean scripts — numbered steps, ABOUTMEs, ESM shim WHYs** - `eab9891` (refactor)
2. **Task 2: Rewrite phase27 test citations, strip temporal ABOUTMEs** - `6ccc1f7` (refactor)

## Files Created/Modified
- `apps/blakepetersen.io/scripts/perf-baseline.ts` — 4 numbered steps deleted, 1 de-numbered, ABOUTME stripped, shim WHY added
- `apps/blakepetersen.io/scripts/migrate-content.ts` — ABOUTME stripped, shim WHY added
- `apps/blakepetersen.io/scripts/migrations/000-noop.ts` — ABOUTME stripped
- 12 test files + `tests/lib/phase27-velite-runner.ts` — ABOUTMEs stripped, labels/comments rewritten self-contained
- `apps/blakepetersen.io/test-fixtures/phase27/calver-hash-gate/content/configs/sample-config.artifact.md` — fixture description mirrors the test's embedded baseline (kept in sync so post-test-run tree stays clean)

## Verification Evidence
- `rg "^\s*// [0-9]\." scripts/perf-baseline.ts` → 0 (exit 1)
- `rg "D-[0-9]|SCHEMA-[0-9]|Phase 27" apps/blakepetersen.io/scripts` → 0 (exit 1)
- `rg "Phase 27" apps/blakepetersen.io/tests` → 0 (exit 1)
- `head -2 tests/scaffold-roundtrip.test.ts | rg "SCAFFOLD-0"` → 0 (exit 1)
- `rg "D-0[0-9]"` across the 5 §C-primary test files → 0 (exit 1)
- SCHEMA-xx describe() tags still present in frontmatter-schema.test.ts, phase27-manifest-shape.test.ts, phase27-calver-hash-gate.test.ts
- Out-of-scope files unchanged: `tests/registry-pipeline.test.ts` (Bug 012), `tests/visual/voice-primitives.spec.ts` (UI-SPEC D-07), `tests/components/artifact-body.test.tsx`, luna/artax/packages
- Phase quick gate: `rg "D-0[1-9]|Risk #|27-VALIDATION"` over in-scope files → only the out-of-scope-and-protected voice-primitives.spec.ts hit remains
- Phase full gate: `pnpm typecheck` → 6/6 green; `pnpm test` → 8/8 tasks, all suites pass (bp.io 43/300)
- `git diff -U0` per task confirmed comment/label/data-string-only lines — no logic, assertion, or import changes

## Decisions Made
- **Kept SCHEMA-xx describe()/it() tags** per the plan's locked Open-Q1 resolution — structured traceability, not citation rot.
- **Skipped the whole-file `pnpm format` pass** (plan step) — 33-01 established that these files predate `.prettierrc.json` and a full reformat buries the comment diff (Pitfall 5). lint-staged's eslint `--fix` ran clean at both commits; its prettier pass on the fixture `.md` produced no churn beyond the one edited line (verified in commit diff).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Stripped `phase27-duplicate-slug.test.ts` ABOUTME (file not in plan inventory)**
- **Found during:** Task 2 verification pre-check
- **Issue:** The automated gate `rg -n "Phase 27" apps/blakepetersen.io/tests` must return zero, but `phase27-duplicate-slug.test.ts:1` carries the same `Phase 27 SCHEMA-03` ABOUTME prefix and was missing from both the plan's file list and the research §C inventory.
- **Fix:** Same STRIP treatment as its siblings — `// ABOUTME: Duplicate bare-slug across same collection fails the build.`
- **Files modified:** `apps/blakepetersen.io/tests/phase27-duplicate-slug.test.ts`
- **Commit:** `6ccc1f7`

**2. [Rule 3 - Blocking] Rewrote the "Phase 27" fixture-description data string (calver-hash-gate)**
- **Found during:** Task 2 verification pre-check
- **Issue:** `phase27-calver-hash-gate.test.ts:18` embeds `description: Phase 27 fixture artifact for hash-gate behavior testing` inside the `ARTIFACT_BASELINE` string constant — a data line, not a comment — and it trips the zero-"Phase 27" gate. The on-disk fixture (`test-fixtures/phase27/calver-hash-gate/.../sample-config.artifact.md`) mirrors it (the test's `resetFixture` rewrites the file from the baseline at start/end of runs).
- **Fix:** Dropped "Phase 27 " from both the embedded baseline and the on-disk fixture (kept in sync so test runs leave a clean tree). Behavior-neutral: the test regex-matches `^description:` without asserting its content, and hash comparisons are relative within a run with the manifest deleted on every reset. Full suite confirms (calver test passes, 120s-budget three-build assertion intact).
- **Files modified:** `apps/blakepetersen.io/tests/phase27-calver-hash-gate.test.ts`, `apps/blakepetersen.io/test-fixtures/phase27/calver-hash-gate/content/configs/sample-config.artifact.md`
- **Commit:** `6ccc1f7`

---

**Total deviations:** 2 (both Rule 3, both required to satisfy the plan's own automated grep gates). 1 planned-step skipped (whole-file prettier — see Decisions, carries 33-01's recorded rationale).
**Impact on plan:** No scope creep beyond the gate's own coverage. The fixture-string edit is the only non-comment line changed in the phase, and it is a test data constant with no assertion coupling.

## Known Stubs
None — no stub patterns introduced; comment-only changes plus one data-string rewrite.

## Issues Encountered
- The pre-existing `fatal: ... multi.json is outside repository` line still prints during the versioning suite (documented in 33-01) — a git-history test exercising a temp dir outside the worktree; suite passes regardless.
- commitlint rejected the first Task-1 commit subject at 104 chars (header-max-length 100); shortened and recommitted — no `--no-verify` used.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 33 is complete: both clusters (33-01 source files, 33-02 scripts + tests) are citation-clean. The bp.io content pipeline's comments decode without the `.planning` archive.
- The broader-repo citation footprint (luna/artax/blink-cli/artax-ui, per 33-RESEARCH "Out-of-Scope Citations") remains deliberately untouched — luna's security-comment subset is flagged for Phase 34.

## Self-Check: PASSED
- Commit `eab9891` (Task 1) — FOUND in worktree log
- Commit `6ccc1f7` (Task 2) — FOUND in worktree log
- All 17 modified files present with expected content (grep gates green)
- `33-02-SUMMARY.md` — created at main-checkout `.planning/phases/33-code-comment-citation-rot/`

---
*Phase: 33-code-comment-citation-rot*
*Completed: 2026-07-14*
