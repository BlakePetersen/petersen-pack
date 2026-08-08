# Phase 34: apps/luna Containment & Reintegration - Research

**Researched:** 2026-07-08
**Domain:** Monorepo CI hardening, Prisma/Postgres test infra, dependency vuln remediation, toolchain drift
**Confidence:** HIGH (all findings verified against the live repo, `pnpm audit`, and the npm registry this session)

## Summary

Luna is a full Next.js 16 + Prisma + Postgres app carrying a security-load-bearing Vitest suite (19 `*.test.ts` files covering auth/CSRF/rate-limit/audit wrappers) that runs in **no workflow** — the whole app is excluded via `--filter=!Luna` in every root script (commit f5fcb07). This phase is **containment, not reintegration**: get the tests running in CI, drain the vuln reservoir via `pnpm.overrides`, and reduce/document toolchain drift so a future full reintegration is a config flip.

The single largest planning fact: **`test:unit` cannot run without three things that do not exist in CI today** — a Postgres service container, a generated Prisma client, and a `.env.test` file that is **explicitly gitignored** (`apps/luna/.gitignore:19`) and therefore must be materialized inside the CI job, not committed. `test:unit` chains `prisma migrate deploy` (18 migrations, including RLS-enable + deny-all-policy migrations) then `vitest run`; the suite's `setup.ts` and `fixtures/db.ts` both import the real Prisma client, so Postgres is mandatory, not optional.

The second key insight for the planner: **three of the seven scope items are not actually luna-specific.** Repo-wide Prettier normalization touches 299 files of which only 20 are in luna; the scoped-eslint `no-console` work targets `blakepetersen.io` build scripts (luna already blocks console via its own config); and several high-severity vulns (fast-uri, brace-expansion, turbo) are root/other-workspace transitives. These are repo-wide hygiene items filed under the luna phase. Treat the phase as **two tracks** — (A) luna containment, (B) repo-wide enforcement — so they can be planned and reviewed independently.

**Primary recommendation:** Add a **separate parallel CI job** (`luna-tests`) with a `postgres:16-alpine` service that runs `prisma generate → test:migrate → vitest run` off a CI-generated `.env.test`; refresh `pnpm.overrides` for the same-major security bumps (all safe); do the safe drift closures (packageManager, `@types` stub removal, `@vercel/analytics` 2.x); and **explicitly defer** the breaking migrations (Tailwind 3→4, Stripe 19→22, `@react-email/components` deprecation) with written rationale.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Luna unit suite (auth/CSRF/rate-limit wrappers) | CI / GitHub Actions | Database (Postgres service) | Tests import real Prisma client + validated env; need a live DB, not mocks |
| DB migration for tests | Database / Prisma | CI | `prisma migrate deploy` applies 18 migrations incl. RLS to the ephemeral test DB |
| Dependency vuln remediation | Build / package manager | — | `pnpm.overrides` in root `package.json` forces transitive versions monorepo-wide |
| Toolchain version alignment | Build / package manager | App code (Stripe/analytics call sites) | Some are pure version bumps; Stripe/analytics need call-site edits |
| Prettier `--check` gate | CI | Repo-wide source | Cross-cutting formatting enforcement, not a luna concern |
| Scoped `no-console` eslint | Lint config (root `eslint.config.mjs`) | `blakepetersen.io` node scripts | Node-side build files legitimately use console |

## Standard Stack

This phase adds **no new libraries**. The work is CI config, dependency overrides, and version bumps. The "stack" below is the CI/infra surface being touched.

### Core (CI infra to add)
| Tool | Version | Purpose | Why Standard |
|------|---------|---------|--------------|
| GitHub Actions `services:` Postgres | `postgres:16-alpine` | Ephemeral test DB for `test:migrate` + Vitest | Mirrors luna's own `docker-compose.yml` (postgres:16-alpine, user/pw `postgres`) — same image avoids version skew [VERIFIED: apps/luna/docker-compose.yml] |
| `prisma migrate deploy` | prisma ^6.17.1 (installed) | Apply 18 migrations to the CI DB before tests | Already the mechanism in `test:migrate` [VERIFIED: package.json:46] |
| `vitest run` | vitest ^4.0.8 (installed) | Run the 19-file unit suite | Already luna's `test:unit:watch`/`test:unit` runner [VERIFIED: apps/luna/package.json:142] |

