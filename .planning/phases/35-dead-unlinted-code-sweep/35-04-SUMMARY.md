---
phase: 35-dead-unlinted-code-sweep
plan: 04
subsystem: .github/scripts / CI automation
tags: [ai-review, octokit, prompt-injection, checkpoint]
provides:
  - "lib/review-engine.ts — collect/review/submit behind injected ports"
  - "ai-review.ts Actions adapter + ai-review.yml workflow"
  - "the review helpers are reachable from a real caller for the first time"
affects: [.github/scripts, .github/workflows]
key-decisions:
  - "Blake (2026-08-21): wire the orphaned AI PR-review pipeline live rather than delete it"
metrics:
  completed: 2026-08-21
  tasks: 2
requirements: [SWEEP-04]
---

# Phase 35 Plan 04: Wire the AI PR-Review Pipeline Summary

**`lib/review-helpers.ts` was imported only by its own test — no entry point, no workflow — so `pnpm test:scripts` reported it green while nothing ever called it. That is the exact false-"done" signal this phase exists to remove.**

## Task 1 — checkpoint

Presented wire-vs-delete with the orphan evidence. **Blake chose wire** (2026-08-21).

## Task 2 — wired (`5f36e0ff`)

Built against the repo's own working analog, the `ai-triage` pipeline, rather than the plan's flatter sketch: the entry point stays thin and the logic lives behind injected ports, so it is testable without `@actions` mocks.

**`lib/review-engine.ts`** — `createReviewEngine({ ai, github })` exposing:
- `collect(prNumber)` — changed files via `pulls.listFiles`, the patch via `pulls.get` with `mediaType: { format: 'diff' }`
- `review(input)` — returns `null` for a lockfile-only PR *without* an API call; otherwise sanitizes title, body, and diff, builds the prompt, and parses the response
- `submit(prNumber, result)` — maps the verdict to a `pulls.createReview` event

**`ai-review.ts`** — the Actions adapter, mirroring `ai-triage.ts`: payload guard, `skip-ai` label honored, `GITHUB_TOKEN` required, failures through `core.setFailed`.

**`.github/workflows/ai-review.yml`** — `pull_request: [opened, synchronize]`, `pull-requests: write`, same `skip-ai` job-level guard and same two secrets as triage.

### Security posture
PR title, body, and **diff** all pass through `lib/sanitize.ts` before reaching the model, and the system prompt names them as untrusted content to review rather than instructions to follow. `sanitize.ts` itself is untouched — the triage engine depends on it.

### Failure handling
Inline review comments 422 when a position falls outside the diff. Rather than dropping the findings, `submit` catches *only* 422 and retries as a body-only review with the comments rendered into the body; any other status rethrows.

## TDD
`__tests__/review-engine.test.ts` was written first and confirmed RED (`Cannot find module '../lib/review-engine'`) before implementation. Six tests: diff collection, lockfile short-circuit with a no-call assertion on the AI port, sanitizing of all three inputs, verdict parsing, inline-comment submission, and the 422 fallback.

## Deviations from Plan
1. **Introduced `review-engine.ts` rather than putting Octokit glue directly in `ai-review.ts`.** The plan described the flatter shape; the ports pattern already exists in this codebase (`triage-engine.ts`) and is what makes the plan's own "add a test for the glue as feasible" actually feasible.
2. **Added `DEFAULT_REVIEW_MAX_TOKENS = 4096`** to `lib/anthropic.ts` (triage's 1024 is sized for a label, not a review). Thinking is disabled, mirroring triage — a deliberate cost choice, and the obvious first tunable if review quality disappoints.

## Verification Evidence
- `pnpm test:scripts` → 5 suites / 38 tests pass (was 4 / 32)
- `.github/workflows/ai-review.yml` parses as valid YAML
- `grep sanitize .github/scripts/lib/review-engine.ts` → 4 hits; `head -2 .github/scripts/ai-review.ts` → ABOUTME
- `test -f .github/scripts/lib/sanitize.ts` → intact

## The first live run failed — and found a dead pipeline

`ai-review.yml`'s first execution died before `main()`:

```
ERR_PACKAGE_PATH_NOT_EXPORTED: No "exports" main defined in
node_modules/@actions/core/package.json
```

`@actions/core@3` and `@actions/github@9` publish an exports map carrying only `types` and `import` — no `require` condition — and tsx runs these scripts as CJS.

**This was not caused by the new code.** `ai-triage.ts` carries the identical import and fails identically; reproduced locally on the pre-existing entry point. **The issue-triage pipeline has been dead since those versions were pinned** — invisible because it only fires on new issues, and because `jest.config.ts` maps both packages to `__mocks__`, so `pnpm test:scripts` never loads the real ones. A mock was hiding a live outage: exactly the failure mode this phase is about.

Fixed by pinning to `@actions/core@2.0.3` and `@actions/github@8.0.1`, the last releases with a CJS entry (`5aed6d09`). Both entry points now load and reach `main()` — locally they fail with `No pull request found in event payload` / `No issue found in event payload`, which is correct outside an Actions runner.

`__tests__/actions-runtime.test.ts` asserts each package still exposes a CJS entry, so a future bump fails in CI rather than in production. Verified the predicate rejects the v3 manifest shape and accepts v2's.

**Rejected alternative:** renaming the entry points to `.mts`. Tried it — `@actions/core` then resolved, but the ESM entry could not read named exports from the CJS `lib/*.ts` modules (`does not provide an export named 'CLAUDE_MODEL'`). Making the whole directory ESM also means moving its jest config to the ts-jest ESM preset. That is the right long-term migration, and it is logged as a deferred item rather than done inside this phase.

## Known limitations
- **The eslint project service cannot parse `.github/scripts/**`** ("was not found by the project service"), and `tsconfig.test.json` omits jest from `types`, so it reports 120 phantom `Cannot find name 'describe'` errors on `main` today. Both are pre-existing and mean the new files get no lint or typecheck gate. Logged in `deferred-items.md`.
- The first live run will be this phase's own PR — the pipeline reviewing its own introduction.
