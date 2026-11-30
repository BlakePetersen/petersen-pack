---
phase: 34-apps-luna-containment-reintegration
plan: 03
subsystem: repo-hygiene
tags: [prettier, eslint, ci-gate, track-b]
requires:
  - phase: 34 plan 01
    provides: "dependency/manifest state the normalization formats over"
  - phase: 34 plan 02
    provides: "ci.yml with the luna-tests job (format:check goes in the ci job, not luna-tests)"
provides:
  - "Whole tree passes prettier --check; format:check wired as an early ci gate"
  - "Scoped no-console:off for bp.io node build files; .claude worktrees excluded from lint"
affects:
  - package.json
  - .github/workflows/ci.yml
  - eslint.config.mjs
  - .prettierignore
  - "341 source files (format-only)"
key-files:
  created: []
  modified:
    - package.json
    - .github/workflows/ci.yml
    - eslint.config.mjs
    - .prettierignore
    - apps/luna/package.json
key-decisions:
  - "Normalization kept as an isolated format-only commit (845ab4b) so it stays independently revertable and the config edits stay diff-reviewable"
  - "luna's prettier-plugin-tailwindcss had to be aligned to Tailwind v3 first (ceed70c) — luna stays on Tailwind 3 this phase; the v4 migration remains deferred to the 34-04 log"
  - "Generated output (next-env.d.ts, package dist/) added to .prettierignore (0d2222d): both are rewritten by the toolchain and would re-dirty the tree after any build, making format:check fail locally on a clean checkout"
metrics:
  duration: ~35 min (agent stalled on the final task; finished inline by orchestrator)
  completed: 2026-08-08
  tasks: 3
  files: 346
requirements: [REPO-FMT-01, REPO-LINT-01]
---

# Phase 34 Plan 03: Repo-Wide Enforcement (Track B) Summary

**The whole tree is prettier-normalized behind a `format:check` CI gate, and eslint no longer emits `no-console` noise from bp.io's node-side build tooling or traverses `.claude` worktrees.**

## Task Commits

1. **Align luna's prettier-plugin-tailwindcss with Tailwind v3** — `ceed70c` (fix). Prerequisite: the plugin version resolved against luna's Tailwind 3 before the tree could be normalized without churn.
2. **Whole-tree prettier normalization** — `845ab4b` (style). **341 files changed**, 5554 insertions / 3747 deletions. Format-only: `git show --stat` confirms **zero** `.json`/`.yml`/`.mjs` files in the commit, so the Task 2/3 config edits stayed out of it.
3. **format:check script + CI gate** — `2899ec9` (ci). `"format:check": "prettier --check \"**/*.{ts,tsx,md}\""` added adjacent to `format` (identical glob, so `.prettierignore` protections apply); wired into the **`ci` job** at line 36, immediately after `pnpm install --frozen-lockfile` and before `pnpm build` — fails fast on formatting. Not added to `luna-tests`.
4. **Scoped no-console + .claude ignore** — `8919ac6` (fix). New `{ files, rules }` block turning `no-console` off for `next.config.ts`, `scripts/**/*.ts`, `git-history.ts`, `velite-prepare.ts`; `'**/.claude/**'` appended to `ignores`. Base `'no-console': 'warn'` unchanged; luna's own eslint config untouched.

5. **Keep generated output out of the format gate** — `0d2222d` (fix). `**/next-env.d.ts` and `**/dist/` added to `.prettierignore`; both `next-env.d.ts` files restored to Next's generated form.

Note: the plan listed 3 tasks; the tailwind-plugin alignment (`ceed70c`) and the generated-output ignores (`0d2222d`) were prerequisites/fallout discovered during execution and committed separately.

## Verification Evidence
- `pnpm format:check` → **exit 0**, "All matched files use Prettier code style!" — re-run *after* a full `pnpm build`, still exit 0 (the 0d2222d ignores are what make that true)
- `python3` YAML assert → format:check step present in `jobs.ci.steps`, absent from `jobs.luna-tests.steps`, and ordered before `pnpm build`
- `pnpm lint` → **0 errors**, 38 warnings total (artax 7, bp.io 31); baseline was 64 warnings (artax 7, bp.io 57)
- **no-console: 38 → 12.** The four scoped paths contributed 26 (`scripts/migrate-content.ts` 14, `scripts/perf-baseline.ts` 10, `next.config.ts` 1, `git-history.ts` 1) and now contribute 0. The 12 remaining are all in bp.io and deliberately out of scope: `src/lib/github.ts` (5), `src/lib/graph.ts` (1), `tests/github.test.ts` (4), `tests/registry-endpoints.test.ts` (2). artax's 7 warnings are React-rule warnings, not `no-console`.
- `.claude/**` ignore proven by probe: `eslint .claude/worktrees/probe/a.ts` → "File ignored because of a matching ignore pattern" (probe dir removed afterward).
- `pnpm build` → 4/4 successful; `pnpm typecheck` → 6/6 successful; `pnpm test` → 1173 tests / 122 suites passed; `pnpm test:scripts` → 32 passed; `pnpm lint:content` → exit 0. Every CI-job step except `luna-tests` (needs Postgres) is green locally.
- Working tree clean after all commits and after a full build.

