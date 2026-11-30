---
phase: 34-apps-luna-containment-reintegration
plan: 01
subsystem: dependency-security / toolchain-config
tags: [pnpm-overrides, vuln-drain, luna, toolchain-drift, turbo-cve]
requires: []
provides:
  - "Extended root pnpm.overrides draining luna transitive high-severity vulns (undici, form-data, ws, qs, fast-uri, brace-expansion, vite)"
  - "turbo >= 2.9.14 (CVE-2026-45772 mitigated)"
  - "apps/luna manifest aligned to root pnpm@10.28.2; shadowing @types stubs removed; @vercel/analytics on 2.x"
affects:
  - package.json
  - apps/luna/package.json
  - pnpm-lock.yaml
tech-stack:
  added:
    - "vite ^8.0.16 (explicit luna devDep — pins the previously auto-installed peer to a patched version)"
  patterns:
    - "same-major pnpm.overrides for transitive CVE drain"
    - "explicit peer pin when overrides cannot reach an auto-installed peer"
key-files:
  created: []
  modified:
    - package.json
    - apps/luna/package.json
    - pnpm-lock.yaml
decisions:
  - "vite advisory (GHSA-fx2h-pf6j-xcff) closed by pinning vite as an explicit luna devDep, not by the override — pnpm overrides do not retarget auto-installed peers"
  - "lucide-react 1.x bump reverted: 1.x removed the Instagram brand icon used in Header.tsx (gated bump, per plan)"
metrics:
  duration: ~13 min
  completed: 2026-07-14
  tasks: 2
  files: 3
requirements: [LUNA-VULN-01, LUNA-DRIFT-01]
---

# Phase 34 Plan 01: pnpm.overrides Vuln Drain + Safe Luna Toolchain Drift Closure Summary

Drained luna's transitive high-severity vulnerability reservoir via same-major `pnpm.overrides` + a turbo CVE bump, and closed the non-breaking `apps/luna` toolchain drift — driving the repo-wide high-severity `pnpm audit` count from **10 to 0** while leaving every breaking migration (Stripe, Tailwind, @react-email, TypeScript) untouched for Plan 04.

## Audit Delta (LUNA-VULN-01)

| Severity | Before | After |
| -------- | ------ | ----- |
| critical | 0      | 0     |
| high     | **10** | **0** |
| moderate | 15     | 4     |
| low      | 8      | 3     |

- `pnpm install --frozen-lockfile` → exit 0 (lockfile in sync)
- `pnpm audit --audit-level=high` → exit 0 (zero high-severity advisories)
- Root build path unaffected: `pnpm build` (filters out Luna) → exit 0, 4/4 tasks successful

## What Shipped

### Task 1 — Extend pnpm.overrides + bump turbo (commit `de7ba60`)
- Appended same-major overrides for `undici` (7.x + 6.x), `form-data`, `ws` (8.x + 7.x), `qs`, `fast-uri`, `brace-expansion` (5.x + 1.x), and `vite`.
- Bumped `turbo` `2.9.3 → 2.9.14` (CVE-2026-45772, CVSS 9.8 — Yarn-detection RCE). Direct devDep bump, not an override.
- No existing override loosened or removed.
- Result: high-severity audit **10 → 1** (residual = vite peer, closed in Task 2).

