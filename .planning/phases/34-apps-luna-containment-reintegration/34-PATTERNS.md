# Phase 34: apps/luna Containment & Reintegration - Pattern Map

**Mapped:** 2026-07-08
**Files analyzed:** 4 modified + 1 CI-generated (transient)
**Analogs found:** 4 in-repo exact/role matches / 4 modified files; 3 CI sub-patterns have NO in-repo analog (services block, env-file generation, prisma generate step)

> **Note on this phase:** This is a CI / dependency / toolchain-config phase, not a source-code feature phase. There are no controllers/components/services to map. All "files" are config (YAML workflow, `package.json`, flat ESLint config). "Analogs" here are the existing config blocks the new edits should mirror, plus one file (`docker-compose.yml`) that mirrors an infra shape the CI must reproduce.

## File Classification

| Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---------------|------|-----------|----------------|---------------|
| `.github/workflows/ci.yml` (add `luna-tests` job) | config (CI workflow) | event-driven (push/PR pipeline) | existing `ci` job in same file (lines 12–48) + `apps/luna/docker-compose.yml` postgres service (lines 4–21) | exact (job scaffold) + exact (postgres image/creds); NO analog for `services:` block, env-file gen, `prisma generate` |
| `package.json` (root) — extend `pnpm.overrides`, bump `turbo` | config (dep resolution) | batch (lockfile-wide override) | existing `pnpm.overrides` block in same file (lines 53–65) | exact |
| `apps/luna/package.json` — `packageManager`, drop `@types` stubs, bump `@vercel/analytics` | config (workspace manifest) | batch | root `package.json` `packageManager` field (line 52) | exact |
| `eslint.config.mjs` (root) — scoped `no-console:off` block + `.claude/worktrees` ignore | config (lint) | transform (rule scoping) | existing scoped file blocks (lines 32–51) + `ignores` block (lines 52–66) in same file | exact |
| `package.json` (root) — add `format:check` script + CI step (Track B) | config | batch | luna `format:check` script (`apps/luna/package.json:14`) + root `format` script (line 17) + CI lint steps (`ci.yml:38–41`) | role-match |
| `apps/luna/.env.test` (CI-generated, gitignored, transient) | config (env) | file-I/O (write-then-read) | NONE (see § No Analog Found); values dictated by `apps/luna/lib/env.ts` server schema | no analog |

## Pattern Assignments

### `.github/workflows/ci.yml` — add `luna-tests` job (config, event-driven)

**Analog A — existing `ci` job scaffold** (`.github/workflows/ci.yml:12–41`). Copy the checkout + pnpm + node setup steps verbatim; the new job needs the identical toolchain bootstrap:
```yaml
jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: '.tool-versions'
          cache: 'pnpm'
      - name: Restore turbo cache
        uses: actions/cache@v4
        with:
          path: .turbo
          key: turbo-${{ runner.os }}-${{ github.sha }}
          restore-keys: turbo-${{ runner.os }}-
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
      # ...
```
**Copy for `luna-tests`:** the four bootstrap steps (`checkout` w/ `fetch-depth: 0` → `pnpm/action-setup@v4` → `setup-node@v4` w/ `node-version-file: '.tool-versions'` + `cache: 'pnpm'` → `pnpm install --frozen-lockfile`). Turbo-cache step is optional for luna-tests (no turbo build path). The existing `ci` job stays **unchanged** — luna-tests is a sibling job under `jobs:`, runs in parallel.

**Analog B — postgres service shape** (`apps/luna/docker-compose.yml:4–21`). The CI `services:` block MUST mirror this image + creds + healthcheck exactly (version-skew avoidance + RLS superuser requirement):
```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: luna
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U postgres']
      interval: 10s
      timeout: 5s
      retries: 5
```
**Translate to GHA `services:` syntax** (RESEARCH.md lines 198–210 gives the exact form): same `postgres:16-alpine`, same `postgres/postgres/luna`, `ports: ['5432:5432']`, healthcheck via `options: >- --health-cmd "pg_isready -U postgres" --health-interval 10s --health-timeout 5s --health-retries 5`. **Connect as `postgres` superuser** — the 18 migrations include RLS enable + deny-all policies; a non-superuser role is blocked (RESEARCH Pitfall 2 / Anti-Pattern).

**Job body sequence** (NO in-repo analog — from RESEARCH.md Pattern 1 + Code Examples lines 218–233):
1. Write `apps/luna/.env.test` (gitignored, must be generated — see § No Analog Found for exact contents).
2. `pnpm --filter Luna exec prisma generate` (Prisma client has **no** postinstall; not auto-generated on install — RESEARCH Pitfall 1).
3. `pnpm --filter Luna test:unit` (= `test:migrate && vitest run`, see luna scripts below).

---

### `package.json` (root) — extend `pnpm.overrides` + bump `turbo` (config, batch)

