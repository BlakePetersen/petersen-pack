---
phase: 34-apps-luna-containment-reintegration
plan: 04
subsystem: documentation / phase-closure
tags: [deferrals, checkpoint, luna, migration-defect]
requires:
  - phase: 34 plans 01-03
    provides: "the shipped containment work this log bounds"
provides:
  - "34-DEFERRALS.md — 7 documented deferrals with rationale + follow-up destinations"
  - "STATE.md containment-boundary decision entries"
  - "Root-caused defect blocking luna-tests, filed for follow-up"
affects: [.planning/STATE.md, .planning/ROADMAP.md]
key-files:
  created:
    - .planning/phases/34-apps-luna-containment-reintegration/34-DEFERRALS.md
  modified:
    - .planning/STATE.md
    - .planning/ROADMAP.md
key-decisions:
  - "Blake (2026-08-08): merge PR #141 on green `ci` and file the migration-ordering defect as a follow-up, rather than routing around it in CI or renumbering migrations against a live database"
metrics:
  duration: ~25 min
  completed: 2026-08-08
  tasks: 2
  files: 3
requirements: [LUNA-CI-01]
---

# Phase 34 Plan 04: Deferral Log + CI Verification Checkpoint Summary

**Phase 34 closed as containment: PR [#141](https://github.com/BlakePetersen/petersen-pack/pull/141) merged at `291b661` with `ci` green, seven deferrals documented, and the defect blocking `luna-tests` root-caused and filed.**

## Task 1 — Deferral log + STATE

`34-DEFERRALS.md` created with seven entries, each carrying a rationale and a named follow-up destination: Tailwind 3→4, Stripe 19→22 (including the unverified call-site risk from Assumption A1), the deprecated `@react-email/components`, TypeScript 5.5→6 (sequenced *after* gating luna's type-check), the reverted lucide-react 1.x bump, the advisory→required promotion path for `luna-tests`, and the migration defect below.

`STATE.md` updated: Current Position set to Phase 34, plus three decision entries recording the containment-not-reintegration boundary, the advisory-gate rationale, and why Track B landed under this phase.

## Task 2 — Human-verify checkpoint (BLOCKING) → resolved

**`ci`: PASS** (1m10s), including the new `pnpm format:check` step.
**`luna-tests`: FAIL** (53s) — escalated to Blake per the checkpoint's step 4 rather than approving on red.

Every piece of net-new CI machinery worked. Per-step conclusions: Postgres service healthy → checkout → pnpm setup → `install --frozen-lockfile` → `.env.test` written → `prisma generate` — **all success**. Failure is isolated to step 9, the suite run itself.

### Root cause: luna's migration chain cannot apply to a fresh database

```
Applying migration `20250101000000_enable_rls_all_tables`
Error: P3018 · Database error code: 42P01
ERROR: relation "Inquiry" does not exist
```

The two RLS migrations are timestamped `20250101000000` / `20250101000001`, so Prisma's lexical ordering runs them **before** `20251113051824_baseline_with_contracts`, which is the migration that creates the tables (`CREATE TABLE "Inquiry"` verified there). They `ALTER TABLE` objects that do not exist yet. Migration 1 of 18 fails; **zero tests execute**.

Production is likely unaffected (backdated files applied to an existing DB). Broken: disaster recovery, new environment provisioning, developer local setup, and every `luna-tests` run. Invisible until now because luna has been `--filter=!Luna` since f5fcb07 — no CI had ever provisioned it from scratch.

### Blake's decision (2026-08-08): **merge and file**

Chosen over routing around it in CI (`db push`) or renumbering migrations against a live database. Rationale carried into `34-DEFERRALS.md` §7 with a fix sketch and the `_prisma_migrations` desync hazard spelled out.

**Consequence to hold onto:** `luna-tests` stays red and yields no signal until §7 is fixed. The 20-file auth / CSRF / rate-limit / audit-wrapper suite remains **unmeasured** — the red is this defect, not suite failure. §7 therefore gates §6's advisory→required promotion and should be pulled off the log first.

## Validation of the advisory decision
Plan 02 shipped `luna-tests` advisory because no local baseline was possible. That call is now vindicated: a required check would have blocked the vuln drain, the turbo CVE fix, and the repo-wide format gate on an unrelated pre-existing luna defect.

## Verification Evidence
- Deferral-log grep gate (`Tailwind`, `Stripe`, `react-email`, `TypeScript`, `required`, `branch protection`) → **deferrals log OK**
- `gh pr checks 141` → `ci pass`; `gh pr view 141 --json state` → **MERGED**, `291b661`
- Migration ordering confirmed in-repo: `ls prisma/migrations` shows the 2025-01-01 pair sorting first; `grep -l 'CREATE TABLE "Inquiry"'` resolves to `20251113051824_baseline_with_contracts`
- ROADMAP Phase 34 → `[x]`, progress row `4/4 | Complete | 2026-08-08`

## Deviations from Plan
1. **Checkpoint resolved as "merge on documented red"** rather than the plan's assumed green. The plan's own step 4 anticipated this path and required reporting before approving — followed.
2. **Deferral log carries 7 entries, not 4.** The lucide-react revert, the promotion path, and the newly-discovered migration defect were added to the plan's four breaking migrations.
3. **Plan 03's executor was mis-judged as stalled** by the orchestrator during long silent lint runs; its staged `eslint.config.mjs` was committed early as `8919ac6`. Same content, nothing lost. The agent later completed, landed `0d2222d` (`.prettierignore` for generated output), and corrected its own summary.

## Self-Check: PASSED
- `34-DEFERRALS.md` — created, 7 entries
- `STATE.md`, `ROADMAP.md` — updated
- PR #141 — MERGED at `291b661`; worktree and branch cleaned up
