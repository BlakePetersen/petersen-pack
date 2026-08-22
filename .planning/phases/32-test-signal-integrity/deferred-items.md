# Phase 32 — Deferred Items

Out-of-scope discoveries logged during execution. Not fixed.

## From 32-01

### D1. `pnpm velite` silently drops invalid documents and exits 0 — **RESOLVED (`caea8d79`)**

**Found during:** Task 1 RED check.
**Detail:** `apps/blakepetersen.io` defines `"velite": "velite build"` with no `--strict`.
With a schema violation in content (`voice: "author-note"` instead of an array),
`velite build` printed nothing to a piped stream, **omitted the failing document
from `.velite/skills.json` entirely** (5 entries instead of 6), and exited 0.
`pnpm build` therefore ships a site missing that content without failing.

**Why deferred:** the fix is `apps/blakepetersen.io/package.json`, which is not in
32-01's `files_modified` and was in flight from sibling plans. 32-01 mitigated the
*test* path only (the test invokes `pnpm velite --strict`); the *build* path is
still permissive.

**Suggested fix:** change the `velite` script to `velite build --strict`, then
confirm `pnpm build` still passes.

**Resolution (2026-08-21, `caea8d79`):** applied. `apps/blakepetersen.io`'s
`velite` script is now `velite build --strict`. Verified `velite --strict`
exits 0 against current content, and the full `pnpm build` sweep passes.

### D2. git stderr leaks into test output from `velite-prepare-versioning.test.ts`

**Found during:** Task 2 verification.
**Detail:** running the bp.io suite emits
`fatal: /var/folders/.../velite-prepare-test-XXXX/multi.json ... is outside repository`
— `deriveCalVer` shells out to git against an OS tmpdir fixture. Pre-existing;
violates the pristine-test-output rule.

**Why deferred:** originates in `tests/velite-prepare-versioning.test.ts`, not a
32-01 file, and predates this phase.

**Suggested fix:** capture/assert the expected git failure in the fixture harness,
or init a throwaway git repo in the tmpdir.
