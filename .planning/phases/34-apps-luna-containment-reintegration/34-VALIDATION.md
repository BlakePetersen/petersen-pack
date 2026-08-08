---
phase: 34
slug: apps-luna-containment-reintegration
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-07-08
---

# Phase 34 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^4.0.8 (luna suite, needs live Postgres) + jest 30.3.0 (rest of repo) + GitHub Actions CI |
| **Config file** | apps/luna/vitest.config.ts; .github/workflows/ci.yml |
| **Quick run command** | `pnpm lint && pnpm typecheck` (luna's vitest needs local Postgres via `docker compose up -d` in apps/luna) |
| **Full suite command** | `pnpm build && pnpm test` (luna suite verified via CI job on the PR — that IS the deliverable) |
| **Estimated runtime** | ~5 min local; luna CI job ~4-6 min |
| **Local Postgres option** | `docker compose -f apps/luna/docker-compose.yml up -d` then `pnpm --filter Luna test:unit` |

---

## Sampling Rate

- **After every task commit:** Run `pnpm lint` (and `pnpm --filter Luna test:unit` when a local Postgres is up, for luna-touching tasks)
- **After every plan wave:** Run `pnpm build && pnpm test`
- **Before `/gsd-verify-work`:** Full suite green locally AND the new `luna-tests` CI job green on the PR
- **Max feedback latency:** 600 seconds (CI-verified items)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| (filled by planner) | | | | — | luna auth/CSRF/rate-limit suite green in CI | CI job | new `luna-tests` job on PR | ⬜ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] None new — luna's 19-file vitest suite already exists; the phase's work is making it RUN (CI job + service container + generated .env.test)
- [ ] `pnpm audit` baseline capture before/after overrides refresh (evidence for vuln-drain claim)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Prettier normalization commit is format-only | phase goal | diff review | `git diff --stat` on the normalization commit shows only whitespace/format changes; spot-check 5 files |
| Deferred migrations documented | phase goal | judgment | Tailwind 3→4, Stripe 19→22, @react-email deprecation each have a written deferral rationale in the phase SUMMARY |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 600s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
