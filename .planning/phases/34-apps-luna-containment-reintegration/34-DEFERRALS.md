# Phase 34 — Deferral Log

> Containment's contract is that the `apps/luna` CI exemption is **shrinking and documented**, not silently narrowed. Every breaking migration this phase deliberately did NOT take is recorded here with its rationale and a named follow-up destination, so a future full reintegration is a scoped decision rather than a rediscovery.

**Phase 34 shipped:** vuln drain (high-severity `pnpm audit` 10 → 0), safe same-major toolchain drift closure, an advisory `luna-tests` CI job, and repo-wide format/lint enforcement.
**Phase 34 explicitly did NOT ship:** everything below.

---

## 1. Tailwind CSS 3.4 → 4.x

| | |
|---|---|
| **Current** | `tailwindcss@^3.4.18` (luna) |
| **Latest** | `4.3.2` |
| **Rest of repo** | v4 (bp.io, artax, artax-ui) |
| **Follow-up** | New backlog item → future **Luna Full Reintegration** phase |

**Why deferred:** v4 replaces the JS config with a CSS-first `@theme` directive and swaps the PostCSS plugin (`tailwindcss` → `@tailwindcss/postcss`). The blast radius is luna's entire stylesheet surface, not a dependency bump. It cannot be verified without the full app rendering, which needs a live database.

**Note:** Plan 03 aligned luna's `prettier-plugin-tailwindcss` to v3 so class-order formatting is correct *against the version luna actually runs*. That alignment must be revisited as part of the v4 migration, not before.

---

## 2. Stripe 19 → 22

| | |
|---|---|
| **Current** | `stripe@^19.3.1` |
| **Latest** | `22.3.0` (three majors ahead) |
| **Follow-up** | New backlog item → future **Luna Full Reintegration** phase |

**Why deferred:** Three major versions carry `apiVersion` pin changes plus type and parameter renames across call sites. Payment code is the worst possible place for an unverified bump.

**Open risk (Assumption A1, unverified):** Plan 01 did not bump Stripe, so luna's call-site compatibility with any newer major remains **unknown** — not "known safe." The migration must begin with a call-site audit (`lib/stripe*`, checkout/webhook handlers), not with the version bump.

---

## 3. `@react-email/components` — deprecated

| | |
|---|---|
| **Current** | `@react-email/components@^1.0.1` |
| **Status** | **Deprecated at every published version**, including latest `1.0.12` ("no longer supported") |
| **Follow-up** | New backlog item — *design* decision, not a version bump |

**Why deferred:** There is no version to upgrade *to*. Replacing it means choosing a new email-rendering approach for luna's `lib/email-templates/`, which is a design decision outside containment scope.

**This is the deferral with real decay risk** — an unmaintained package receives no security patches. It should be the first item pulled off this log.

---

## 4. TypeScript 5.5 → 6.x

| | |
|---|---|
| **Current** | `typescript@^5.5.3` (luna) |
| **Root** | `6.0.2` |
| **Latest** | `7.0.2` |
| **Follow-up** | Future **Luna Full Reintegration** phase — pair with making luna's `type-check` a gated CI step |

**Why deferred:** The phase's do-list marked this a gated stretch, not a commitment. TS majors surface new type errors, and luna's `type-check` **is not yet gated in CI** (Assumption A4) — so a bump could introduce errors nothing would catch. Sequence matters: gate `type-check` first, then bump.

---

## 5. lucide-react 0.554 → 1.x *(attempted and reverted)*

| | |
|---|---|
| **Current** | `lucide-react@^0.554.0` |
| **Latest** | `1.23.0` (artax-ui already on 1.x) |
| **Follow-up** | New backlog item — small, self-contained; good first candidate |

**Why deferred:** Plan 01 attempted this bump under its gate and **reverted it**. lucide-react 1.x removed the `Instagram` brand icon, which `components/luna/Header.tsx:9` imports — the single type-check error produced by the bump. Per the plan's gate, only the lucide bump was reverted; every other drift closure held.

**What the migration needs:** a replacement for the removed brand icon (inline SVG or another icon source), then the bump. Genuinely small — it just isn't free.