### Task 2 — Safe luna toolchain drift closure (commit `84efa53`)
- `packageManager` `pnpm@9.14.2 → pnpm@10.28.2` (matches root; luna's own `.tool-versions`/CLAUDE.md already declare pnpm 10.x).
- Dropped shadowing `@types/cheerio` and `@types/react-dropzone` stubs (cheerio 1.x / react-dropzone 14.x bundle their own types).
- `@vercel/analytics` `^1.5.0 → ^2.0.1`. **No import change needed** — `app/layout.tsx` already imports from `@vercel/analytics/next` (the v2 App-Router entry); no `/react` path existed in source.
- Pinned `vite ^8.0.16` as an explicit luna devDep to close the residual high (see Deviations).
- `type-check` → exit 0. Build compiles clean (see Verification note on the DB dependency).

## lucide-react: reverted (gated bump)
The `lucide-react ^0.554.0 → ^1.23.0` bump was **reverted** and kept at `^0.554.0`. lucide-react 1.x removed the `Instagram` brand icon, surfaced as the single type-check error:
`components/luna/Header.tsx(9,10): error TS2305: Module '"lucide-react"' has no exported member 'Instagram'.`
Per the plan's gate, only the lucide bump was reverted (no migration chased); all other closures held. lucide 1.x migration (brand-icon replacement) is a candidate for the Plan 04 deferral log.

## Breaking bumps left untouched (confirmed, deferred to Plan 04)
- `stripe` `^19.3.1` ✓ untouched
- `tailwindcss` `^3.4.18` ✓ untouched
- `@react-email/components` `^1.0.1` (deprecated) ✓ untouched
- `typescript` `^5.5.3` (TS 6 is a gated stretch, not in this phase) ✓ untouched

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] vite advisory required an explicit peer pin, not an override**
- **Found during:** Task 1 verification.
- **Issue:** The plan-checker-added override `"vite@>=8.0.0 <=8.0.15": "8.0.16"` did not resolve GHSA-fx2h-pf6j-xcff. `vite` exists in luna's tree **only as an auto-installed peer** (of vitest, @vitejs/plugin-react, @storybook/csf-plugin). pnpm overrides rewrite peer *expectations* but do **not** retarget the auto-installed peer instance, so pnpm kept vite `8.0.13` (verified: even `pnpm --filter Luna update vite` held 8.0.13). This left 1 residual high — and it is a *luna* high, which the plan's acceptance does not sanction as a residual (it only tolerates a *non-luna* residual).
- **Fix:** Added `"vite": "^8.0.16"` as an explicit luna devDep. This makes vite a real dependency edge, so it resolves to a single patched instance (`8.1.4`, same-major, ≥ 8.0.16). The Task-1 override is retained as dormant defense-in-depth (per the plan's exact string + acceptance grep).
- **Files modified:** apps/luna/package.json, pnpm-lock.yaml.
- **Commit:** `84efa53`.
- **Risk:** low — vite is dev-tooling only (vitest/storybook); patch-level, same-major; the advisory is a dev-server `server.fs.deny` bypass on Windows only. Note for Blake: if you'd prefer to *not* carry an explicit vite pin and instead accept a documented residual high, revert this one line and the audit returns to high:1.

**2. [Rule 3 - Blocking] Prisma client generation required before luna type-check**
- **Found during:** Task 2 verification.
- **Issue:** Fresh worktree install left `@prisma/client` with no generated client (`no exported member 'PrismaClient'`), cascading ~26 type errors across `tools/scripts/**`. Prisma has no postinstall (RESEARCH Pitfall 1).
- **Fix:** Ran `pnpm --filter Luna exec prisma generate` (generates into node_modules; not committed). All cascading errors cleared — type-check reached exit 0.
- **Files modified:** none committed (codegen artifact only).

## Verification note — luna `build` and the database dependency
`pnpm --filter Luna build` **compiles successfully** (`✓ Compiled successfully`, 0 module/import/type errors) with all dependency changes. It cannot reach exit 0 in this local worktree because luna performs `prisma.blogPost.findMany()` during static page-data collection and there is **no Postgres available here** (no Docker, no local :5432, no psql). Env validation was satisfied with a gitignored dummy `.env.local` (PATTERNS.md `.env.test` contract) and then removed. The live-DB build path is exactly what Plan 02 (CI) provisions (Postgres service + migrations). Conclusion: the drift closures are build-clean; the only remaining build blocker is environmental and out of Plan 01's scope.

## Deferred Items (out of scope — logged for later)
- Vestigial nested `apps/luna/pnpm-lock.yaml` triggers a Next.js "multiple lockfiles / workspace root inference" warning. Pre-existing; not touched.
- lucide-react 1.x migration (Instagram / brand-icon replacement in Header.tsx) — candidate for Plan 04.

## Commits
- `de7ba60` fix(34-01): extend pnpm.overrides for luna vuln drain + bump turbo
- `84efa53` fix(34-01): close safe luna toolchain drift + pin vite to patched peer

## Self-Check: PASSED
- package.json (root) — modified, committed in `de7ba60` ✓
- apps/luna/package.json — modified, committed in `84efa53` ✓
- pnpm-lock.yaml — modified, committed in both ✓
- `git log` contains `de7ba60` and `84efa53` ✓
- `pnpm install --frozen-lockfile` exit 0; `pnpm audit --audit-level=high` exit 0; root `pnpm build` exit 0 ✓
