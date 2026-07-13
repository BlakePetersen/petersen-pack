---
phase: 32
slug: test-signal-integrity
status: planned
nyquist_compliant: true
wave_0_complete: true
created: 2026-07-13
---

# Phase 32 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | jest 30.x (app + packages) + Playwright (visual suite, moving into CI this phase) |
| **Config file** | apps/blakepetersen.io/jest.config.ts, packages/*/jest.config.ts, apps/blakepetersen.io/playwright.config.ts, turbo.json, .github/workflows/ci.yml |
| **Quick run command** | `pnpm --filter blakepetersen.io test` (or the touched package's test filter) |
| **Full suite command** | `pnpm build && pnpm test` |
| **Estimated runtime** | ~60s quick, ~6 min full |

---

## Sampling Rate

- **After every task commit:** Run the touched package's test filter
- **After every plan wave:** Run `pnpm build && pnpm test`
- **Before `/gsd-verify-work`:** Full suite green + the new/changed CI wiring proven on the phase PR
- **Max feedback latency:** 360 seconds (CI-wired items verified on the PR)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 32-01-T1 | 01 | 1 | TEST-01 | T-32-01-01 | Build failure → test RED (no stale-cache passthrough) | integration | `pnpm --filter blakepetersen.io test -- frontmatter-schema` | ✅ | ⬜ pending |
| 32-01-T2 | 01 | 1 | TEST-02 | T-32-01-03 | Manifest byte-identical across insertion orders | unit | `pnpm --filter blakepetersen.io test -- phase27-manifest-shape` | ✅ | ⬜ pending |
| 32-02-T1 | 02 | 1 | TEST-08 | T-32-02-01 | `signal` surfaced; SIGKILL ≠ exit(-1) | unit | `pnpm --filter blakepetersen.io test -- phase27-dangling-cross-ref` | ✅ | ⬜ pending |
| 32-02-T2 | 02 | 1 | TEST-08 | T-32-02-01/03 | Error-safe catch + loadMigrations sort order | unit | `pnpm --filter blakepetersen.io test -- migrate-content` | 🆕 new | ⬜ pending |
| 32-02-T3 | 02 | 1 | TEST-08 | T-32-02-01 | perf-baseline surfaces stderr on failure | static | `grep -q proc.stderr scripts/perf-baseline.ts` + typecheck | ✅ | ⬜ pending |
| 32-03-T1 | 03 | 1 | TEST-06 | T-32-03-03 | Dead jest mappers removed; import resolves | config/unit | `pnpm --filter blakepetersen.io test -- scaffold-roundtrip` | ✅ | ⬜ pending |
| 32-03-T2 | 03 | 1 | TEST-07 | T-32-03-02 | Multi-error cross-ref accumulation (2 slugs) | integration | `pnpm --filter blakepetersen.io test -- phase27-dangling-cross-ref` | ✅ | ⬜ pending |
| 32-03-T3 | 03 | 1 | TEST-09 | T-32-03-01 | `@blink/cli` self-builds before its own test | task-graph | `rm -rf packages/blink-cli/dist && turbo run test --filter=@blink/cli` | ✅ | ⬜ pending |
| 32-04-T1 | 04 | 1 | TEST-05 | T-32-04-01 | Dialog has resolvable description; no warning | unit (RTL) | `pnpm --filter blakepetersen.io test -- command-palette` | ✅ | ⬜ pending |
| 32-05-T1 | 05 | 1 | TEST-03,TEST-04 | T-32-05-01/03 | Advisory visual.yml + prod webServer + no networkidle | static/e2e | `grep` gates on visual.yml/playwright.config/spec | 🆕 new | ⬜ pending |
| 32-05-T2 | 05 | 1 | TEST-03 | T-32-05-01 | Linux baselines regenerated in-CI against prod build | e2e (CI) | `gh workflow run visual.yml` update mode → commit PNGs | ✅ spec | ⬜ pending |
| 32-05-T3 | 05 | 1 | TEST-03 | T-32-05-02 | Advisory Visual job green on PR (manual gate) | manual | inspect PR Visual run | ⬜ manual | ⬜ pending |

---

## Wave 0 Requirements

- [x] None required — new tests (loadMigrations sort-order in 32-02, visual.yml in 32-05) are created within their own plans before the code they assert; A3 resolved (manifest serializer extracted in 32-01-T2). No separate Wave 0 plan needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Playwright job green on the phase PR with prod-build baselines | phase goal | live CI run | inspect the workflow run on the PR; snapshots regenerated against prod build |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies (the sole manual gate — 32-05-T3 — is a live-CI verification, unavoidable)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none)
- [x] No watch-mode flags
- [x] Feedback latency < 360s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** planner-approved 2026-07-13