---

## 6. `luna-tests`: advisory → required check

**Current state:** the `luna-tests` job added in Plan 02 runs on every PR but is **advisory** — the `ci` check remains the sole merge gate.

**Why advisory first:** this is the repo's first CI job using a `services:` container, in-job env generation, and an explicit `prisma generate`. The local green baseline that would have justified making it required immediately **could not be established** — there is no Docker daemon or local Postgres on this machine (see `34-02-SUMMARY.md`). Its first real execution is the Phase 34 PR itself.

**Promotion path (human action — GitHub branch-protection settings):**
1. Observe `luna-tests` green across a few real PRs — enough to distinguish genuine stability from a single lucky run.
2. In GitHub → Settings → Branches → branch protection for `main`, add `luna-tests` to the **required** status checks.
3. Once required, luna's auth / CSRF / rate-limit / audit-wrapper suite becomes a true merge gate, and the containment exemption shrinks again.

This is deliberately a human step: it depends on post-merge observations across PRs that no single phase execution can make, and it changes merge-blocking behavior for everyone on the repo.

---

## 7. luna migration chain cannot apply to a fresh database — **BLOCKS luna-tests**

**Discovered:** 2026-08-08, by the `luna-tests` job's first real execution on PR #141. Blake decision: merge and file (2026-08-08).

**Symptom:** `prisma migrate deploy` fails on migration 1 of 18.

```
Applying migration `20250101000000_enable_rls_all_tables`
Error: P3018 · Database error code: 42P01
ERROR: relation "Inquiry" does not exist
```

**Root cause:** the two RLS migrations are timestamped `20250101000000_enable_rls_all_tables` and `20250101000001_add_deny_all_policies`. Prisma applies migrations in lexical order, so those two sort **before** `20251113051824_baseline_with_contracts` — the migration that actually runs `CREATE TABLE "Inquiry"` and the rest of the schema. The RLS migrations therefore try to `ALTER TABLE` tables that do not exist yet.

The backdated timestamps look deliberate: someone authored the RLS migrations against an already-populated database and dated them early so they'd read as foundational. That works when applied to a live DB whose tables already exist, but it permanently breaks provisioning from zero.

**Impact:**
- **Production is likely unaffected** — those migrations were almost certainly applied to an existing database, or marked applied via `migrate resolve`.
- **Broken:** disaster recovery, standing up a new staging environment, onboarding a developer's local DB, and — immediately — the `luna-tests` CI job, which provisions a fresh Postgres every run.
- **`luna-tests` will stay red until this is fixed, and runs zero tests.** The 20-file auth / CSRF / rate-limit / audit-wrapper suite never executes; the job dies before `vitest` starts. Treat the red as *this* bug, not as suite failure — the suite's actual health is still unmeasured.

**Why this was invisible until now:** luna has been `--filter=!Luna` in every workflow since commit f5fcb07, so no CI has ever provisioned luna from scratch. Advisory-first was the right call — a required check would have blocked this PR on an unrelated pre-existing defect.

**Follow-up:** new backlog item, ahead of the migrations in items 1–4 — it gates the value of the `luna-tests` job and therefore the advisory→required promotion in §6.

**Fix sketch (needs its own plan, not a drive-by):** renumber the RLS migrations to sort after the baseline, paired with a `prisma migrate resolve` plan for any live database that already has them recorded under the current names. The renumber alone would desync `_prisma_migrations` against production. An alternative worth weighing is provisioning the CI test DB via `prisma db push` so the suite can run before the history is repaired — deliberately not done here, since it routes around the defect rather than fixing it and would mask a real production-shaped gap.

---

## Containment boundary

Phase 34 delivered **containment**, not full reintegration. `apps/luna` remains gate-exempt from the main `ci` job (still `--filter=!Luna`); what changed is that its security-load-bearing test suite now runs on every PR, its transitive high-severity vulnerabilities are drained, and every remaining gap is written down here.

Full reintegration — luna's build, typecheck, and lint joining the `ci` gate — depends on items 1–4 above and belongs in its own phase.