**Analog — existing overrides block** (`package.json:53–65`). Mirror this exact JSON shape and same-major convention. New entries append inside the existing `"overrides"` object:
```jsonc
"pnpm": {
  "overrides": {
    "flatted@<3.4.2": "3.4.2",
    "picomatch@<2.3.2": "2.3.2",
    "picomatch@>=4.0.0 <4.0.4": "4.0.4",
    "minimatch@<3.1.4": "3.1.4",
    "minimatch@>=9.0.0 <9.0.7": "9.0.7",
    "ajv@>=8.0.0 <8.18.0": "8.18.0",
    "ajv@<6.14.0": "6.14.0",
    "glob@>=10.2.0 <10.5.0": "10.5.0",
    "postcss@<8.5.10": "8.5.10"
    // ADD Phase-34 same-major entries here (RESEARCH Pattern 2):
    // "undici@>=7.0.0 <7.28.0": "7.28.0",
    // "undici@<6.27.0": "6.27.0",
    // "form-data@<4.0.6": "4.0.6",
    // "ws@>=8.0.0 <8.21.0": "8.21.0",
    // "qs@>=6.11.1 <6.15.3": "6.15.3",
    // "fast-uri@<3.1.2": "3.1.2",
    // "brace-expansion@>=4.0.0 <5.0.7": "5.0.7",
    // "brace-expansion@<1.1.13": "1.1.13"
  }
}
```
**Convention to copy:** version-range keys (`pkg@<x` / `pkg@>=a <b`) mapping to a same-major target — every existing entry follows this; new entries must too (no cross-major jumps).

**Turbo bump:** `"turbo": "2.9.3"` in root `devDependencies` (line 48) → `>=2.9.14` (CVE-2026-45772). This is a direct devDep bump, not an override.

---

### `apps/luna/package.json` — toolchain-drift closures (config, batch)

**Analog — root `packageManager` field** (`package.json:52`): `"packageManager": "pnpm@10.28.2"`.
**Fix:** luna currently has `"packageManager": "pnpm@9.14.2"` (`apps/luna/package.json:6`) — set it to match root (`pnpm@10.28.2`) or delete the field (root governs the workspace). RESEARCH Pitfall 4.

**Stub removal** (`apps/luna/package.json:117, 121`): drop `"@types/cheerio": "^0.22.35"` and `"@types/react-dropzone": "^4.2.2"` — both packages bundle their own types; the stubs shadow them (RESEARCH State of the Art).

**Analytics bump** (`apps/luna/package.json:73`): `"@vercel/analytics": "^1.5.0"` → `2.x` + a call-site import-path edit (`/react` → `/next`). Planner: grep luna for `@vercel/analytics` imports before the bump.

**Do NOT touch (deferred, breaking):** `stripe ^19.3.1` (line 99), `tailwindcss ^3.4.18` (line 139), `@react-email/components ^1.0.1` (line 64, deprecated), `typescript ^5.5.3` (line 141, TS 6 is a gated stretch only).

**Existing luna test scripts** (`apps/luna/package.json:46–48`) — the CI job invokes these as-is, no edit needed:
```jsonc
"test:migrate": "dotenv -e .env.test -- prisma migrate deploy",
"test:unit": "pnpm test:migrate && vitest run",
"test:unit:watch": "vitest",
```
Note `test` (line 45) is Playwright E2E — **do NOT wire E2E into CI** (RESEARCH Anti-Pattern). Luna also already has `"format:check": "prettier --check ."` (line 14) — the pattern the root `format:check` should mirror.

---

### `eslint.config.mjs` (root) — scoped `no-console` + worktrees ignore (config, transform)

**Analog — existing scoped file blocks** (`eslint.config.mjs:32–51`). The config already uses `{ files: [...], rules: {...} }` objects for scoping. New `no-console:off` block copies this exact shape:
```js
// existing scoped block pattern (lines 46–51):
{
  files: ['**/tests/**/*.ts', '**/tests/**/*.tsx'],
  rules: {
    '@eslint-react/component-hook-factories': 'off',
  },
},
```
**New block to add** (RESEARCH Code Examples lines 238–247) — same `{ files, rules }` shape, targeting bp.io node-side build files:
```js
{
  files: [
    'apps/blakepetersen.io/next.config.ts',
    'apps/blakepetersen.io/scripts/**/*.ts',
    'apps/blakepetersen.io/src/lib/git-history.ts',
    'apps/blakepetersen.io/src/lib/velite-prepare.ts',
  ],
  rules: { 'no-console': 'off' },
}
```
Base `'no-console': 'warn'` lives at `eslint.config.mjs:29` — the scoped block overrides it for those node files only. (Luna already blocks console via its own `apps/luna` eslint config; this is a bp.io-scoped Track-B item, not luna.)

**Worktrees ignore** — extend the existing `ignores` array (`eslint.config.mjs:53–65`) with `'**/.claude/**'` (RESEARCH Pitfall 6). Current array:
```js
ignores: [
  '**/*.js', '**/*.mjs', '**/*.cjs',
  '**/node_modules/**', '**/.turbo/**', '**/.next/**',
  '**/.velite/**', '**/.velite-fixture/**',
  '**/public/**', '**/dist/**', '.trash/**',
  // ADD: '**/.claude/**'
],
```

