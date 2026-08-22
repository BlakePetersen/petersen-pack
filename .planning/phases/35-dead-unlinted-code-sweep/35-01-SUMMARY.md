---
phase: 35-dead-unlinted-code-sweep
plan: 01
subsystem: lint-coverage / design-system
tags: [eslint, turbo, artax-ui, sweep]
provides:
  - "turbo lint now reaches artax-ui, blink-registry, and @blink/cli"
  - "the import-x/no-cycle block scoped to artax-ui actually executes"
  - "artax-ui lints with zero problems"
affects: [packages/artax-ui, packages/blink-registry, packages/blink-cli]
key-decisions:
  - "Braced the literal `// ` text nodes instead of converting them to JSX comments — the plan's suggested fix would have deleted rendered UI"
metrics:
  completed: 2026-08-21
  tasks: 3
requirements: [SWEEP-01, SWEEP-02, SWEEP-03]
---

# Phase 35 Plan 01: Lint the Shared Packages Summary

**`turbo run lint` silently skipped every shared package because none exposed a `lint` script — so the `import-x/no-cycle` rule written specifically for `packages/artax-ui/src/**` had never executed once.**

## Task 1 — three lint scripts (`ad0ccc82`)

`"lint": "eslint ."` added to artax-ui, blink-registry, and @blink/cli. turbo's `lint: {}` task auto-discovers by script name, so `turbo.json` needed no edit — confirmed with `turbo run lint --dry`, which now lists all three `#lint` tasks. `packages/tsconfig` gets no script: it has no TypeScript source.

## Task 2 — mdx component map (`72fc5da2`)

- **E1**, the only error: a `// eslint-disable-next-line @next/next/no-img-element` directive for a rule the flat config never registers. The directive *was* the error. Deleted.
- **W3**: `@eslint-react/jsx-no-comment-textnodes` on `<span className="text-muted-foreground">// </span>`.
- **W4/W5**: two `Children.toArray` calls, both load-bearing — one flattens fragments so the Shiki-generated `<code>` child is findable, the other normalizes nested children for raw-text extraction. Scoped disables with those reasons rather than a refactor of the MDX-map spine.

## Task 3 — card + modal (`52cdafce`)

`card.tsx` carries the same rendered `// ` motif; same fix. `modal.tsx`'s `setMounted(true)` inside an effect is the deliberate SSR hydration gate (decisions 24.1-03, 26-01) with regression tests behind it — scoped disable carrying that rationale, no refactor, per the plan.

## Deviations from Plan
1. **The plan's fix for the comment-textnode warnings would have deleted rendered content.** It said "convert it to `{/* ... */}` or move it out of JSX children" — but that `// ` is *visible design content*, a code-comment motif in Card and the MDX `h2`, not a stray JS comment. Wrapped as `{'// '}` instead: rule satisfied, rendering byte-identical.
2. **Two-line disable comments do not work.** The first attempt put the rationale on a second comment line, which made `eslint-disable-next-line` point at the comment rather than the code — eslint then reported both an unused directive *and* the original warning. Rationale moved onto the directive line.
3. **`card.tsx` lives at `molecules/card/card.tsx`,** not the `molecules/card.tsx` the plan named.
4. **Two test-file warnings not in the plan's inventory** (`mdx.test.ts` unused `key`, `theme-provider.test.tsx` `use`-prefix on the next-themes mock) were also cleared (`b81b7a5c`) — SWEEP-03 asks for every warning triaged, and the plan's inventory had been taken over `src/` only.
5. **`pnpm --filter artax-ui build` is not a valid check** — artax-ui has no build script; it is consumed as source. Verified with `pnpm --filter artax-ui test` instead: 317 tests pass.

## Verification Evidence
- `pnpm turbo run lint --dry` → `@blink/cli#lint`, `artax-ui#lint`, `blink-registry#lint`
- `pnpm --filter artax-ui exec eslint .` → **0 problems**
- `pnpm --filter artax-ui test` → 27 suites / 317 tests pass