### Supporting (already present, no install)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `dotenv-cli` | ^11.0.0 | `dotenv -e .env.test --` prefix on `test:migrate` | Loads DB URL into `prisma migrate deploy` [VERIFIED: package.json:126] |
| `@t3-oss/env-nextjs` + Zod | 0.13.11 / 4.x | Build-time env validation in `lib/env.ts` | Dictates which env vars `.env.test` MUST define |

**Installation:** None. All work is edits to `package.json` (root `pnpm.overrides`, luna deps), `.github/workflows/ci.yml`, and `eslint.config.mjs`.

### Version verification (npm registry, 2026-07-08)
| Package | Luna current | Latest | Root/other workspaces | Verdict |
|---------|-------------|--------|----------------------|---------|
| stripe | ^19.3.1 | **22.3.0** | n/a | 3 majors behind — **defer** (API/apiVersion changes) [VERIFIED: npm view] |
| tailwindcss | ^3.4.18 | **4.3.2** | v4 (other apps) | Major migration — **defer** [VERIFIED: npm view] |
| typescript | ^5.5.3 | **7.0.2** | **6.0.2** (root) | Bump to match root (6.x); gate on `type-check` [VERIFIED: npm view + root package.json:49] |
| lucide-react | ^0.554.0 | **1.23.0** | 1.x (artax-ui) | Safe-ish major; luna doesn't import artax-ui [VERIFIED: npm view] |
| @vercel/analytics | ^1.5.0 | **2.0.1** | 2.x | Small import-path change — **safe** [VERIFIED: npm view] |
| @react-email/components | ^1.0.1 | 1.0.12 (**deprecated**) | n/a | Whole package deprecated at every version — **defer, document** [VERIFIED: npm view deprecated] |
| next-auth | ^5.0.0-beta.29 | 4.24.14 (stable) / v5 still beta | n/a | v5 beta is intentional for Next 16 App Router — **keep** |

## Architecture Patterns

### System Architecture Diagram — the `luna-tests` CI job

```
GitHub push/PR to main
        │
        ├─────────────────────────────┐
        ▼                             ▼
   job: ci (existing)          job: luna-tests (NEW, parallel)
   pnpm build --filter=!Luna    ┌───────────────────────────────┐
   typecheck / lint / test      │ services:                     │
   (main path, unchanged)       │   postgres:16-alpine :5432    │◄── health: pg_isready
                                 │   user/pw/db = postgres/…/luna│
                                 └───────────────┬───────────────┘
                                                 │
                                 write .env.test (CI step; file is
                                 gitignored — dummy-valid values)
                                                 │
                                 pnpm --filter Luna exec prisma generate
                                                 │  (Prisma client not auto-generated on install)
                                                 ▼
                                 pnpm --filter Luna test:migrate
                                   = dotenv -e .env.test -- prisma migrate deploy
                                                 │  (18 migrations incl. RLS enable + deny-all)
                                                 ▼
                                 pnpm --filter Luna test:unit  (or `exec vitest run`)
                                   setup.ts → dotenv .env.test → lib/env.ts validates
                                   fixtures/db.ts → real prisma client → truncate tables
                                                 │
                                                 ▼
                                        19 test files green
```

**Why a separate job (not appended to `ci`):** keeps the main path fast and lets the Postgres service live only where needed. The two jobs run in parallel. Make `luna-tests` a required check so the exemption actually shrinks.

### Recommended structure of changes
```
.github/workflows/ci.yml       # add `luna-tests` job w/ postgres service
package.json (root)            # extend pnpm.overrides; bump turbo
apps/luna/package.json         # packageManager 9→10; drop @types stubs; bump analytics; (TS 6 stretch)
eslint.config.mjs (root)       # scoped no-console:off block for bp.io node scripts; ignore .claude/worktrees
```

