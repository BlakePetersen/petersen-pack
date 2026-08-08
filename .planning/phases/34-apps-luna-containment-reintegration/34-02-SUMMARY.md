---
phase: 34-apps-luna-containment-reintegration
plan: 02
subsystem: ci
tags: [github-actions, luna, vitest, postgres, service-container]
requires:
  - phase: 34 plan 01
    provides: "luna manifest aligned (prisma generate + type-check known-good); audit clean"
provides:
  - "Advisory luna-tests CI job: postgres:16-alpine service, in-job .env.test, prisma generate, test:unit"
affects:
  - .github/workflows/ci.yml
  - 34-04 (deferral log: advisory→required promotion)
key-files:
  created: []
  modified:
    - .github/workflows/ci.yml
key-decisions:
  - "Job ships ADVISORY (not a required merge check) per the planner-stated decision — ci remains the sole merge gate; promotion is Plan 04's documented follow-up"
  - "Task 1's local docker-compose baseline SKIPPED (Rule 3 deviation): no Docker daemon/colima/local Postgres exists on this machine (established in 34-01's verification note). The live-DB proof is the luna-tests run on the phase PR — 34-VALIDATION's contract treats CI-wired items as verified on the PR."
metrics:
  duration: ~10 min (inline by orchestrator after 4 background-agent infra stalls)
  completed: 2026-07-14
  tasks: 2
  files: 1
requirements: [LUNA-CI-01]
---

# Phase 34 Plan 02: Advisory luna-tests CI Job Summary

Added a `luna-tests` job to `ci.yml` as a sibling of the untouched `ci` merge gate: `postgres:16-alpine` service container (health-gated via `pg_isready`), in-job generation of the gitignored `.env.test` with dummy-but-schema-valid values, explicit `prisma generate` (no postinstall), then `pnpm --filter Luna test:unit` (migrate deploy + vitest run). Playwright E2E (`test`) deliberately NOT wired.

## Task 1 — Baseline + assumption validation (partial, deviated)
- **A2 (RLS) confirmed:** `grep -ri "force row level" apps/luna/prisma/migrations` → no matches. Superuser connection correctly bypasses the deny-all RLS migrations.
- **Test-file inventory confirmed:** 19 `*.test.ts` + `tests/api/admin-wrappers.spec.ts` = 20 files, matching the plan.
- **Local green baseline SKIPPED (Rule 3 deviation):** Task 1 steps 2–6 require `docker compose up` — no Docker daemon, colima, or local Postgres exists on this machine (same environmental wall documented in 34-01-SUMMARY's verification note). A3 (suite green today) is therefore validated on the phase PR's live CI run instead of locally. If the advisory job is red on the PR, that surfaces pre-existing breakage without blocking the merge — exactly the advisory design's purpose.

## Task 2 — luna-tests job (commit `d148f2c`)
- Job block added verbatim from the plan; existing `ci` job byte-for-byte unchanged (diff is a pure 44-line addition).
- All acceptance greps pass: `luna-tests:`, `postgres:16-alpine`, `prisma generate`, `test:unit` present; no bare `pnpm --filter Luna test` (E2E) wired.
- YAML validated: `yaml.safe_load` OK; `jobs['luna-tests'].services.postgres.image == 'postgres:16-alpine'` asserted.
- No untrusted event-context interpolation in the job (all values static) — no injection surface.
- Note: the plan's own E2E acceptance grep (`filter Luna test\b`) is self-contradictory — `\b` sits between `t` and `:` so it matches `test:unit`, including in the plan's verbatim block. Verified intent with `grep -E "filter Luna test($| )"` → no matches.

## Verification Evidence
- `grep -ri "force row level" apps/luna/prisma/migrations` → exit 1 (A2 OK)
- `find apps/luna -name "*.test.ts" -not -path "*/node_modules/*" | wc -l` → 19; `admin-wrappers.spec.ts` present → 20 total
- `python3 -c "import yaml; ..."` → `luna-tests job OK`
- `git diff --stat` pre-commit → `.github/workflows/ci.yml | 44 ++++` (addition only)

## Deviations from Plan
1. **[Rule 3 — environmental] Local docker-compose baseline skipped** (see Task 1 above). Live-DB verification deferred to the phase PR's advisory CI run.
2. **Executed inline by the orchestrator** after four consecutive background-agent infrastructure stalls (stream watchdog timeouts + API connection drops) — not a plan deviation per se, but noted for forensics.

## Follow-ups carried to Plan 04's deferral log
- Promote `luna-tests` from advisory to required check after it proves green across a few real PRs.
- If the PR run surfaces pre-existing test breakage (A3 false), log the failing files for reintegration work.

## Self-Check: PASSED
- Commit `d148f2c` — FOUND on fix/luna-containment
- `.github/workflows/ci.yml` — luna-tests job present, ci job unchanged
- 34-02-SUMMARY.md — this file