---

### `package.json` (root) — `format:check` script + CI step (Track B, config)

**Analog — luna's `format:check`** (`apps/luna/package.json:14`): `"format:check": "prettier --check ."` and root's existing `format` (`package.json:17`): `"format": "prettier --write \"**/*.{ts,tsx,md}\""`.
**Add root script** mirroring the existing glob: `"format:check": "prettier --check \"**/*.{ts,tsx,md}\""` (same glob as `format` so `.prettierignore` `**/*.artifact.md` protection applies — verified `.prettierignore:5`).

**Analog — CI lint steps** (`.github/workflows/ci.yml:38–41`): `- run: pnpm lint` / `- run: pnpm lint:content` etc. The `format:check` gate slots in as a sibling `- run: pnpm format:check` in the existing `ci` job's step list (Track B — repo-wide, 299-file normalization first via `pnpm format`).

## Shared Patterns

### CI toolchain bootstrap
**Source:** `.github/workflows/ci.yml:17–35`
**Apply to:** the new `luna-tests` job (and any future job)
```yaml
- uses: actions/checkout@v4
  with: { fetch-depth: 0 }
- uses: pnpm/action-setup@v4
- uses: actions/setup-node@v4
  with:
    node-version-file: '.tool-versions'
    cache: 'pnpm'
- run: pnpm install --frozen-lockfile
```
Node/pnpm versions come from `.tool-versions` — never hardcode versions in the workflow (matches CLAUDE.md pin convention).

### Same-major `pnpm.overrides` convention
**Source:** `package.json:53–65`
**Apply to:** all Phase-34 vuln overrides
Range-key → same-major target. Every existing entry (`postcss@<8.5.10` → `8.5.10`, `ajv@>=8.0.0 <8.18.0` → `8.18.0`) stays within the consumer's expected major. New entries must not cross a major (RESEARCH Anti-Pattern "bumping across a major").

### `.env.test` env-var contract
**Source:** `apps/luna/lib/env.ts:8–49` (`createEnv` server + client schema)
**Apply to:** the CI env-file generation step
Required (non-optional) vars the generated file MUST satisfy, with their Zod constraints:
```
DATABASE_URL              z.url()               postgresql://postgres:postgres@localhost:5432/luna
DIRECT_URL                z.url()               postgresql://postgres:postgres@localhost:5432/luna
AUTH_SECRET               z.string().min(32)    (>=32-char dummy)
STRIPE_SECRET_KEY         .startsWith('sk_')    sk_test_dummy
RESEND_API_KEY            .startsWith('re_')    re_dummy
FROM_EMAIL                z.email()             test@example.com
UPSTASH_REDIS_REST_URL    z.url()               https://example.com
UPSTASH_REDIS_REST_TOKEN  z.string().min(20)    (>=20-char dummy)
NEXT_PUBLIC_APP_URL       z.url() (client)      http://localhost:3333
```
`LOG_LEVEL`/`LOG_PRETTY` have defaults; Stripe/Resend/Upstash clients are mocked at the boundary in `setup.ts`, so dummy-valid values suffice. `env.ts` validates at module load and throws `Invalid environment variables — …` if any fail (RESEARCH Pitfall 3).

## No Analog Found

Files/sub-patterns with no close match in the codebase (planner should use RESEARCH.md patterns instead):

| Item | Role | Data Flow | Reason |
|------|------|-----------|--------|
| GHA `services:` postgres block | config (CI infra) | event-driven | **No workflow in `.github/workflows/` uses `services:`** (verified: ci.yml, ai-triage.yml, codeql-analysis.yml — none). Closest mirror is `apps/luna/docker-compose.yml` (Docker, not GHA). Use RESEARCH.md Code Examples lines 198–210. |
| CI `.env.test` generation step | config (env) | file-I/O | **No workflow generates env files.** `ai-triage.yml` only injects secrets via `env:`; nothing writes a dotenv file. Use RESEARCH.md Pattern 1 + Code Examples lines 218–231 (`cat > .env.test <<'EOF' … EOF`). File is gitignored (`apps/luna/.gitignore:19`) — cannot commit. |
| `prisma generate` CI step | build (codegen) | transform | No existing job runs Prisma codegen (luna is excluded everywhere; other apps have no Prisma). `pnpm --filter Luna exec prisma generate` — RESEARCH Pitfall 1. |

## Metadata

**Analog search scope:** `.github/workflows/` (3 files), root `package.json`, `apps/luna/package.json`, `apps/luna/lib/env.ts`, `apps/luna/docker-compose.yml`, `apps/luna/.gitignore`, `eslint.config.mjs`, `.prettierignore`, `turbo.json`
**Files scanned:** 10
**Key negative finding:** zero existing GitHub Actions jobs use `services:` or generate env files — the Postgres + `.env.test` + `prisma generate` triad is net-new CI machinery with only the local `docker-compose.yml` as a shape reference.
**Pattern extraction date:** 2026-07-08