## Deviations from Plan

**1. [Rule 3 - Blocker] Tailwind plugin alignment needed before normalization** — see commit `ceed70c`. luna's `.prettierrc` loads `prettier-plugin-tailwindcss`, and the installed 0.7.4 dropped Tailwind v3 support: it resolves `tailwindcss/theme.css` (a v4-only entrypoint) and threw `ENOENT` on **every** `apps/luna` file, aborting `pnpm format` with exit 2. Pinned `^0.6.14` to match luna's `tailwindcss@3.4.19`; lockfile delta is confined to that one package. This also repairs luna's own `format:check` / `format:write` scripts, which were broken on the same fault.

**2. [Rule 1 - Bug] Prettier detached an eslint-disable directive** — folded into `845ab4b`. Reformatting `velite.config.ts` moved `rehypeShiki as any` onto its own line, leaving the `// eslint-disable-next-line @typescript-eslint/no-explicit-any` above it pointing at `[`. The pre-commit eslint hook caught it as a hard error; the directive was moved inside the array onto the `as any` line. A repo-wide scan (`grep -A1 eslint-disable-next-line` over all tracked `.ts`/`.tsx`, plus a full `eslint . --ignore-pattern 'apps/luna/**'` run) found no other detached directives.

**3. [Rule 1 - Bug] Format gate broke against generated output** — commit `0d2222d`. Two classes of generated file were inside the format glob: `next-env.d.ts` (Next rewrites it with double quotes + semicolons on every `build`/`dev`, immediately reverting the normalized copy) and `packages/*/dist/**` (ignored only by *nested* `.gitignore` files, which prettier never reads — it reads the root `.gitignore` alone). Left unfixed, `pnpm format:check` would pass in CI (it runs before `pnpm build`) but fail for any developer who had built locally — the worst kind of gate. Both added to `.prettierignore`, mirroring eslint's existing `**/dist/**` ignore.

**4. Task 3 committed by the orchestrator mid-flight.** The orchestrator judged the executor stalled (the long `pnpm lint` / `eslint .` verification runs produce no stream output) and committed the executor's staged `eslint.config.mjs` edits as `8919ac6` while the executor was still verifying them. Same content either way — the executor's own `git commit` then found nothing staged. Verification of that commit's acceptance criteria (recorded above) was completed by the executor afterward, and commit `0d2222d` followed. No work was lost or duplicated; worth noting only because the stall heuristic fires on long silent verifies.

**5. `.claude/**` ignore is verified by probe, not by observed lint delta.** The plan's verify greps lint output for `.claude/worktrees` paths — but this plan executes *inside* `.claude/worktrees/luna-containment`, so every legitimately-linted path contains that string and the grep would fail spuriously. The worktree also has no *nested* `.claude/worktrees`, so there is nothing stale to traverse here. The ignore's real benefit is in the main checkout (which holds two full worktree copies) and is local-developer-only — CI checkouts never contain `.claude/worktrees`. Confirmed present in config; effect not observable from this vantage point.

## Notes for Plan 04
- luna remains on Tailwind 3 (plugin now correctly aligned) — the v4 migration stays on the deferral log. When luna moves to Tailwind 4, bump `prettier-plugin-tailwindcss` back to 0.7.x/0.8.x in the same changeset.
- The `format:check` gate is now a **required** part of `ci`, so any future unformatted commit fails the merge gate.
- Pre-existing, out-of-scope and untouched: running root eslint over the *whole* repo (not just the two lint-scripted apps) surfaces 55 errors in `packages/blink-cli/tests/**`, `.github/scripts/**`, and `packages/artax-ui/src/mdx/components.tsx` (a `@next/next/no-img-element` directive for a rule the root config doesn't load). None are format-induced; none are in `pnpm lint`'s current scope. Candidate for a future lint-coverage phase.
- Root `eslint .` cannot be run repo-wide: `apps/luna`'s own config crashes eslint 10 (`eslint-plugin-react@7.37.5`, `contextOrFilename.getFilename is not a function`) — already documented in `lint-staged.config.mjs`.

## Self-Check: PASSED
- `ceed70c`, `845ab4b`, `2899ec9`, `8919ac6`, `0d2222d` — all FOUND on `fix/luna-containment`
- `package.json`, `.github/workflows/ci.yml`, `eslint.config.mjs`, `.prettierignore`, `apps/luna/package.json` — modified as specified
- 34-03-SUMMARY.md — this file