### Pattern 1: CI-generated `.env.test` (file is gitignored)
**What:** `.env.test` is matched by `apps/luna/.gitignore:19` and CANNOT be committed. The CI job must write it before `test:migrate`.
**When to use:** Every luna test run in CI.
**Env vars the file MUST satisfy** (from `lib/env.ts`, required/non-optional only):
```bash
# Source: apps/luna/lib/env.ts (createEnv server schema)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/luna   # z.url()
DIRECT_URL=postgresql://postgres:postgres@localhost:5432/luna     # z.url()
AUTH_SECRET=<>=32-char string>                                    # z.string().min(32)
STRIPE_SECRET_KEY=sk_test_dummydummydummy                         # .startsWith('sk_')
RESEND_API_KEY=re_dummydummydummy                                 # .startsWith('re_')
FROM_EMAIL=test@example.com                                       # z.email()
UPSTASH_REDIS_REST_URL=https://example.com                        # z.url()
UPSTASH_REDIS_REST_TOKEN=<>=20-char string>                       # z.string().min(20)
NEXT_PUBLIC_APP_URL=http://localhost:3333                         # client z.url()
# LOG_LEVEL/LOG_PRETTY have defaults; Stripe/Resend/Upstash clients are mocked at boundary in setup.ts
```
Note: `dotenv` does **not** override existing `process.env`, so exporting these as CI `env:` also works — but `setup.ts` and `test:migrate` both read the **file** by path, so writing the file is the robust path.

### Pattern 2: Same-major `pnpm.overrides` (safe by construction)
**What:** Every recommended override forces a version within the **same major** the consumer already expects, so no API breakage.
```jsonc
// root package.json → pnpm.overrides (ADD to existing block)
"undici@>=7.0.0 <7.28.0": "7.28.0",   // cheerio>undici (luna) — 7 advisories incl. high
"undici@<6.27.0": "6.27.0",           // @actions/http-client>undici (root)
"form-data@<4.0.6": "4.0.6",          // axios>form-data (luna)
"ws@>=8.0.0 <8.21.0": "8.21.0",       // jsdom (root) + @next/bundle-analyzer (luna)
"qs@>=6.11.1 <6.15.3": "6.15.3",      // storybook>…>qs (luna)
"fast-uri@<3.1.2": "3.1.2",           // commitlint>ajv>fast-uri (root) — 2 HIGH
"brace-expansion@>=4.0.0 <5.0.7": "5.0.7",  // eslint resolvers (root)
"brace-expansion@<1.1.13": "1.1.13"
```
Plus bump `turbo` directly `2.9.3 → >=2.9.14` (CVE-2026-45772, CVSS 9.8, root devDep — override or bump the pinned version).

### Anti-Patterns to Avoid
- **Running luna `test` (Playwright E2E) in CI:** `pnpm test` in luna is Playwright, needs a built+served app and browsers. Containment scope is `test:unit` (Vitest) only. Do not wire E2E.
- **Committing `.env.test`:** it's gitignored on purpose; generate it in the CI step.
- **Bumping across a major to "close drift":** Tailwind 3→4, Stripe 19→22, TS→7 are breaking. Same-major only unless the phase explicitly budgets a migration wave.
- **Connecting the test DB as a non-superuser role:** the 18 migrations include `enable_rls_all_tables` + `add_deny_all_policies`. A non-superuser role would be blocked by deny-all RLS. Connect as `postgres` (superuser bypasses RLS) — matches the local compose setup.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Postgres for CI | Custom docker run steps | GitHub Actions `services:` block | Native, health-checked, torn down automatically |
| Forcing transitive vuln fixes | patch-package / manual node_modules edits | `pnpm.overrides` (already the repo's pattern) | Lockfile-tracked, monorepo-wide, PR-diffable [VERIFIED: root package.json:53] |
| Test DB env loading | bespoke env loader | existing `dotenv -e .env.test` + `setup.ts config()` | Already wired; just supply the file |
| Whole-tree formatting | per-file manual fixes | `pnpm format` (prettier --write) then flip CI `--check` | `.prettierignore` already protects `*.artifact.md` payloads [VERIFIED: .prettierignore] |

**Key insight:** Every mechanism this phase needs (overrides, dotenv test env, migrate-deploy, vitest) already exists in the repo. The phase is wiring and version arithmetic, not new machinery.

## Common Pitfalls

### Pitfall 1: Prisma client not generated in a luna-only CI job
**What goes wrong:** `vitest run` fails at `import { prisma }` with "@prisma/client did not initialize yet."
**Why it happens:** luna has **no `postinstall` generate**; the client is normally generated during `next build`, which the `luna-tests` job won't run.
**How to avoid:** Add `pnpm --filter Luna exec prisma generate` before `test:migrate`.
**Warning signs:** `PrismaClientInitializationError` at suite import time.

### Pitfall 2: RLS deny-all blocks all test queries
**What goes wrong:** Migrations `20250101000000_enable_rls_all_tables` + `20250101000001_add_deny_all_policies` apply; queries return zero rows / permission errors.
**Why it happens:** Row-level security with deny-all policies blocks any non-owner, non-superuser role.
**How to avoid:** Connect the test DB as the `postgres` superuser (bypasses RLS) — exactly what the local `docker-compose.yml` and `db:studio` script use.
**Warning signs:** Tests that seed rows then read zero back; `permission denied for table`.

### Pitfall 3: `.env.test` missing → every test errors before assertions
**What goes wrong:** `lib/env.ts` throws `Invalid environment variables — …` at import; the whole suite red.
**Why it happens:** `@t3-oss/env-nextjs` validates at module load; `.env.test` is gitignored and absent in CI.
**How to avoid:** Write `.env.test` in a CI step with dummy-but-schema-valid values (see Pattern 1). Note the `.startsWith('sk_')`, `.startsWith('re_')`, `.min(32)`, `.min(20)` constraints.
**Warning signs:** `Invalid environment variables — STRIPE_SECRET_KEY: Invalid input`.

### Pitfall 4: pnpm major mismatch in CI
**What goes wrong:** `packageManager: pnpm@9.14.2` in `apps/luna/package.json` contradicts root `pnpm@10.28.2` and luna's own `.tool-versions` (pnpm 10.28.2) and its CLAUDE.md ("pnpm 10.x"). Corepack may pin pnpm 9 for luna scripts.
**Why it happens:** Stale field never updated during the monorepo's pnpm 10 migration.
**How to avoid:** Set `packageManager` to match root (or delete it — the root field governs the workspace). One-line, safe.
**Warning signs:** Corepack downloading pnpm 9; lockfile format warnings.

### Pitfall 5: Silent scope creep from the repo-wide items
**What goes wrong:** "Prettier enforcement" balloons into a 299-file diff across every workspace; "scoped eslint" turns out to be about `blakepetersen.io`, not luna.
**Why it happens:** Three scope items are repo-wide hygiene filed under the luna phase.
**How to avoid:** Plan them as an explicit **Track B** (repo-wide) with their own commits/waves; keep luna containment (Track A) reviewable on its own.
**Warning signs:** A "luna" PR touching `apps/blakepetersen.io/**` and `packages/**`.

### Pitfall 6: ESLint traversing stale worktrees inflates warning counts
**What goes wrong:** `pnpm lint` output includes files under `.claude/worktrees/fallow-cleanup/**` (and previously `lint-gate`), double-counting warnings.
**Why it happens:** `eslint.config.mjs` `ignores` doesn't exclude `.claude/worktrees/**`.
**How to avoid:** Add `**/.claude/**` (or `**/.worktrees/**`) to the root eslint `ignores` while touching the config for the scoped no-console block.
**Warning signs:** Duplicate paths like `.claude/worktrees/.../apps/artax/...` in lint output.

## Code Examples

### `luna-tests` job skeleton (GitHub Actions)
```yaml
# Source: derived from existing .github/workflows/ci.yml + luna docker-compose.yml
jobs:
  # ... existing `ci` job unchanged ...
  luna-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: luna
        ports: ['5432:5432']
        options: >-
          --health-cmd "pg_isready -U postgres"
          --health-interval 10s --health-timeout 5s --health-retries 5
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: '.tool-versions', cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - name: Write .env.test (gitignored — must be generated)
        working-directory: apps/luna
        run: |
          cat > .env.test <<'EOF'
          DATABASE_URL=postgresql://postgres:postgres@localhost:5432/luna
          DIRECT_URL=postgresql://postgres:postgres@localhost:5432/luna
          AUTH_SECRET=ci_test_secret_at_least_32_chars_long_xx
          STRIPE_SECRET_KEY=sk_test_dummy
          RESEND_API_KEY=re_dummy
          FROM_EMAIL=test@example.com
          UPSTASH_REDIS_REST_URL=https://example.com
          UPSTASH_REDIS_REST_TOKEN=dummy_upstash_token_20chars
          NEXT_PUBLIC_APP_URL=http://localhost:3333
          EOF
      - run: pnpm --filter Luna exec prisma generate
      - run: pnpm --filter Luna test:unit   # = test:migrate (migrate deploy) && vitest run
```

### Scoped `no-console: off` for node-side build files
```js
// Source: pattern for root eslint.config.mjs (flat config, additive block)
{
  files: [
    'apps/blakepetersen.io/next.config.ts',
    'apps/blakepetersen.io/scripts/**/*.ts',
    'apps/blakepetersen.io/src/lib/git-history.ts',
    'apps/blakepetersen.io/src/lib/velite-prepare.ts',
  ],
  rules: { 'no-console': 'off' },  // Node build-time tooling — console is the correct output channel
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@types/cheerio`, `@types/react-dropzone` stubs | Packages bundle their own types | cheerio 1.x / react-dropzone 14.x | Remove stubs — they shadow bundled types [VERIFIED: npm view "stub types definition"] |
| `@vercel/analytics` v1 `/react` import | v2 `/next` import path | analytics 2.0 | Small call-site edit [VERIFIED: npm view 2.0.1] |
| Tailwind 3 `tailwind.config.ts` + PostCSS plugin | Tailwind 4 CSS-first `@theme` + new plugin | tailwind 4.0 | Major migration — **defer** |

**Deprecated/outdated:**
- `@react-email/components`: **deprecated at every published version** ("Package no longer supported") — replacing it is a design decision (luna's `lib/email-templates/`), out of scope for containment. Document + defer.
- luna `packageManager: pnpm@9.14.2`: stale; contradicts `.tool-versions` and CLAUDE.md.

## Runtime State Inventory

> Not a rename/refactor phase — but the CI-side "runtime state" matters. Explicit findings:

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None persistent — CI Postgres is ephemeral per run | none |
| Live service config | GitHub Actions workflow `ci.yml` (in git); add `luna-tests` job + required-check setting (branch protection, GitHub UI) | edit ci.yml + set branch protection |
| OS-registered state | None | None — verified (no schedulers/daemons touched) |
| Secrets/env vars | `.env.test` is **gitignored** (`apps/luna/.gitignore:19`) — cannot commit; CI must generate it. Dummy-valid values only (no real secrets needed; external clients mocked in `setup.ts`) | generate in CI step |
| Build artifacts | Prisma client is **not** generated on install (no postinstall) — CI must run `prisma generate` | add generate step |

## Common Pitfalls → covered above (Pitfalls 1–6)

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Stripe 19→22 requires code changes (apiVersion pin + type/param renames) | State of the Art / drift | If actually drop-in, we defer unnecessarily. Mitigation: planner should grep `new Stripe(` + `apiVersion` usage in `apps/luna/lib` before deciding. Low cost to defer. |
| A2 | Postgres superuser `postgres` bypasses the deny-all RLS policies so tests read/write freely | Pitfall 2 | If a migration sets `FORCE ROW LEVEL SECURITY` on tables, even the owner is subject to RLS and tests fail. Mitigation: planner/executor should `grep -ri "force row level" apps/luna/prisma/migrations` during Wave 0. |
| A3 | The 19 Vitest files all pass locally against a correctly-migrated DB (suite is currently green when run manually) | Validation Architecture | If some tests are already failing independent of CI wiring, the phase inherits pre-existing breakage. Mitigation: run `pnpm --filter Luna test:unit` locally against docker-compose Postgres as the first Wave-0 step to establish a baseline. |
| A4 | TS 5.5→6.0 (match root) is achievable without a large error cascade in luna | Version table | TS majors surface new errors; luna's `type-check` is not currently gated so drift may be hidden. Mitigation: treat TS bump as a stretch gated on `pnpm --filter Luna type-check` going green; defer if noisy. |

## Open Questions

1. **Should `luna-tests` be a required (blocking) check immediately, or advisory first?**
   - What we know: containment intent is to *shrink* the exemption; a non-blocking job doesn't shrink it.
   - What's unclear: whether the 19-file suite is reliably green today (A3).
   - Recommendation: Wave 0 establishes a local green baseline; if green, make `luna-tests` a required check in the same phase. If flaky, land the job non-blocking + open a follow-up.

2. **Does the Prettier normalization + scoped-eslint (Track B) belong in this phase at all?**
   - What we know: 279 of 299 unformatted files are outside luna; no-console sources are in `blakepetersen.io`.
   - What's unclear: whether Blake wants repo-wide churn landing under a "luna" phase.
   - Recommendation: keep them as an explicitly-labeled Track B with separate commits; flag for Blake at planning discuss. Could be split to Phase 35 (Dead & Unlinted Code Sweep) which is already the lint-hygiene phase.

3. **Stripe/Tailwind/react-email breaking migrations — defer to where?**
   - Recommendation: log them as new backlog items (or a "Luna Full Reintegration" future phase). This phase closes only same-major drift + the `@types` stubs + analytics 2.x.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Docker (local test DB) | Local `pnpm --filter Luna test:unit` baseline | ✓ | 29.6.1 | — |
| Postgres (local) | luna `docker-compose.yml` | ✓ (via Docker) | postgres:16-alpine | — |
| GitHub Actions `services:` | CI luna-tests job | ✓ (native ubuntu-latest) | — | — |
| pnpm | all scripts | ✓ | 10.28.2 (root/.tool-versions); luna `packageManager` stale at 9.14.2 | fix the field |
| Prisma CLI | migrate/generate | ✓ | ^6.17.1 (installed) | — |

**Missing dependencies with no fallback:** None.
**Missing dependencies with fallback:** `.env.test` (must be generated in CI — see Pattern 1).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest ^4.0.8 (luna); Jest 30 (root apps — not this phase) |
| Config file | `apps/luna/vitest.config.ts` (node env, `setup.ts`, `@` alias to luna root) |
| Quick run command | `pnpm --filter Luna exec vitest run <file>` (needs migrated DB) |
| Full suite command | `pnpm --filter Luna test:unit` (= `test:migrate && vitest run`) |

### Phase Requirements → Test Map
| Req (derived) | Behavior | Test Type | Automated Command | File Exists? |
|--------------|----------|-----------|-------------------|-------------|
| LUNA-CI-01 | 19-file Vitest suite runs green in CI w/ Postgres service | integration | `pnpm --filter Luna test:unit` | ✅ (suite exists; CI job ❌ Wave 0) |
| LUNA-VULN-01 | luna transitive highs (undici/form-data/ws/qs) resolved | audit | `pnpm audit --json` count delta | ✅ (audit) |
| LUNA-DRIFT-01 | packageManager/@types/analytics closed without breaking build | build | `pnpm --filter Luna build` + `type-check` | ✅ |
| REPO-FMT-01 | `prettier --check` passes repo-wide | format | `pnpm format:check` (glob `**/*.{ts,tsx,md}`) | ❌ Wave 0 (no `format:check` script/CI step yet) |
| REPO-LINT-01 | no-console warnings eliminated via scoped config | lint | `pnpm lint` warning count = 0 for node scripts | ✅ (lint exists) |

### Sampling Rate
- **Per task commit:** targeted `vitest run <file>` for touched wrapper; `pnpm --filter Luna type-check` for drift bumps.
- **Per wave merge:** `pnpm --filter Luna test:unit` (full luna suite) + `pnpm audit` delta.
- **Phase gate:** `luna-tests` CI job green + `pnpm build/typecheck/lint` (main path) unaffected + `pnpm audit` shows luna highs resolved.

### Wave 0 Gaps
- [ ] `luna-tests` job in `.github/workflows/ci.yml` — covers LUNA-CI-01
- [ ] CI `.env.test` generation step — unblocks the whole suite
- [ ] `prisma generate` step — unblocks Prisma client init
- [ ] Local green baseline run (`docker compose up -d` + `test:unit`) — validates A3 before CI wiring
- [ ] `format:check` script + CI step (Track B) — covers REPO-FMT-01
- [ ] Scoped `no-console` block + `.claude/worktrees` ignore in `eslint.config.mjs` (Track B)

## Security Domain

Luna's suite is security-load-bearing (`lib/wrappers/`: `with-admin-auth`, `with-client-auth`, `with-csrf`, `with-rate-limit`, `with-audit`, `with-validation`). Getting it into CI is itself a security control (regression gate on the auth surface).

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | NextAuth v5 (Credentials, JWT); tested by `with-admin-auth`/`with-client-auth` wrappers |
| V3 Session Management | yes | JWT sessions, `proxy.ts` gating `/admin` + `/client-portal/dashboard` |
| V4 Access Control | yes | Postgres RLS (enable + deny-all migrations) + `withAdminAuth` on `/api/**` |
| V5 Input Validation | yes | Zod via `with-validation` wrapper; `@t3-oss/env-nextjs` env validation |
| V6 Cryptography | partial | `bcryptjs` password hashing; do not hand-roll |
| V14 Config / Deps | yes | `pnpm.overrides` drains transitive CVEs (undici, form-data, ws, fast-uri, turbo) |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Path traversal via percent-encoded segments (fast-uri CVE-2026-6321/6322, HIGH) | Tampering | Override fast-uri ≥3.1.2 |
| SSRF/request smuggling via undici (7 advisories, incl. high) | Info disclosure / Tampering | Override undici ≥7.28.0 (cheerio) |
| Arbitrary code exec via Yarn detection (turbo CVE-2026-45772, CVSS 9.8) | Elevation | Bump turbo ≥2.9.14 |
| RLS bypass if test/app connects as over-privileged role | Elevation | Superuser only in ephemeral CI DB; app runtime uses scoped role (verify not in scope) |
| Secrets in `.env.test` | Info disclosure | Dummy-valid values only; external clients mocked; file stays gitignored |

## Sources

### Primary (HIGH confidence)
- Live repo files (Read/grep this session): `apps/luna/package.json`, `apps/luna/lib/env.ts`, `apps/luna/vitest.config.ts`, `apps/luna/tests/setup.ts`, `apps/luna/tests/fixtures/db.ts`, `apps/luna/prisma/schema.prisma` + `migrations/`, `apps/luna/docker-compose.yml`, `apps/luna/.gitignore`, `.github/workflows/ci.yml`, root `package.json`, `turbo.json`, `eslint.config.mjs`, `.prettierignore`
- `pnpm audit --json` @ repo root (2026-07-08): 33 vulns — 8 low / 15 moderate / 10 high
- `npm view <pkg> version|deprecated` (2026-07-08): stripe 22.3.0, tailwindcss 4.3.2, typescript 7.0.2, lucide-react 1.23.0, @vercel/analytics 2.0.1, @react-email/components deprecated, @types/cheerio + @types/react-dropzone stub-deprecated
- GitHub advisories: GHSA-q3j6-qgpj-74h6 / GHSA-v39h-62p7-jpjc (fast-uri), GHSA-3qcw-2rhx-2726 (turbo), GHSA-g8m3-5g58-fq7m (undici), GHSA-58qx-3vcg-4xpx (ws), GHSA-f886-m6hf-6m8v (brace-expansion), GHSA-q8mj-m7cp-5q26 (qs)

### Secondary (MEDIUM confidence)
- npm deprecation strings for `@react-email/components` (package-level "no longer supported")

### Tertiary (LOW confidence)
- Stripe/Tailwind migration effort estimates (A1) — training knowledge, not verified against luna call sites this session

## Metadata

**Measured facts (this session):**
- Vitest files under luna matching include globs: **19** `*.test.ts` (+ `tests/api/admin-wrappers.spec.ts` explicitly included)
- Prisma migrations: **18** (incl. `enable_rls_all_tables`, `add_deny_all_policies`)
- `pnpm audit`: **33** vulns (8 low / 15 moderate / **10 high**) — down from the roadmap-era 35/15; several already fixed by prior WS sweeps
- Prettier `--check` warnings repo-wide: **299** (bp.io 112, blink-cli 59, artax 43, artax-ui 36, **luna 20**, blink-registry 15, .github/scripts 14)
- Root `no-console` warnings: ~38 (some inflated by stale worktree traversal); real sources = bp.io `next.config.ts`, `scripts/**`, `src/lib/git-history.ts`, `src/lib/velite-prepare.ts`

**Confidence breakdown:**
- CI Postgres wiring / test requirements: HIGH — verified against env schema, scripts, gitignore, compose
- Vuln overrides: HIGH — verified against live `pnpm audit` + advisories; all same-major
- Toolchain drift classification: HIGH for versions (npm-verified); MEDIUM for migration effort (A1/A4 assumed)
- Prettier/eslint scope: HIGH — measured counts by directory this session

**Research date:** 2026-07-08
**Valid until:** 2026-08-07 (deps move; re-run `pnpm audit` + `npm view` at plan time to refresh counts)
