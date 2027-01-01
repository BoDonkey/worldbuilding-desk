# Road to Market — Master Work Plan

**Created:** 2026-08-01 · **Slimmed:** 2026-10-31 to open work; the full
earlier plan, board notes, and finished-slice detail are preserved verbatim in
[`archive/road-to-market-snapshot-2026-10-31.md`](archive/road-to-market-snapshot-2026-10-31.md).

This is the single active roadmap and slice plan. Older plans it absorbed
(`next-steps.md`, `ui-design-work-slices.md`, `fitness-a-work-slices.md`,
`product-health-audit.md`) are in `docs/archive/`.

## v1 Definition

**v1 is a paid desktop app: one-time purchase with a free trial, sold through
a merchant-of-record (Paddle or Creem, decision pending) plus a simple landing
page, preceded by a 4–8 week free beta with a small author cohort.**

Rationale: the app is local-first with BYOK AI providers (author-supplied API
keys or local Ollama), so there are near-zero server costs — the
Scrivener/Obsidian one-time-purchase model fits better than SaaS. A
merchant-of-record handles VAT/sales tax and license keys, keeping payments
work to two slices. The beta comes first because the top product risk —
whether the canon/trust path holds up on realistic multi-document projects —
is exactly what beta authors will exercise.

v1 must include: trustworthy lore→canon→assistant pipeline, the calm
writing-first shell, one coherent character experience centered in World
Bible, progressively disclosed optional mechanics, accessible dialogs/nav,
packaged installers for macOS and Windows (signed for macOS at paid
launch; Windows signing may follow, see 5.2), auto-update, storage
schema versioning, first-run onboarding with a sample project, trial/license
gate, a help/docs baseline, and — added 2026-08-29 — the derived story
dashboard and the writing coach described below, and — added 2026-09-26 —
the character lab, and — added 2026-10-03 — optional password-protected
project vaults, and — added 2026-11-07 — separate per-project switches for
AI coaching and AI prose, both off by default, and author-editable AI
actions in the selection menu (5.18, 5.19), and — added 2026-11-22 — a
Corkboard planning chat whose outline changes are proposals the author
accepts (4.85, 4.86).

**Privacy promise.** Project data and manuscripts are stored locally.
SagaSpine does not send diagnostic telemetry and does not use author
writing to train AI. Text leaves the computer only when the author explicitly
invokes a hosted provider they configured; Ollama remains on-device only when
the endpoint is loopback and the selected model is verified local rather than
an Ollama cloud model. Hosted-provider setup and every author-facing AI
surface must explain that boundary accurately rather than claiming that every
Ollama or configured workflow is fully offline.

Explicitly **post-v1**: AI item-authoring slices beyond the manual
description-first path, ruleset-domain adapters, app-wide search expansion,
Scratchpad organization, other *authored* Corkboard expansion (the *derived*
dashboard panels of 4.19, the 4.85/4.86 planning chat, and moving beats
between cards, 4.109, and outline import, 4.111, and 4.116–4.120, are v1), executable ruleset generation, carry
weight/encumbrance, nonfiction product work, persona/game-engine ecosystems
beyond the character lab,
Zod 4 migration, and the craft library beyond tranche 1 (which continues as a
parallel content track rather than a release gate).

The v1 scope changes (2026-08-29 writing coach and story dashboard,
2026-09-26 character lab and encrypted backups, 2026-10-03 project vaults)
and the writing-coach direction are recorded in the archived snapshot; all of
that work has landed.

## Working Rules

- Prefer narrow slices that complete an author workflow; keep AI
  author-invoked, proposal-oriented, review-gated (see `docs/domain-model.md`).
- Behavior-preserving refactors stay behavior-preserving; run the local
  checks for that step before commit (see policy below).
- Update `PROJECT_STATUS.md` when application truth changes; update this file
  when priority or remaining work changes. Keep finished-slice detail out of
  this file: the board row keeps the commit, and longer notes go to
  `docs/archive/`.
- Trust dogfooding (1.1) is the checkpoint before beta. Phase 5 slices run
  only as author-approved exceptions to that gate, recorded on the board
  (5.1, 5.2, 5.3, 5.8, 5.18, 5.19, and the Phase 3 refactor 3.32 so far).
  The A–F trust run resumes on one fresh stable build before 6.1;
  release-blocking trust or data-loss findings come first.

### Verification policy

Local runs stay small, and CI does the full run (author decision, 2026-12-28):

| When | What runs locally |
|---|---|
| Docs-only commit | Tooling checks |
| Code commit | Tooling checks, lint, and the unit tests for what changed |
| Slice finished | All unit tests, both builds, and only the browser specs for that feature, one spec at a time |
| Pull request | Nothing more; CI runs the browser specs its plan selects |
| Before a release | The packaged Mac app test, because CI does not cover macOS |

The full browser suite runs locally only when the author asks. When CI fails,
rerun only the failed spec, once, and report both results. Some problems will
therefore show up in CI after a push instead of before it.

Tooling checks:

```bash
node --test scripts/ci/*.test.mjs
pnpm check:file-sizes
pnpm check:code-tour
```

Lint, all unit tests, and builds:

```bash
pnpm lint                      # 0 errors; existing ConsumableEffectEditor dependency warning
pnpm test                      # all web, rules-engine, rules-ui, and desktop unit tests
pnpm --filter web build
pnpm --filter desktop build
```

In a slice's **Verify** line, "fast battery" means these four commands and
"full tier" means full browser coverage in CI. Neither asks for a full browser
run locally, and neither is needed on every commit.

One browser spec, against a running dev server:

```bash
pnpm --filter web e2e:run --config retries=0 --spec 'cypress/e2e/<name>.cy.ts'
```

CI's browser coverage is selected by `scripts/ci/detect.mjs` and its tested policy
in `scripts/ci/plan.mjs`. Preview the plan, including uncommitted files,
with `CI_BASE_SHA=origin/main node scripts/ci/detect.mjs`:

- **Documentation and known tooling:** root README, PROJECT_STATUS, AGENTS,
  Markdown under `docs/`, the size-check script/baseline, and the code-tour
  check need only the
  tooling checks. They do not require application tests on their own.
- **Unit-only changes:** no browser tests are required.
- **Focused UI:** the explicit Settings, Source Notes, Corkboard, and Projects
  styling mappings select their downstream browser specs.
- **Full coverage:** persistence, canon/state, IPC, shared services, hooks,
  routes, dependencies, packages, shared/global styling, CI policy, broad
  refactors, and unmapped paths select every browser spec, in CI.
- **Release validation:** request full fresh coverage with Web CI's manual
  dispatch, or the `ci:full` PR label. Both bypass reuse. Keep packaged desktop
  validation and the relevant manual smoke procedures in `docs/smoke-tests.md`.
- **Packaged desktop app:** every application change also runs the `Desktop
  E2E` job, the Playwright Electron suite in `apps/desktop/e2e` against the
  unsigned `electron-builder --dir` app on Windows. CI does not test macOS
  (5.21), so the local run is the only macOS check: `pnpm
  package:desktop:dir` then `E2E_APP=packaged pnpm --filter desktop e2e`. Run
  it on a Mac before each release.

Web CI always publishes check results rather than skipping the entire
workflow by path. The dependency audit runs first, and every other application
check waits for it. Full/focused browser selections run in up to five disjoint
parallel groups, without automatic retries, balanced by the typical times in
`scripts/ci/spec-durations.json`. A spec missing from that file still runs. The existing `cypress-smoke`
check is an aggregate gate: failed planning, tooling, dependency audit, fast
checks, or any selected browser group makes it fail; an unexpectedly skipped
selected job cannot pass the gate.

PR coverage uses the cumulative diff against its target, not only the latest
commit. Documentation follow-ups to a code PR may reuse successful tests only
for an identical checked-out application/test/dependency/CI tree and coverage
selection. That fingerprint includes base-branch changes and file modes. The
proof's workflow and the most recent preceding run for the same head
repository/branch must both have succeeded. Missing, expired, corrupt,
failed, cancelled, pending, or unavailable evidence causes fresh verification.
Production dependency advisories are audited again even when tests are reused.

Superseded runs are cancelled on the same PR. Web CI does not run on pushes to
`main` (5.21). A PR is tested merged with `main` as it was at its last push, so
if `main` has since gained related changes, update the branch before merging.
Before a release, start Web CI on `main` by hand for full coverage. Documentation-only close-out does not require waiting
for unrelated browser work: successful reuse or an intentional policy skip is
valid, but a missing/failed selected check is not. Do not claim a full browser
run when a result was reused or coverage was focused.

## Executing a Slice (instructions for agents)

1. **Claim it.** Set the slice to `WIP` on the status board below before
   starting. Respect the open dependencies: 1.1's
   fresh-build trust run before 6.1; 5.2's macOS signing and 5.7 before the
   paid launch (6.4); 5.9 before 6.4; 5.18 then 5.19 before 6.1; 4.85 then 4.86 before 6.1; 4.93 then 4.94 before 6.1; 4.95 then 4.96 and 4.97 before 6.1; 3.32
   after 5.19; 3.38 and 3.46 before 4.79; the 3.38–3.42 trust group
   before 6.1; Phase 6 strictly ordered. Finished
   slices' ordering is in the archived snapshot.
2. **Get the full prompt.** Slices marked _[prompt: archive/... § Slice N]_
   have complete, self-contained agent prompts in the archived plan. Use
   them, but apply these remaps — the archived docs predate the 2026-08-01
   consolidation:
   - Any instruction to update a status/execution table **in the archived
     plan itself** (including ui-design Slice 11's "append a status table"
     and fitness Slice 9's "update the execution-status table in this file")
     applies to **this file's status board instead**. Do not edit archived
     documents except to add an archive banner.
   - References to `docs/next-steps.md` → this file.
   - References to `docs/style-bible.md` or `docs/navigation-ia-decision.md`
     → `docs/product-blueprint.md`.
   - References to the lore/canon/state/item specs → `docs/domain-model.md`.
   - References to `docs/code-fitness-report-2026-08-01.md` →
     `docs/archive/code-fitness-report-2026-08-01.md`. New dated reports
     (fitness Slice 9 / 3.9) are written directly to `docs/archive/` and
     linked from the status board.
3. **Verify.** Run the **Slice finished** checks above and relevant manual
   smokes; report what ran, and the counts, in the commit message.
4. **Close out.** Mark the slice `Done <commit>` on the board. Update
   `PROJECT_STATUS.md` if application truth changed. Never round a partial
   result up to done — record the honest state in the board's note column.
   After pushing, check the selected `Web CI` tier, including the aggregate
   `cypress-smoke` result. If it is red, fix it before claiming the next slice,
   or record the failure in the note column. Local-only green is not done.
   CI disables automatic browser retries. A test that passes only after a
   manual retry is still a flake to fix, not a pass to ignore.

## Status Board

Update as slices land. Statuses: `—` not started, `Deferred` with the reason
and required revisit point, `WIP`, `Done <commit>`. A finished slice keeps
only its commit here; its verification counts, findings, and plan are in the
[archived snapshot](archive/road-to-market-snapshot-2026-10-31.md) (or, for slices finished later, in their commit
messages).

| # | Slice | Phase | Size | Status |
|---|---|---|---|---|
| 0.1 | Branch/worktree cleanup | 0 | XS | Done `51d1586` |
| 1.1 | Realistic-project trust dogfood | 1 | M | Deferred — author resumed on 2026-08-22–23, completed setup through A-4 and partial lore/canon/assistant review, then stopped on systemic fact-target corruption and an unsafe D4 custody answer; preserve the project/evidence and resume on a fresh post-fix build after the blocking 1.2 follow-ups; a dev-only **Load trust-dogfood fixture** action (Projects) and a one-page run sheet in the runbook now cut setup to review-first, ~3–4 hours |
| 1.2 | Fix trust-path failures found in 1.1 | 1 | M | Done `f8d3d2e` + `545655c` + `1f1d2d7` + `813fb9c` + `aba657a` + `d6a22ea` |
| 1.2a | Fact-target integrity + reversible acceptance | 1 | M | Done `ce427b9` |
| 1.2b | Temporal custody + conflicting-location grounding | 1 | M | Done `a92baa2` |
| 1.2c | Workspace scene continuity + Find | 1 | S | Done `8d299e3` |
| 1.2d | Lore intake/review clarity + matcher precision | 1 | M | Done `f86bd83` |
| 1.2e | State/replay dogfood journey | 1 | S | Done `d9cb7e3` |
| 1.3 | Calm-shell navigation validation | 1 | S | Done `530b59f` |
| 1.4 | Grounded project Q&A destination (was: conditional assistant route) | 1 | M | Done `a4c47ab` |
| 1.4a | Ask pending-proposal readiness | 1 | S | Done `a46e67a` |
| 1.4b | Assistant follow-up subjects + evidence-gate coverage | 1 | M | Done `cff28f4` |
| 1.5 | Shared AI proposal surface | 1 | M | Done `b1d0a2a` |
| 1.6 | Context and memory baseline + benchmark | 1 | M | Done `44a1dcc` |
| 2.1 | ConfirmDialog + InlineAlert components | 2 | S | Done `38db7df` |
| 2.2 | Migrate confirm/alert call sites | 2 | M | Done `9c278a3` + `ab14f63` |
| 2.3 | Inline field-level validation | 2 | S | Done `45a163f` |
| 2.4 | Theme CharacterStyle editor family | 2 | S | Done `6e0454a` |
| 2.5 | CompendiumRoute off inline styles | 2 | M | Done `83374f2` |
| 2.6 | CharacterSheetsRoute off inline styles | 2 | M | Done `effb82e` |
| 2.7 | Compendium sub-list search/filter | 2 | S | Done `b43aa19` |
| 2.8 | Primary nav / "More" badge visibility | 2 | S | Done `4cb43b9` |
| 2.9 | UI close-out audit | 2 | XS | Done `6c32b22` |
| 3.1 | WorkspaceRoute drawer/context extraction | 3 | M | Done `01eb811` |
| 3.2 | WorkspaceRoute to <2,000 lines | 3 | M | Done `ef14984` |
| 3.3 | WorldBibleRoute to <2,000 lines | 3 | M | Done `b041561` |
| 3.4 | CharacterSheetsRoute to <2,000 lines | 3 | S | Done `5f0560d` |
| 3.5 | ESLint 10 group upgrade | 3 | M | Done `70cdf21` |
| 3.6 | Vite 8 + plugin-react 6 | 3 | S | Done `df38e97` |
| 3.7 | Cypress 15 | 3 | S | Done `8867c2b` |
| 3.8 | TypeScript 7 | 3 | M | Done `8611539` |
| 3.9 | Dev-audit sweep + fitness close-out | 3 | S | Done `c8d7c78` |
| 3.10 | Move live state core into `rules-engine` (R1) | 3 | M | Done `90b64dd` |
| 3.11 | Rules-engine hygiene + typed rules (R2) | 3 | S | Done `3c93743` |
| 3.12a | Provider credential + endpoint hardening | 3 | M | Done `8e1df38` |
| 3.12b | Private-local AI classification | 3 | M | Done `29ec407` |
| 3.13 | Atomic canon acceptance | 3 | M | Done `0d7a54d` |
| 3.14 | Hotspot freeze + editor/workspace extraction | 3 | M | Done `9756578` |
| 3.15 | Dependency advisory sweep + CI audit gate | 3 | S | Done `b636915` |
| 3.16 | Split `useWorkspaceConsistency` by responsibility | 3 | M | Done `2a9aa0e` |
| 3.17 | Centralize assistant request policy | 3 | M | Done `aa500ea` |
| 3.17a | Project deletion integrity + retrieval upgrade repair | 3 | S | Done `ef332ac` |
| 3.18 | Lower the size freeze to 1,000 lines | 3 | XS | Done `e1a7964` |
| 3.18a | Change-aware CI + verification policy | 3 | S | Done `2ab0cb6` |
| 3.19 | Undefined theme token + hardcoded editor colors | 3 | XS | Done `dbbd86e` |
| 3.20 | Compendium form extraction | 3 | M | Done `972dd00` |
| 3.21 | Scene-roster mutation services | 3 | M | Done `7a8010c` |
| 3.21a | zod 4 advisory upgrade + debug-log cleanup | 3 | S | Done `04145d9` |
| 3.21b | Electron runtime + dev advisory sweep | 3 | S | Done `24fc435` |
| 3.22 | Characterization tests for untested domain modules | 3 | M | Done `4e8fec9` |
| 3.23a | One storage layer + import guard | 3 | M | Done `1ff729b` |
| 3.23b | Project-scoped IndexedDB indexes | 3 | M | Done `5c70ff9` |
| 3.23c | Browser-storage preferences + mechanics draft | 3 | S | Done `60ef863` |
| 3.24a | Backup import collision guard | 3 | S | Done `76cb95a` |
| 3.24b | Backup import id remapping | 3 | L | Done `8a73bf9` |
| 4.1 | Description-first manual item creation | 4 | S | Done `70fb72f` |
| 4.2 | Storage schema versioning + migrations | 4 | M | Done `965af19` |
| 4.3 | Internal package namespace rename | 4 | S | Done `1917611` |
| 4.4 | Character contract adoption (CX-1) | 4 | S | Done `c406b48` |
| 4.5 | Character identity links + classifier + resolver (CX-2) | 4 | M | Done `48e634a` |
| 4.6 | Backup + character-package completeness (CX-3) | 4 | M | Done `b7c4776` |
| 4.7 | Character intake convergence (CX-4) | 4 | M | Done `ede3504` |
| 4.8 | Character identity resolution queue (CX-5) | 4 | M | Done `74bee91` |
| 4.9 | Sheet + state identity rebinding (CX-6) | 4 | M | Done `e6f2596` |
| 4.10 | Character capability routing (CX-7) | 4 | S | Done `e3ac404` |
| 4.11 | Character identity dogfood addendum (CX-8) | 4 | M | Done `1fa4624` |
| 4.12 | Sectioned World Bible character experience (CX-9) | 4 | L | Done `569b88b` |
| 4.13 | Retire the separate Character Tools destination (CX-10a) | 4 | M | Done `0354b09` |
| 4.14 | Mechanics first-use journey and complexity audit | 4 | S | Done `5c09713` |
| 4.15 | Progressive mechanics experience | 4 | L | Done `f378a14` |
| 4.16 | Prose-proximate item and state authoring | 4 | L | Done `bf45420` |
| 4.16a | Stable item references + atomic orchestration | 4 | M | Done `70c9b6b` |
| 4.16b | In-workspace acquisition proposal | 4 | M | Done `6663bea` |
| 4.16c | Consumption effect authoring + prose integration | 4 | L | Done `bf45420` |
| 4.17 | Craft library retrieval infrastructure | 4 | M | Done `6296e42` |
| 4.18 | Craft library content — tranche 1 | 4 | M | Done `eeac6da` |
| 4.18a | Craft library content — tranche 2 (full corpus) | 4 | S | Done `658cb86` |
| 4.19 | Derived story dashboard | 4 | L | Done `e936852` |
| 4.20 | Writing coach experience | 4 | L | Done `4e1515c` |
| 4.21 | System negative-space records | 4 | S | Done `603c61f` |
| 4.22 | Progression continuity candidates | 4 | M | Done `1adaff0` |
| 4.23 | Continuity review regression corpus | 4 | S | Done `1763153` |
| 4.24 | Fact-anchored canon contradiction detection | 4 | M | Done `ffcd1bd` |
| 4.25 | Persisted, incremental project review | 4 | M | Done `d6e5ddd` |
| 4.26 | State-backed continuity checks | 4 | M | Done `bd255cd` |
| 4.27a | Sheet-free state: subjects in derivation, replay, and review | 4 | M | Done `925da03` — also fixed prose state suggestions for World Bible characters in every mode |
| 4.27b | Sheet-free state: Workspace capture, scene drawer, Continuity overview | 4 | M | Done `82f51db` — also fixed timeline lookup by World Bible id; dialog-under-drawer overlap split out as 4.84 |
| 4.28 | Manuscript-order validity for canon facts | 4 | M | Done `42c86de` |
| 4.29 | Portable Markdown/CSV export + Markdown-folder import | 4 | M | Done `7cd6895` |
| 4.30 | World Canvas — record, view mode, premise, lenses, questions (WC-1) | 4 | M | Done `f9f3e54` |
| 4.31 | World Canvas — bridges to Source Notes and World Bible (WC-2) | 4 | S | Done `53d7803` |
| 4.32 | World Canvas — derived return experience (WC-3) | 4 | S | Done `eb305e7` |
| 4.33 | World Canvas — author-invoked brainstorming (WC-4) | 4 | M | Done `6fd31ae` |
| 4.34 | World Canvas — purpose, Planning IA, guided focus, lens collapse (WC-5) | 4 | M | Done `47559cd` |
| 4.34a | World Canvas — repeatable lens sketches, Open Threads, and Core Idea bridges (WC-6) | 4 | L | Done `548469d` |
| 4.34b | World Canvas — Reference Palette foundation (WC-7) | 4 | M | Done `8428925` |
| 4.34c | World Canvas — craft-guided coaching (WC-8) | 4 | M | Done `7e486f2` |
| 4.35 | Corkboard scene links — shared link UI, quick-modal links, "Link current scene", stale links (CB-1) | 4 | S | Done `1087766` |
| 4.36 | Corkboard scene links — "Create linked scene" from both surfaces (CB-2) | 4 | S | Done `d4c5e78` |
| 4.37 | Corkboard scene links — chapter-card context line in Workspace (CB-3) | 4 | S | Done `35d99a4` |
| 4.38 | Model-assisted canon check (author-triggered, via 1.5) | 4 | M | Done `da6b584` |
| 4.39 | AI consultation budget model + point-of-use explanation | 4 | M | Done `ac84793` |
| 4.40 | Local model runs: no response cap, visible thinking, elapsed time, Stop | 4 | L | Done `1749c8f` |
| 4.41 | Hosted response limits as a cost ceiling (plan, then build) | 4 | M | Done `910b7a0` |
| 4.42 | Character voice contract (CL-1) | 4 | S | Done `b69a76f` |
| 4.43 | Talk to a character + reaction test (CL-2) | 4 | M | Done `1e9c79a` |
| 4.44 | Character scenes, 2–3 characters (CL-3) | 4 | M | Done `9b5e7b6` |
| 4.45 | Character from a rough description (CL-4) | 4 | M | Done `3a542cf` |
| 4.46 | Character snapshot service + shared stat card (SP-1) | 4 | S | Done `e9a7017` |
| 4.47 | Stat peek from the editor and command palette (SP-2) | 4 | M | Done `c94356f` |
| 4.48 | Pinned stat panel across writing and brainstorming (SP-3) | 4 | M | Done `f1b4831` |
| 4.49 | Local Ollama runs receive project and craft context | 4 | S | Done `003a2dc` |
| 4.50 | AI text provenance mark (AD-1) | 4 | M | Done `a6197d6` |
| 4.51 | AI text report (AD-2) | 4 | S | Done `1f80e78` |
| 4.52 | Opt-in AI scene drafts (AD-3) | 4 | M | Done `bf8eecb` |
| 4.53 | Model-assisted review items in the shared review model | 4 | M | Done `b7ae00c` |
| 4.54 | Document import structure fidelity | 4 | M | Done `e7bef24` |
| 4.55 | Import heading destinations | 4 | M | Done `0c6a6f9` |
| 4.56 | Multi-document import flow + category manager dialog | 4 | M | Done `8489786` |
| 4.57 | Source Note import fidelity + formatted display | 4 | M | Done `8da6811` |
| 4.58 | Source Note visual editor (Markdown-backed) | 4 | M | Done `d52065e` |
| 4.59 | Remembered Markdown source view for Source Notes | 4 | S | Done `51cf694` |
| 4.60 | Collapsible Source Notes intake panel | 4 | S | Done `3092929` |
| 4.61 | Multi-file Source Note import | 4 | M | Done `f3bfab5` |
| 4.62 | Character custom fields on Canon | 4 | S | Done `52a36ab` |
| 4.63 | Uncramped World Bible editing (Portable data → More, hide create panel while editing) | 4 | S | Done `7a4e486` |
| 4.64 | Singular/plural World Bible highlighting | 4 | S | Done `36300bb` |
| 4.65 | Assistant reply reading view | 4 | S | Done `0d206a7` |
| 4.66 | Visible assistant selection handoff | 4 | S | Done `54ccf24` |
| 4.67 | Local OpenAI-compatible provider | 4 | M | Done `564e52b` |
| 4.68 | Constrained local output for proposals | 4 | S | Done `1ec212f` |
| 4.69 | Character card import | 4 | M | Done `d889809` |
| 4.70 | Character card export | 4 | S | Done `b28ac17` |
| 4.71 | Context budget + linked-record pull-in | 4 | M | Done `fc55377` |
| 4.72 | Prompt breakdown with token counts | 4 | S | Done `0e3b8db` |
| 4.73 | Alternative replies | 4 | M | Done `82dacc8` |
| 4.74 | Rolling Character Lab summaries | 4 | M | Done `545a7d3` |
| 4.75 | Local reply length from server context | 4 | S | Done `4bf1e2a` |
| 4.82 | Ordinary assistant rolling summaries | 4 | M | — post-beta candidate; after the relevant 3.32 assistant/context seam |
| 4.83 | Source-linked scene digest pilot | 4 | M | — experimental candidate from 1.6; no production memory change |
| 4.84 | Workspace dialogs open above the context drawer | 4 | S | Done `1a7765e` |
| 4.85 | Corkboard planning chat (read-only) | 4 | M | Done `76483cf` — the assistant's factual-question gate is not applied (it refused planning questions); retrieval and request policy are shared |
| 4.86 | Planning chat proposes outline changes | 4 | M | Done 9c320c1 — pre-beta (author decision, 2026-11-22); after 4.85, before 6.1 |
| 4.87 | Export a chosen set of characters | 4 | S | Done e388b08 — from 2026-11-22 dogfood |
| 4.88 | Feature toggles that fit the project mode | 4 | S | Done e388b08 — from 2026-11-22 dogfood; General Fiction hides the toggles (author decision, 2026-11-22) |
| 4.89 | Spacing pass: stacked controls and inline labels | 4 | XS | Done e388b08 — from 2026-11-22 dogfood |
| 4.90 | Editor text options: paragraph style, narrow width, more fonts | 4 | S | Done d811f0d — provisional pre-beta (author decision, 2026-11-22); from 2026-11-22 dogfood |
| 4.91 | Focus mode | 4 | M | Done b6faa2e — provisional pre-beta (author decision, 2026-11-22); from 2026-11-22 dogfood |
| 4.92 | Typewriter scrolling | 4 | S | Done 2d9e3e9 — provisional pre-beta (author decision, 2026-11-22); from 2026-11-22 dogfood |
| 4.93 | Backup reminder | 4 | S | Done `93b9893` |
| 4.94 | Scheduled automatic backups to a chosen folder (desktop) | 4 | M | Done `9d6e949` |
| 4.95 | Scene snapshots: save, compare, restore | 4 | M | Done `0d19700` |
| 4.96 | Draft milestones (snapshot the whole manuscript) | 4 | S | Done `7142b55` |
| 4.97 | Rewrite beside the original | 4 | M | Done `a22653f` |
| 4.98 | Settings hints that follow the choice; export paragraph style | 4 | S | Done `8ba5547` — pre-beta; from 2026-11-28 dogfood; choice is per project per device (localStorage), not in backups; Typewriter and Focus hints left as feature descriptions |
| 4.99 | Batch import: heading choices across drafts | 4 | S | Done `ec90e0f` — pre-beta; from 2026-11-28 dogfood |
| 4.100a | Character images: storage, backups, record Images panel | 4 | M | Done `e15260c` — pre-beta (author decision, 2026-11-28); no size limit; from 2026-11-28 dogfood |
| 4.100b | Character images: card PNG portraits, character packages | 4 | S | Done `cd436b0` — pre-beta; after 4.100a; card PNG portraits kept (author decision, 2026-11-28) |
| 4.101 | DOCX manuscript format | 4 | M | Done `bcb461b` — pre-beta (author decision, 2026-11-28); after 4.98 |
| 4.102 | World Bible record: Images at the top | 4 | XS | Done `8de68b7` |
| 4.103 | Find in scene: Next and Previous scroll to the match | 4 | XS | Done `3eb2725` |
| 4.104 | Spell check in the editors | 4 | M | Done `6af72de` — pre-beta (author decision, 2026-12-05); from 2026-12-05 dogfood; app-owned checker and dictionary (author decision, 2026-12-21), spike first |
| 4.105 | Passage alternatives: clear names and a one-step Use this version | 4 | XS | Done `22deb27` — the refusal points to Copy, not Open beside original (which would be refused too) |
| 4.106 | World Bible small fixes: clipped section pill, onboarding copy | 4 | XS | Done `d28d9ce` — pre-beta (author decision, 2026-12-21); from 2026-12-21 dogfood |
| 4.107 | Tooltips for Workspace controls | 4 | S | Done `cef47b6` — pre-beta (author decision, 2026-12-21); from 2026-12-21 dogfood |
| 4.108 | Writing coach replies: readable and easy to expand | 4 | S | Done `280ea36` — pre-beta (author decision, 2026-12-21); from 2026-12-21 dogfood |
| 4.109 | Corkboard: move a beat to another card | 4 | S | Done `74d4e33` — pre-beta (author decision, 2026-12-25); from 2026-12-25 dogfood |
| 4.110 | Corkboard autosave: stop losing edits | 4 | XS | Done `59cfabb` — found while building 4.109 (2026-12-25) |
| 4.111 | Corkboard: import an outline | 4 | M | Done `fc07f01` — author decision, 2026-12-25; from 2026-12-25 dogfood |
| 4.112 | Layout check: no control cut off, on any page | 4 | M | Done `2a089d6` — from 2026-12-25 dogfood |
| 4.113 | World Canvas: intro width, and notes left by a deleted card | 4 | S | Done `43467fd` — from 2026-12-25 dogfood |
| 4.114 | Reload keeps the game-system pages open | 4 | XS | Done `0016864` — found while building 4.112 |
| 4.115 | Interface size: scale the whole app | 4 | S | WIP — built, CI pending; author go-ahead, 2027-01-01; from 2026-12-26 dogfood |
| 4.116 | Corkboard: when a card or beat happens | 4 | S | Done `ac60149` — author decision, 2026-12-26, pre-beta; from 2026-12-25 and 12-26 dogfood |
| 4.117 | Corkboard: characters, places, tags, and filters | 4 | M | Done `ac051bc` — author decision, 2026-12-26, pre-beta; from 2026-12-26 dogfood |
| 4.118 | Corkboard: word counts and targets on cards | 4 | S | Done `dc1f084` — author decision, 2026-12-26, pre-beta; after 4.117 |
| 4.119 | Corkboard: grid of chapters against characters or tags | 4 | M | Done `68354e3` — author decision, 2026-12-26, pre-beta; needs 4.117 |
| 4.120 | Corkboard: story days beside the board | 4 | M | Done `46014e6` — author decision, 2026-12-26, pre-beta; needs 4.116 |
| 4.121 | Corkboard: edit a beat in its own place | 4 | XS | Done `5145202` — author request, 2026-12-26, pre-beta; from 2026-12-26 dogfood |
| 4.122 | Corkboard: add a card or day where it belongs | 4 | XS | Done `19d83dc` — author request, 2026-12-27, pre-beta; from 2026-12-27 dogfood |
| 4.123 | Empty scenes and scratchpads fill their space | 4 | XS | Done `c10d968` — author request, 2026-12-27, pre-beta; from 2026-12-27 dogfood |
| 4.124 | Project review reads the text on screen | 4 | XS | Done `c728d1c` — found while building 4.118 and 4.123 |
| 4.125 | Project review leaves ordinary wording alone | 4 | XS | Done `010d12d` — author report, 2026-12-27, pre-beta; from 2026-12-27 dogfood |
| 4.126 | Names that look misspelled | 4 | S | Done `d881947` — `project-mode-guardrails` failed 2 of 14 local runs here and 0 of 13 on main; cause unknown, no good evidence it is this slice; author go-ahead, 2026-12-28; idea from the Aventuras review |
| 4.127 | Repetition report | 4 | M | — drafted; timing is the author's call; idea from the Aventuras review, 2026-12-28 |
| 4.128 | Check grammar: a sixth AI action preset | 4 | XS | WIP — preset built with the draft wording; wording held up on 2026-12-31 with hosted Sonnet 5.6 and Haiku 5.5 on four sample passages (7 of 7 planted errors, no false flags on clean or dialect text); the local `writer` model did as well on 2027-01-01 (7 of 7 twice, no false flags; 1.5–5.5 min a passage); the author's own pages are still to try; author request, 2026-12-28 |
| 4.76 | Places: containment and connections | 4 | M | Done `f6ae85d` |
| 4.77 | Places: positions refer to place records | 4 | M | Done `8e74bc3` |
| 4.78 | Places: where-is-everyone view + movement checks | 4 | M | Done `3289507` |
| 4.79 | Maps and placements (data, distance) | 4 | L | Done `2049ede` |
| 4.80 | Map surface: image import, pins, scene view, export | 4 | L | Done `b58810f` |
| 4.81 | Grid and hex maps | 4 | M | Done `d08c897` |
| 5.1 | Auto-update decision + implementation | 5 | M | Done `c1c4f33` + `7357671` + `4efa1d1` + `a56e5dd` |
| 5.2 | Code signing + notarization, both platforms | 5 | M | In progress (author-approved exception to the Phase 5 gate, 2026-10-31) — data folder moved to `SagaSpine` with a one-time migration and packaged test; builds stay unsigned through the beta by author decision; signing (macOS first) before paid launch |
| 5.3 | Packaged-app validation + Electron E2E | 5 | M | Done `9d748f4` + `613a8e3` + `88eb908` + `5ad6a77` |
| 5.4 | Progressive first-run onboarding + sample project | 5 | L | Done `a5644b1` |
| 5.5 | AI provider setup UX hardening | 5 | M | Done `1c15774` |
| 5.6 | Local-only error handling | 5 | S | Done `8709ec1` |
| 5.7 | Trial + license key gate | 5 | M | — entitlement service on a Cloudflare Worker (hosting plan, 2026-11-23) |
| 5.8 | Help/docs baseline | 5 | S | Done `64cf02c` |
| 5.9 | Landing page + demo assets | 5 | M | — static site on Cloudflare Pages (hosting plan, 2026-11-23) |
| 5.10 | Author-facing vocabulary sweep | 5 | XS | Done `69e6559` |
| 5.12 | App-shell toast viewport + status live region | 5 | S | Done `7f303f7` |
| 5.14 | Optional encrypted backups | 5 | S | Done `7669198` |
| 5.15a | Project vaults: vault core | 5 | M | Done `f4bd848` |
| 5.15b | Project vaults: UX + derived data | 5 | L | Done `84b70bb` |
| 5.15c | Project vaults: verification + copy | 5 | M | Done `a1b9621` |
| 5.16 | First-release dogfood polish | 5 | M | Done `9b242c1` |
| 5.17 | Writing-flow stability + assistant continuity | 5 | L | Done `dc0460c` |
| 5.18 | Per-project AI switches (coaching, prose) | 5 | M | Done `bee5089` |
| 5.19 | Custom AI actions in the selection menu | 5 | M | Done `da9ed97` |
| 5.20 | Public release host for builds and updates | 5 | S | WIP — built `ea983f2`, merged; test release waits for the author's `RELEASES_TOKEN` secret; before 6.1 and before the repo goes private (raised 2026-11-29) |
| 5.21 | Trim CI for a private repo | 5 | XS | Done `5920a82` — before the repo goes private (raised 2026-11-29) |
| 5.22 | SagaSpine app icon in place of Electron's | 5 | S | Done `cf2cf40` — before 6.1 (from 2026-12-05 dogfood) |
| 5.23 | Faster CI: audit first, five balanced browser groups | 5 | XS | Done `fc079ba` — first run 16.5 min against about 27; author go-ahead, 2026-12-31 |
| 3.32 | Break up the oversized route files along feature seams | 3 | L | Done `0145d97` — World Bible 2,145 → 596; Lore 1,766 → 194; Workspace 1,841 → 991 (drawer 1,284 → 567); Character Sheets 2,042 → 249; CSS as 3.32a. Workspace misses the 600 target; author accepted it (2026-11-12): line targets are aims, not hard limits |
| 3.32a | Split the World Bible CSS module along component seams | 3 | M | Done `25d0b92` — 19 modules, largest 466 lines; 52 before/after screenshots pixel-identical |
| 3.33 | Code tour for maintainers | 3 | M | Done `a068e5d` — all six sections at once (3.32 and 3.57–3.60 had finished the route splits); `pnpm check:code-tour` runs in CI |
| 3.34 | One module per state-change kind, one change vocabulary (mechanics registry) | 3 | L | Done `fb53c2a` — CI flake to fix: Windows Desktop E2E `app-updates.e2e.ts` ("checks at startup once allowed…") timed out waiting for the update card once on PR #102, passed on rerun; unrelated to 3.34 |
| 3.34a | XP and levels through the scene ledger (first new kind on 3.34) | 3 | M | Done `8b6af1e` — inserted stat blocks replay level and XP only; their stats and resources still come from the sheet |
| 3.35 | Route every project-mode decision through project capabilities | 3 | S | Done `00647c0` — 5 named mode capabilities in `projectMode.ts`; `isGeneralFiction` removed |
| 3.36 | Game Simulation brief (design only) | 3 | S | Done `20cd067` |
| 3.37 | Places and maps brief (design only) | 3 | S | Done `05f1ed6` |
| 3.38 | State changes follow the scene list (review D1, D8, P4) | 3 | M | Done `67adbe1` |
| 3.39 | Assistant fact answers: remove story-specific wording (T1) | 3 | XS | Done `0b77c67` |
| 3.40 | One validated path for saving a state change (T2, B5) | 3 | S | Done `cd2948b` — local Cypress needed three runs: Electron renderer crashed twice in `post-merge-smoke.cy.ts` (passes alone) |
| 3.41 | Local AI review through the request gate (T3) | 3 | S | Done `c27e1f8` |
| 3.42 | AI-written Source Notes are labelled (T4) | 3 | S | Done `871f96d` |
| 3.43 | Canon Decisions: actions out of the route (B1, D4, T5) | 3 | M | Done 0fb043c |
| 3.44 | Assistant turn planning out of the component (B2) | 3 | M | Done 93730fa |
| 3.45 | One way to create a World Bible record (D3, B4, P1, P2) | 3 | M | Done d07dfb0 — B4's Compendium, category, and dialogue-style saves stay in place (no neighbouring hook); map placement saves and backup restore still skip place rules |
| 3.46 | One name matcher (D5) | 3 | S | Done `6a7ccf9` |
| 3.47 | Shared model-run hook for AI features (B3) | 3 | M | Done `9e84773` |
| 3.48 | Projects: backup import as its own hook and panel (S2) | 3 | M | Done 4469c40 — optional `useProjectSeriesLinks` not taken |
| 3.49 | World Bible imports: split the two pipelines (S2) | 3 | M | Done 6b51ce7 |
| 3.50 | Seam maps for the four baseline files (S1, plan only) | 3 | S | Done `21c07d8` — maps in `docs/archive/baseline-seam-maps.md`; slices 3.57–3.61 |
| 3.51 | Dead code sweep (X1–X4) | 3 | S | Done `6d3a69c` — rules-engine factory helpers kept as public API (author, 2026-11-15) |
| 3.52 | One ZIP and DOCX reader; shared text helpers (D6, D7) | 3 | S | Done ea157de |
| 3.53 | Scene review in one function (D2) | 3 | S | Done `0ef00a6` |
| 3.54 | Rules wizard on theme tokens (Y1, Y2) | 3 | M | Done `d0a8aab` |
| 3.55 | Architecture doc catch-up (B6, P3) | 3 | XS | Done `dd184e6` |
| 3.56 | State continuity reviews the draft, not the saved scene | 3 | S | Done eccfcc4 |
| 3.57 | Consistency engine along its seams (map: baseline-seam-maps.md) | 3 | M | Done `468419c` — 1,250 → 319; local Cypress: Electron renderer crashed once in world-canvas (passes alone) |
| 3.58 | Workspace editor along its seams (map: baseline-seam-maps.md) | 3 | M | Done `0ccd497` — 1,134 → 466; close-on-scroll effect stays in the editor (spans popovers and stat peek) |
| 3.59 | AI Settings along its sections (map: baseline-seam-maps.md) | 3 | M | Done `f30a376` — 1,080 → 126; section state stays in AISettings so it survives the AI switches |
| 3.60 | Split the Workspace CSS module along component seams (map: baseline-seam-maps.md) | 3 | L | Done `ffcbd93` — 2,349 → 106 in 18 modules, largest 370; 180 before/after captures match; size baseline now empty; local Cypress: Electron renderer crashed once in post-merge-smoke (passes alone) |
| 3.61 | One download helper | 3 | XS | Done `879cc94` — AISettings copy already gone (3.59); `sanitizeFileNamePart` still copied in three files |
| 3.62 | One character-category rule (K1) | 3 | S | Done `b7e954e` — author-made categories are always `general`, so only the built-in Characters category gets character capture; a second character category would be a new feature |
| 3.63 | Drop the write-only consistency log (K2) | 3 | S | Done `a72cc1a` — DB_VERSION 32; `applyAcceptedProposal` removed with it (it only logged) |
| 3.64 | Backup store list in one place (K3) | 3 | XS | Done `50b2db9` — local Cypress: world-canvas renderer crashed after mutation edits to watched files (passed alone after a dev-server reload); second full run clean |
| 3.65 | Cleanliness tidy-up sweep (K5, K8) | 3 | XS | Done `bf6e112` — plus one type-key rule (non-Latin names); uses link entries only on save reusable |
| 3.66 | Scene item plans: one lookup (K4) | 3 | S | Done `440c59d` — missing character is an error for pickups too; resolver entry skipped when it belongs to another item |
| 3.67 | Desktop is the only shipped target: drop author-facing browser paths | 3 | S | Done `78aec05` — not a beta gate |
| 6.1 | Beta build + cohort recruitment | 6 | M | — |
| 6.2 | Beta feedback triage + fix slices | 6 | ? | — |
| 6.3 | Release-readiness checklist + RC | 6 | M | — |
| 6.4 | Launch | 6 | S | — |

## Open Slices

### Phase 1 — Trust validation

Goal: demonstrate that the app preserves the distinction between source
material, proposals, accepted canon, and manuscript state across a realistic
multi-document project. Guardrails: AI may explain, compare, and propose;
only accepted records/facts are canon; context rebuilds stay explicit and
recoverable. References: `docs/domain-model.md`,
`docs/archive/product-health-audit.md`.

**1.1 Realistic-project trust dogfood.** A complete scripted fixture exists
at `fixtures/trust-dogfood/`: five-chapter LitRPG manuscript, four lore
documents with planted contradictions, importable ruleset, state-event
script, an answer key enumerating every planted issue (unknown detection,
alias chains, fact conflicts, speculation containment, trust-tier ranking,
replay, health panels), and a session-by-session runbook with pass/fail
recording. Run the runbook (`fixtures/trust-dogfood/README.md`); it covers
the full pipeline: import → extract → accept/link → canon decisions →
assistant trust checks → state replay → health/rebuild. Record results in
the runbook's log. False positives (flags not in the answer key) are
first-class findings.

Current execution handoff: run this over several sittings using the checkpoint
and results templates in the fixture runbook. Do not fix ordinary findings
mid-run. Preserve evidence, finish A–H, then classify each finding as a
release blocker, workflow blocker, UX friction, false positive, or fixture
bug before changing the Phase 5 board.

**1.6 Context and memory baseline + benchmark.** Author-requested
investigation (2026-11-11), prompted by a broad external brief that did not
have the current code. Establish whether SagaSpine needs generated scene
digests, rolling assistant summaries, or a dedicated small local model before
adding implementation scope.

- **Current-state audit.** Trace the actual save-to-prompt paths for primary
  manuscript and canon data, deterministic state, indexed context, project
  memory, and conversation history. Name the owning files and distinguish
  authoritative records from rebuildable derived data. Correct the source
  brief's assumptions, including that the internal `ShodhMemoryService` is
  not the Shodh associative-memory library and that a local embedding model
  already ships with the app.
- **Baseline benchmark.** Add a deterministic, repeatable harness over the
  real retrieval and context-selection services for representative distant
  recall, end-of-scene details, revised history, changing relationships,
  project isolation, and conversation-history pressure. Compare at least
  indexed context alone with indexed context plus today's 500-character
  project-memory extracts. Do not use a model's self-reported confidence as
  evidence. Record retrieval accuracy, selected sources, context size, and
  latency separately from generation quality.
- **Prototype boundary.** If useful to answer the decision, prototype
  source-linked scene digests with an already installed local model outside
  production behavior. A digest is derived, non-canon, tied to a source
  revision/hash, and invalidated by an edit. Any proposed structured fields
  and evidence spans are deterministically parsed and validated; no model
  output writes to canon, mechanics, or state. Do not bundle or download a
  generative model in this slice.
- **Decision report.** Write a dated, non-authoritative report under `docs/`
  covering observed architecture, benchmark results, performance, risks, and
  a recommendation. Decide independently whether to schedule (a) ordinary
  assistant rolling summaries based on the author-visible Character Lab
  pattern, (b) source-linked scene digests, (c) a named local
  memory-extraction model route, or (d) a bundled generative model. Do not add
  those implementation slices without evidence from this work. Link the
  report from `docs/README.md` while it remains active input; archive it after
  accepted decisions are folded into the authority docs and roadmap.
- **Order.** The audit and benchmark may run alongside 3.32 because they do
  not change application behavior. Any follow-up that changes the Workspace
  assistant waits for the relevant 3.32 route/context-drawer split. Complete
  this investigation before resuming the fresh 1.1 trust run if its accepted
  outcome will change retrieval or prompt assembly.
- **Verify.** Documentation/tooling tier for the audit and report. If the
  benchmark adds test or harness code, run the CI-policy tests, file-size
  gate, fast battery, and the coverage tier selected by
  `CI_BASE_SHA=origin/main node scripts/ci/detect.mjs`. Report measured
  benchmark inputs and outputs so another run can reproduce the comparison.

### Phase 3 — Code fitness

- **3.32 Break up the oversized route files along feature seams.**
  Pre-beta (author decision, 2026-11-07; after 5.19). Raised when 5.18
  showed the size gate pushing small, hard-to-find extractions.
  Behavior-preserving refactor. Instead of shaving a few lines off a
  hotspot in each feature slice, split each file once, on purpose, along
  the seams a reader would look for:
  - **Files.** `WorldBibleRoute.tsx` (2,145 lines, 29 `useState`),
    `CharacterSheetsRoute.tsx` (2,105, 37), `WorkspaceRoute.tsx` (1,829,
    13 effects), `LoreRoute.tsx` (1,766, 38), and
    `WorkspaceContextDrawer.tsx` (1,284). Their CSS modules
    (`WorldBibleRoute.module.css`, `WorkspaceRoute.module.css`) split with
    the components that use them. `EditorWithAI.tsx`, `AISettings.tsx`,
    and `ConsistencyEngineService.ts` are out of scope unless a seam falls
    out naturally.
  - **Method.** Per file, write the seam map first, in the PR description:
    each section of the screen or concern, the state and handlers it owns,
    and the file it moves to (a section component plus a hook for its
    state, in a folder named after the route, such as
    `components/WorldBible/record/`). The route keeps routing, data
    loading, and layout. Fold back any size-only fragments made earlier
    (for example `WorldBibleRecordAiHelperToggle`) into the section they
    belong to.
  - **Targets.** Each route file under 600 lines; no new file over 600; no
    component that is only markup passed through from its parent.
  - **Order.** One PR per route, World Bible first (largest and most
    fragmented). After 5.19, which adds to the Workspace selection menu and
    assistant, so the two do not collide; a 5.19 seam such as a
    selection-menu component counts toward this slice.
  - **Verify.** Full-coverage tier per PR, with no test changes beyond
    import paths; `--update` the size baseline as files shrink, and drop
    each file from it once under 1,000 lines.

- **3.32a Split the World Bible CSS module along component seams.**
  Split out of 3.32 (2026-11-07) so visual changes can be reviewed apart from
  the component split. Behavior-preserving: no visual change at any width or
  theme.
  - **Scope.** `apps/web/src/assets/components/WorldBibleRoute.module.css`
    (2,487 lines, ~173 classes, imported by 28 components after the 3.32
    route split). Move each component's rules into a module beside it, for
    example `components/WorldBible/record/RecordNamesSection.module.css`,
    following the `components/WorldBible/` and `record/` folders that 3.32
    created. Group related components when they share most of their classes
    (the import-draft family: `ImportDraftCard`, `ImportSectionPanel`,
    `WorldBibleImportWorkspace`, `ImportDocumentPreviewDialog`).
  - **Shared classes.** 41 classes are used by more than one file (most:
    `reviewHint` ×7, `primaryButton` ×6, `reviewToolbarActions` ×5,
    `formGroup` ×3, `castTask` ×3). Keep genuinely shared primitives in one
    small `WorldBible/worldBibleShared.module.css` rather than copying them;
    if one already exists in `styles/` or as a theme-level class, use that
    instead. Do not duplicate a rule into two modules.
  - **Cascade risks.** Five `@media` blocks (max-width 900px ×3, 620px ×2)
    override earlier rules; each override must move with the rule it
    overrides. Watch selectors that combine classes from different sections
    (descendant or compound selectors) and the `:global(.tiptap-editor)` /
    `:global(.ProseMirror)` rules under `.itemDescriptionField`. Splitting
    changes stylesheet load order, so check any two rules of equal
    specificity that target the same element.
  - **Dead rules.** About 11 classes have no `styles.x` reference
    (`castHeaderActions`, `categoryManager`, `characterImportReviewCard`,
    `characterImportReviewList`, `fieldActionRow`, `helpPanel`,
    `reviewFocusPanel`, `reviewFormNotice`, `reviewSummaryLabel`,
    `reviewSummaryMeta`, `reviewSummaryPreview`). Confirm each is unused
    (search for string class names and bracket access too) before deleting.
  - **Rules.** Follow the Design System section of
    `docs/product-blueprint.md`; keep existing theme tokens and values as
    they are. Do not restyle while moving.
  - **Targets.** The old module is deleted; no new CSS file over 600 lines;
    the baseline entry for `WorldBibleRoute.module.css` is dropped.
  - **Verify.** Full-coverage tier with no test changes. Before/after
    screenshots of World Bible (category list, character record each tab,
    general record, item description-first draft, import preview, review
    queue, category manager) at desktop width and at ≤620px, in light and
    dark themes, attached to the PR.

- **3.33 Code tour for maintainers.** Author request (2026-11-07). The
  active docs record rules and boundaries (`architecture-review.md`,
  `domain-model.md`, `AGENTS.md`) but no map of where code lives and how it
  connects. Write `docs/code-tour.md`: a 15–20 minute read for the author
  first and for any coding agent second. It must not depend on a particular
  AI tool or vendor. Link it from `docs/README.md` and from the `AGENTS.md`
  read order.
  - **Contents.**
    1. Mental model: one diagram of route → hook → service → storage
       (IndexedDB), the Electron host's provider bridge, and where
       `packages/rules-engine` and `packages/rules-ui` sit.
    2. Folder map: one line per top-level `apps/web/src` folder and per
       `services/` folder (about 30), each marked core or peripheral.
    3. Traced features, start to finish, naming each file in order: saving
       a World Bible record; running a custom AI selection action
       (switch check, prompt, provider, proposal, author approval);
       replaying character state through the manuscript; backup and
       restore.
    4. Where data lives: IndexedDB stores, files on disk, which indexes
       (RAG, Shodh) can be rebuilt and how.
    5. Troubleshooting playbook: symptom → first place to look → the test
       or smoke procedure that covers it.
    6. Glossary of the app's own terms (canon, proposal, Shodh, RAG,
       state ledger, compendium, coaching/prose switches, and so on).
  - **Order.** Sections 1, 2 (outside the routes), 4, and 6 now. Route-level
    maps and traces that pass through a route still being split wait for
    that route's 3.32 PR, so the tour does not go stale on arrival.
  - **Upkeep.** Add a standing rule to `AGENTS.md`: a slice that moves a
    seam, renames a folder, or changes a traced path updates the tour in
    the same PR.
  - **Verify.** Documentation tier. Every file path and symbol named in the
    tour is checked against the code (a script or a listed manual check);
    each trace is followed once in the running app or the tests that cover
    it.

- **3.34 One module per state-change kind, one change vocabulary
  (mechanics registry).** Author request (2026-11-08). Part of
  future-proofing for Game Simulation (see 3.36 and the Ruleset and State
  rules in `docs/architecture-review.md`). Applies to projects with game systems on (LitRPG
  and the legacy Game Simulation mode); General Fiction is unaffected.
  Stats, resources, and compendium rules are already author data. The
  *kinds* of change a scene can record (`resource_change`/`_set`,
  `stat_change`/`_set`, `status_apply`/`_remove`, `inventory_*`,
  `location_set`) are not: each is handled by hand in 15–20 files.
  Behavior-preserving: move each kind into one place so adding a kind means
  one new module plus one registry line.
  - **Today's touch points** (verify with
    `grep -rln "'location_set'" apps packages`): the command types, Zod
    schemas, and replay in `packages/rules-engine/src/manuscript/`; label
    and before/after summary in `services/state/stateMutationPresentation.ts`;
    `stateMutationDerivation.ts`, `positionedStateChange.ts`,
    `consumableEffects.ts`, `stateContinuityReview.ts`;
    `services/characters/characterSheetRuleset.ts` and
    `characterSheetDefaults.ts`; the AI observation enum in
    `services/worldEngine/types.ts` and `stateDeltaObservations.ts`;
    `components/CharacterSheets/MutationForm.tsx`,
    `components/Workspace/PositionedStateChangeComposer.tsx`, the
    mutation-type switch in `routes/CharacterSheetsRoute.tsx`;
    `services/dashboard/storyDashboard.ts`; test fixtures.
  - **Shape.** Group kinds by family (resource, stat, status, inventory,
    location). Each family has an engine module in
    `packages/rules-engine/src/manuscript/kinds/` (schema, replay step,
    label, summary; no UI) and an app module in
    `apps/web/src/services/state/kinds/` (form fields, composer input,
    sheet-ruleset mapping, AI observation mapping, any continuity checks).
    Each registry is typed as a `Record` over the command `type` union, so
    `tsc` fails when a kind lacks a piece. Derive the AI observation enum,
    the form dropdown, and the discriminated-union schema from the
    registry instead of hand lists. Kind modules turn input into commands
    but never decide whether a command is proposed or applied (the caller
    does), and do not read scene fields (`sceneId`, `sceneOrder`,
    `scenePosition`), so Game Simulation sessions can reuse them
    (`docs/game-simulation-brief.md` § 8).
  - **One change vocabulary.** Three shapes describe "change a value"
    today: the ledger commands above; Compendium consumable effects
    (`CompendiumConsumableEffect` in `entityTypes.ts`, turned into commands
    by `buildConsumableCommands` / `buildConsumableExpirationCommands` in
    `services/state/consumableEffects.ts`) and milestone rewards
    (`CompendiumRewardEffect`); and the rules engine's field-path `Effect`
    (`packages/rules-engine/src/types/Effect.ts`). Per Decision 5 of
    `docs/archive/rules-engine-plan.md`, make the kind modules the only
    path from any of them to ledger commands: each family module exposes
    the translation from an effect to its commands. Move consumables onto
    it with no behavior change. Add the translation for engine `Effect`
    targets that map cleanly to a kind (for example a resource's current
    value), with unit tests, so rule-proposed commands (R4 in the plan) can
    use it later; a target that does not map returns "not translatable"
    rather than a guess. Stored effect shapes stay as they are; this is
    translation only.
  - **Rules.** No stored-data change and no schema bump: command `type`
    strings and shapes stay exactly as they are. The AI trust boundary is
    unchanged; models still only propose observations, and registry code
    validates them. Keep each module small; no pass-through wrappers.
    Document "adding a kind" (a short checklist) in
    `docs/domain-model.md` §3 and, once it exists, the 3.33 code tour.
  - **Order.** After 3.36 if possible, so the module shape is checked
    against the brief. Before the Character Sheets route split in 3.32, so
    the route's mutation switch moves once.
  - **Verify.** Full-coverage tier with no test changes beyond imports;
    replay and presentation unit tests must pass unchanged.

- **3.34a XP and levels through the scene ledger.** The first kind added
  on 3.34, proving the structure. Today `CharacterSheet.level` and
  `experience` are hand-edited sheet fields; stat blocks read them directly
  (`services/workspace/statBlockResolution.ts`,
  `services/state/characterSnapshot.ts`), so a scene cannot record "gained
  250 XP" and earlier scenes cannot show the earlier level.
  - **Scope.** A new `xp_gain` command (actor, amount, optional reason)
    replayed in scene order; the sheet's stored `experience` and `level`
    become the starting values. An optional author-defined level table on
    the ruleset (thresholds, for example level 2 at 100 XP) derives the
    level at any scene; without a table, level stays as the author sets it.
    Stat blocks, the character snapshot, and the Character Sheets history
    show replayed XP and level. Form, composer, and AI observation support
    come from the 3.34 module, not separate edits.
  - **Rules.** The level table is ruleset data; adding it is a ruleset and
    snapshot schema change with a migration and a restorable backup per
    4.2. AI may propose `xp_gain` observations only; the author accepts
    them like any other state change. Level-ups never rewrite prose.
  - **Out of scope.** Level-up rewards (stat points, unlocks), multiple XP
    tracks, and XP for General Fiction.
  - **Verify.** Full-coverage tier. Unit tests for replay (gains across
    scenes, invalidated events, out-of-order scenes) and level derivation;
    a Cypress spec that records XP in a scene and sees the level change in
    a later scene's stat block.

- **3.35 Route every project-mode decision through project capabilities.**
  Author request (2026-11-08). `getProjectCapabilities` in
  `apps/web/src/projectMode.ts` already answers "what can this project
  do?", but 28 checks in 7 files compare the mode directly
  (`routes/WorkspaceRoute.tsx` ×10, `services/worldBible/worldCanvasDerived.ts`
  ×6, `components/WorldBible/WorldCanvasView.tsx` ×4,
  `services/workspace/statBlockResolution.ts` ×2, `routes/CorkboardRoute.tsx`,
  `routes/WorldCanvasRoute.tsx`, `services/onboarding/firstRun.ts`; verify
  with `grep -rnE "projectMode *[!=]==|isGeneralFiction" apps/web/src`).
  Behavior-preserving.
  - **Scope.** Give each distinct decision a named capability (for example
    "inserts live stat blocks" rather than `projectMode === 'litrpg'`), set
    per mode in `projectMode.ts`, and replace the direct checks. Turning a
    mode on or changing what it does then means editing one table.
  - **Rules.** No stored-data change. No new direct mode comparison outside
    `projectMode.ts` (standing rule in `docs/architecture-review.md`).
  - **Order.** With or right after the 3.32 Workspace split, so
    `WorkspaceRoute.tsx`'s checks move once.
  - **Verify.** Full-coverage tier; add unit tests for the capability table
    for each mode, including Game Simulation.

- **3.36 Game Simulation brief (design only).** Author request
  (2026-11-08). Game Simulation is hidden for the first release and has no
  written definition, so restructuring for it would be guesswork. Write
  `docs/game-simulation-brief.md` (1–3 pages) with the author: the agent
  drafts questions and options, and the author decides.
  - **Questions.** Who uses it (game master, players, solo play)? What is a
    session, and does play produce manuscript text or stand apart from it?
    What does time mean (scenes, sessions, turns, in-story days)? Who holds
    state (characters, party, settlement, world)? What happens automatically
    and what is only proposed (the trust boundary)? What carries over from
    LitRPG, and what is out of scope?
  - **Then.** Check 3.34, 3.35, and the Ruleset and State rules in
    `docs/architecture-review.md` against the brief and note any change
    needed. Link the brief from `docs/README.md`.
  - **Rules.** No code. Not a commitment to build Game Simulation.
  - **Verify.** Documentation tier; the author signs off on the brief.

- **3.37 Places and maps brief (design only).** Author request
  (2026-11-08). LitRPG and Game Simulation need to know where places are
  and where characters are, and a graphical map was raised as a later
  extension. Today `location_set` stores places as free text and locations
  have no hierarchy, connections, or coordinates. Write
  `docs/places-and-maps-brief.md` with the author.
  - **Questions.** How do positions refer to places? Containment and
    connections? Where do coordinates live, and how is distance measured?
    What story time do travel checks need? Which checks, and are they
    warnings? What is the map surface's input and output? Where does AI stop?
  - **Decided (2026-11-08).** Coordinates are needed; they are stored per
    map (placements), not globally; the map is an extension built last, from
    imported images with pins; all of it comes before the beta; no story
    time between scenes for now; one parent per place, nested to any depth;
    distance units per map.
  - **Then.** Slices 4.76–4.81 on the board. Link the brief from
    `docs/README.md`.
  - **Rules.** No code. Not a commitment to build.
  - **Verify.** Documentation tier; the author signs off on the brief.

### Phase 3 — From the 2026-11 architecture review

Source: `docs/archive/architecture-review-2026-11-13.md` (audited
`c74523d`; line numbers drift). Each slice names the review findings it
closes; the finding is the full prompt, including files and the suggested
fix. Re-check each finding against current code before building. Refactor
slices are behavior-preserving; the trust slices (3.38–3.42) change
behavior on purpose and say how. Not scheduled from the review: S3 (a
Workspace data store; see Backlog) and P5 (no finding).

**Trust and correctness (before beta).**

- **3.38 State changes follow the scene list.** D1, D8, P4. Replay orders
  and cuts off state changes by a `sceneOrder` stored when each was saved;
  moving or deleting a scene leaves it stale, and a deleted scene's accepted
  changes still apply. Give replay the current scene order from the scene
  list (one function: events plus ordered scene ids, drops or flags events
  whose scene is gone). The stored number becomes a cache or goes away.
  Remove the ledger repository's copy of the comparator (D8) and make the
  movement path (P4) use replay order.
  - **Decided (author, 2026-11-13).** Deleting a scene invalidates its
    accepted changes. The delete confirm says how many accepted changes the
    scene holds; the changes stay in the ledger, invalidated with a reason,
    and replay ignores them.
  - **Verify.** Full-coverage tier; replay tests that move and delete a
    scene; e2e for the snapshot or **Where is everyone** after a move.
- **3.39 Assistant fact answers: remove story-specific wording.** T1.
  Drop the "before becoming a delver" answer; answer only with the accepted
  occupation. Tests for every direct answer use wording not taken from the
  fixture. Verify: fast battery plus the assistant specs.
- **3.40 One validated path for saving a state change.** T2, B5.
  `acceptStateChangeProposal` reloads the event and validates schema,
  ruleset, and replayed state for every command before saving; `canAccept`
  is false with no subject. Review accept, batch accept, the Workspace
  composer, and the Character Sheets form share one prepare-and-save
  function; reconcile and place linking move from the repository to
  `services/state/`. Verify: full-coverage tier.
- **3.41 Local AI review through the request gate.** T3, X4. Decided
  (author, 2026-11-13): keep the mode. Route its request through
  `LLMService` with its own feature tag under the coaching switch, and use
  the shared model lookup (no first-listed or cloud model). Verify:
  full-coverage tier.
- **3.42 AI-written Source Notes are labelled.** T4. First prove or
  dismiss whether extraction proposes facts from the "Suggested details
  (not canon)" block. Then label `ai-session` notes in the UI and in prompt
  context, and have extraction skip or mark that block. Verify:
  full-coverage tier.

**Boundaries (code fitness).**

- **3.43 Canon Decisions: actions out of the route.** B1, D4, T5.
  `services/lore/canonDecisionActions.ts` (one tested function per
  resolution), `useCanonDecisionActions`, `useCanonDecisionConsultation`;
  shared `buildCanonicalFactFromProposal` and `indexCanonicalFact`; delete
  the three non-transactional canon writers. Behavior-preserving.
- **3.44 Assistant turn planning out of the component.** B2. A plain
  function in `services/assistant/` returns clarify, direct answer,
  unverified answer, or provider request; the helpers move beside it.
  Behavior-preserving.
- **3.45 One way to create a World Bible record.** D3, B4, P1, P2. One
  service normalizes (including place rules), saves, writes aliases, and
  indexes; every creation path in the D3 table calls it. Portable import
  moves to a service and hook. Merge repoints `parentId`, `toId`, and
  `placeId` from source to target (behavior change, with tests). The small
  direct saves in B4 move into their neighbouring hooks.
- **3.46 One name matcher.** D5. An exact form and a Unicode-aware loose
  form in one module replace the copies; test a non-Latin place name.
- **3.47 Shared model-run hook for AI features.** B3. Feature tag in;
  `run`, budget, disclosure, and provider issue out. Each feature keeps its
  prompt and parser. Behavior-preserving.

**Size headroom (before the next feature that touches these files).**

- **3.48 Projects: backup import as its own hook and panel.** S2.
  `useProjectBackupImport` and `ProjectBackupImportPanel`; optionally
  `useProjectSeriesLinks`. Behavior-preserving.
- **3.49 World Bible imports: split the two pipelines.** S2.
  `useWorldBibleDocumentImport` and `useWorldBibleJsonImport`, saving
  through 3.45's service. Behavior-preserving.
- **3.50 Seam maps for the four baseline files.** S1. Plan only, as 3.32
  did: `ConsistencyEngineService.ts`, `EditorWithAI.tsx`, `AISettings.tsx`,
  `WorkspaceRoute.module.css`. Each map becomes its own slice.

The maps are in `docs/archive/baseline-seam-maps.md`, which has each seam's lines,
target file, and risks. All four slices preserve behavior and run the
full-coverage tier with no test changes beyond import paths. Each one
`--update`s the size baseline as its file shrinks. Suggested order: 3.58,
3.59, 3.57, then 3.60 at any time.

- **3.57 Consistency engine along its seams.** Move the name cue words,
  mention extraction, the scene presence check, and the unknown-name rules
  out of `ConsistencyEngineService.ts` into modules in
  `services/consistency/`. The engine keeps known-entity matching,
  `buildExtractedProposal`, and the class (about 300 lines). The new
  modules are not re-exported from `index.ts`.
- **3.58 Workspace editor along its seams.** Find in scene, scroll memory,
  review focus, the selection menu body, and the context popovers each
  become a hook or component beside `EditorWithAI.tsx` (about 400 lines
  left). Replace the two copies of reveal-below-the-toolbar with one
  helper. Rename `assets/components/AISettings.module.css` to
  `Editor.module.css`, since only Editor components import it.
- **3.59 AI Settings along its sections.** Provider setup, AI guardrails,
  prompt tools, and tool packs become sections beside `AISettings.tsx`,
  following `AISwitchesFields` and `AIActionsSection`, with hooks for
  provider setup and prompt tools. `withDefaultModes` becomes a pure
  service function. Use `utils/downloadJson.ts` instead of the local copy.
- **3.60 Split the Workspace CSS module along component seams.** As 3.32a:
  move rules into modules beside their components, including
  `GettingStartedGuide` in `Onboarding/`. Keep the route layout and shared
  modal shell in `WorkspaceRoute.module.css`, and do not copy a rule into
  two modules. Delete the about 130 lines of rules nothing uses, in their
  own commit. Take pixel-identical before/after screenshots in both themes
  and at 700px and 760px.

**Tidy-up (any time).**

- **3.51 Dead code sweep.** X1–X3. Delete the seven unimported files and
  the listed unused exports and the always-empty `permanentEffects` field;
  author decides on the rules-engine factory helpers.
- **3.52 One ZIP and DOCX reader; shared text helpers.** D6, D7. One
  `readZipEntry`; scene import uses `parseDocxFile`; one `hashString`, one
  HTML-to-text, one runtime-modifier builder, one location-category hint
  list, and typed `wbd:*` event names.
- **3.53 Scene review in one function.** D2. `reviewScene` in
  `services/consistency/` used by all four callers; settles whether the
  save path drops contradiction and state items.
- **3.54 Rules wizard on theme tokens.** Y1, Y2. Replace the wizard's 108
  hardcoded colours; extend the token test to `packages/rules-ui/src`; move
  the inline styles in the three named files to modules. Screenshots in
  both themes.
- **3.55 Architecture doc catch-up.** B6, P3. IPC channel list, the CSP
  paragraph and risk 7, and the ledger invariant reworded to say which
  fields of an accepted change are fixed and which may be updated.
- **3.56 State continuity reviews the draft, not the saved scene.** Found
  in 3.53. `findStateContinuityReviewItems` reads scene text from
  `sceneOrderDocuments`, so the draft refreshes show state findings for the
  last saved version, and a scene that was never saved gets none. Canon
  contradictions already read the draft. Fix in `reviewScene`: put the
  scene under review into the scene order in place of its saved copy (or
  append it). Behavior change, with tests for an edited draft and a new
  scene.
- **3.61 One download helper.** Found in 3.50. `utils/downloadJson.ts`
  has `triggerBlobDownload`, but `jsonTransfer.ts`, `projectBackupExport.ts`,
  `sceneExport.ts`, `portableData.ts`, and `AISettings.tsx` each keep their
  own copy of the link-click download. Point them at the util. Unit-only
  tier; behavior-preserving.

### Phase 3 — From the 2026-11-21 cleanliness review

Source: `docs/archive/architecture-review-2026-11-21.md` (audited
`9760aae`; line numbers drift). Each slice names the findings it closes; the
finding is the full prompt. Re-check it against current code before
building. Deferred from the review: K6 (shared dialog shell, unless
dogfooding finds a backdrop click losing work) and K7 (desktop policy parity
check, unless one of those files changes).

- **3.62 One character-category rule.** K1. One `kind`-based
  `isCharacterCategory` (keep `services/characters/characterIdentity.ts`);
  remove the copy in `worldBibleSummary.ts`, the name-guessing shadow in
  `WorkspaceReviewIssueItem.tsx`, the unused `CHARACTER_CATEGORY_HINTS`
  export, and the slug guesses in `worldBibleEntityPlans.ts`. The hint list
  in `inferLegacyCategoryKind` and the unknown-name category suggestions
  stay. Behavior change on purpose: the review list, the record editor, and
  first-name alias suggestions follow the category's kind. Tests with a
  character category named without hint words and a general one named with
  them.
- **3.63 Drop the write-only consistency log.** K2.
  - **Decided (author, 2026-11-21).** Drop it, do not cap it. Remove
    `saveProposal` and `saveGuardrailEvent` and their calls, then clear and
    delete the `consistency_proposals` and `consistency_events` stores in a
    schema migration.
  - **Verify.** Full-coverage tier; `DB_VERSION` changes, so run the
    packaged desktop E2E and grep for pinned versions.
- **3.64 Backup store list in one place.** K3. After 3.63. Declare the
  stores backups leave out next to `PROJECT_SCOPED_STORE_NAMES`, with a test
  that every project-scoped store is backed up or listed there.
- **3.65 Cleanliness tidy-up sweep.** K5, K8. Delete the dead and test-only
  exports; one `sanitizeFileNamePart`; settle the two `slugifyFieldKey`
  fallbacks (check non-Latin headings on re-import); the
  `ConsumableEffectEditor` lint warning; the `as any`; the scene drawer's
  inline styles. Found in 3.63: `npx tsc --noEmit -p cypress` in `apps/web`
  reports type errors in nine specs (redeclared constants, loose
  `cy.wrap` types) that no CI check runs, and `STORE_NAMES` in
  `cypress/support/commands.ts` is unused. Fix the errors, and add the
  check to CI only if it stays cheap. Found in 3.66 (author: add here):
  in `sceneRosterItemPlans.ts` a pickup links an unlinked compendium entry
  to its item record only when **save reusable** is ticked, while a use
  links it either way; make them agree, with a test. Unit-only tier except
  the drawer styles.
- **3.66 Scene item plans: one lookup.** K4. Decide the two edge cases
  first (missing subject; how the compendium definition is found), then
  share the common step in `sceneRosterItemPlans.ts` with tests for each.
  - **Decided (author, 2026-11-21).** A character no longer in the
    project is an error for pickups too, as it already was for uses. The
    compendium entry is the item resolver's exact match first, then the
    entry linked to the item record.

### Phase 3 — Desktop-only target

- **3.67 Desktop is the only shipped target: drop author-facing browser
  paths.** Raised 2026-12-05. The author decided the desktop app is the only
  supported target. The plain-browser build stays as a dev and test harness
  (decision record: "Supported targets" in `docs/architecture-review.md`).
  Several features still carry a browser version that authors will never
  see, and each new feature pays for it. Remove them; keep what the harness
  needs. Strictly no change to the packaged app's behavior.
  - **Provider keys in browser storage.** `services/llm/providerKeyStore.ts`
    falls back to `anthropic_api_key`, `openai_api_key`, and
    `gemini_api_key` in browser storage when `window.electronAPI` is
    missing. Cypress specs seed `anthropic_api_key` this way (for example
    `scene-drafts.cy.ts`, `character-lab.cy.ts`), so gate the fallback behind
    `import.meta.env.DEV` instead of removing it. The desktop app's one-time
    move of old browser-stored keys into the vault reads the same names and
    must keep working. Update the browser storage inventory in
    `docs/architecture-review.md`.
  - **Anthropic dev proxy.** `apps/web/proxy-server.ts` and the
    `http://localhost:3001/api/anthropic/stream` default in
    `services/llm/providers/anthropic.ts` exist only for streaming from the
    browser. Remove both if nothing in Cypress or the unit tests depends on
    them, and drop the **AI Proxy** block from `PROJECT_STATUS.md`. That also
    lets `express` and `cors` go if nothing else uses them.
  - **Storage persistence.** `services/backup/storagePersistence.ts` asks the
    browser to keep its data (`navigator.storage.persist()`) and the 4.93
    backup reminder warns when refused. In Electron it already returns
    `not-applicable`. Remove the browser path and its reminder copy.
  - **Browser-only copy.** Sweep author-facing strings and help topics for
    "browser", "web build", and "not offered in the browser" (for example
    the scheduled-backups note in `PROJECT_STATUS.md`) and drop what only
    explained the browser build. Downloads that use the browser download
    API inside Electron are not browser-only; leave them.
  - **Keep.** IndexedDB (it is the storage inside Electron too), the Vite dev
    server, the Cypress suite and its CI shards, and `window.electronAPI?`
    checks that let the harness run without the preload bridge.
  - **Re-check first.** Grep `apps/web/src` for `electronAPI`,
    `navigator.storage`, and `localStorage` key names to find paths this
    list missed, and report them.
  - **Verify.** Full verification tier, including the full Cypress run and
    the packaged desktop e2e. Update `PROJECT_STATUS.md` and
    `docs/code-tour.md` where they describe the browser build.

### Phase 4 — Places, positions, and maps (before beta)

Design: `docs/places-and-maps-brief.md` (3.37). Each slice follows the
State rules in `docs/architecture-review.md` and the trust boundary in the
brief's § 9: AI only proposes positions, places, parents, and connections.
Movement checks are review findings, never blocks.

- **4.76 Places: containment and connections.** Brief § 3. A location record
  may name one parent location (nested to any depth; cycles refused). Places
  may be linked by connections (kind, optional authored distance in the
  author's words plus a number and unit, optional travel times by mode,
  two-way unless marked one-way). Edit both in the World Bible location
  record. Project schema bump with migration and restorable backup per 4.2;
  portable export (4.29) and backups carry the new data.
  - **Verify.** Full-coverage tier; unit tests for cycle refusal and
    containment lookups; e2e for editing a parent and a connection.

- **4.27 Sheet-free descriptive state for general fiction.** Moved before
  the beta (author decision, 2026-11-08) so place positions (4.77–4.80)
  reach characters without a sheet. Build after 4.76 and before 4.77. Let
  canonical characters carry descriptive state (location, custody of named
  items, and later allegiance/disguise) without a ruleset or
  `CharacterSheet`: a minimal replay target keyed by World Bible entity id,
  the existing `location_set` / `inventory_*` commands only (through the
  3.34 kind modules), and the same accepted-ledger, scene-ordered,
  invalidatable rules as mechanics state. Do not add stats or resources to
  general fiction; this is descriptive state only.
  - **Decisions (author, 2026-11-11).** No stored starting state: a
    sheet-less character starts with no location and nothing held, and the
    author records their opening place and items in their first scene. So no
    schema bump, migration, or backup change (this replaces the earlier plan
    for one). Split in two PRs.
  - **4.27a Subjects in derivation, replay, and review.** A state subject is
    a sheet or a World Bible character without one. Derivation stops
    discarding sheet-less observations; the review queue previews them; 4.26's
    checks run for every project mode. Update `docs/domain-model.md` §3.
    Verify: full-coverage tier; replay tests for a sheet-less character
    beside a sheeted one; e2e for a General Fiction suggestion, acceptance,
    and conflict finding.
  - **4.27b Workspace surfaces.** The Workspace acquisition proposal (4.16b)
    and scene drawer recording gain the state-only path for sheet-less
    characters (turning on `canCaptureSelectionAsInventory` for General
    Fiction); the World Bible Continuity overview shows each character's
    current location and items held. Update the smoke procedures. Verify:
    full-coverage tier; e2e for the General Fiction acquisition proposal and
    the Continuity overview.

- **4.77 Places: positions refer to place records.** Brief § 3. Add an
  optional place record id to `location_set` (through the 3.34 kind modules;
  the name stays as label and fallback). One-time matching of existing
  free-text positions by name and alias where unambiguous; everything else
  stays text and is offered for review. The "two places at once" check and
  the existing location continuity check (1.2b, 4.26) become
  containment-aware and compare ids when both sides have one.
  - **Verify.** Full-coverage tier; replay tests for old free-text entries
    and new id entries side by side; migration test for the matching.
  - **Done.** The "two places at once" check is the 1.2b/4.26 static
    location check, now containment-aware. Unlinked names go to a World Bible
    review queue (link, create, or keep as text); new moves auto-link only on
    an exact single match. `WorldBibleRoute.tsx` is 608 lines.

- **4.78 Places: where-is-everyone view + movement checks.** Brief § 7.
  Show each character's position at a chosen scene and a character's path
  over a range of scenes, derived from the ledger by replay. Add review
  findings for a move with no connection or route and no travel cue
  ("teleporting"), and for a position that matches no place record (offer to
  create or link). No story time; the "too fast" check is not in scope.
  - **Verify.** Full-coverage tier; e2e for the view and each new finding.

- **4.79 Maps and placements (data, distance).** Brief §§ 4–5. Map records
  (name, optional image reference, distance unit, scale, optional parent
  placement) and placements (place, map, x, y). Author-set unit conversions.
  Distance service: authored connection, then route, then straight line,
  always returning its source; figures in different units without a
  conversion are shown side by side, never compared. No map surface yet;
  placements can be entered as numbers in the location record. Schema bump,
  migration, backup, and portable export as in 4.76.
  - **Verify.** Full-coverage tier; unit tests for each distance source,
    cross-map distance through parent placements, and unit conversion.

- **4.80 Map surface: image import, pins, scene view, export.** Brief § 8.
  Import an image as a map background (size limit with a clear message;
  backups, vaults, and export carry it). Pin place records onto it to create
  placements, show who is where at a chosen scene, and export the pinned map
  as an image. No drawing tools. Follows the Design System in
  `docs/product-blueprint.md`; keyboard-usable pin placement.
  - **Verify.** Full-coverage tier; e2e for import, pin, scene switch, and
    export; screenshots at desktop and ≤620px, light and dark.

- **4.81 Grid and hex maps.** Brief § 4. Optional per-map grid or hex
  setting; distance on that map is counted in squares or hexes. For dungeon
  and tactical maps in LitRPG and later Game Simulation.
  - **Verify.** Full-coverage tier; unit tests for grid and hex distance.

### Phase 4 — Post-beta context candidates

- **4.82 Ordinary assistant rolling summaries.** Follow-up accepted from
  Slice 1.6's deterministic baseline: the ordinary assistant keeps only
  recent complete turns within a 512–6,000-token budget and drops older
  turns, while Character Lab already has an author-visible compression
  pattern. Generalize that pattern without changing the saved transcript.
  - **Behavior.** When earlier completed turns no longer fit, offer an
    author-invoked summary; keep at least the two newest complete turns
    verbatim. Show the bounded summary, the turns it covers, and an editor.
    It is working conversation context, never canon, never a Source Note,
    and never a manuscript edit. Removing it restores the original turns to
    prompt eligibility. Do not summarize discarded alternative replies.
  - **Safety.** The request sends only the covered conversation. Validate
    deterministic word/character limits, source turn ids, and a conversation
    revision before using the result; if the transcript changes during the
    run, keep the old state and ask the author to retry. A failed or stopped
    summary leaves the full history unchanged. Follow the AI coaching switch,
    route disclosure, Stop, and consultation accounting.
  - **Persistence decision.** Start session-local, matching Character Lab.
    Do not persist summaries across restart until beta evidence shows that
    long-lived assistant conversations are an author workflow rather than
    disposable help.
  - **Order.** After the relevant 3.32 assistant/context-drawer seam is
    stable. Promote before beta only if the resumed 1.1 run demonstrates
    material loss of conversation continuity.
  - **Verify.** Full-coverage tier. Unit tests for threshold, source coverage,
    extension, edit bounds, transcript races, failure/Stop, and prompt
    substitution; UI test that the author can inspect, edit, remove, and
    regenerate the summary while the visible transcript remains intact.

- **4.83 Source-linked scene digest pilot.** Experimental follow-up from
  Slice 1.6. Determine whether model-proposed scene digests improve evidence
  recall beyond indexed context before changing the production Project memory
  feature or bundling a generator.
  - **Corpus and comparison.** Extend the 1.6 harness with a representative,
    rights-safe fixture covering end-of-scene facts, distant recall, evolving
    relationships, character knowledge, revisions, and project isolation.
    Compare indexed context alone, today's 500-character extracts, and
    generated digests. Measure relevant-evidence recall, unsupported claims,
    selected context tokens, source coverage, local latency, and invalidation;
    keep generation quality separate from retrieval quality.
  - **Prototype.** Use an explicitly selected model already installed in
    verified private-local Ollama or a loopback OpenAI-compatible server. No
    download, bundled generator, hosted fallback, or permanent background
    model. Candidate fields are events/decisions, participants, state changes,
    knowledge gained, promises/open threads, and exact evidence spans.
  - **Trust boundary.** Digest records are derived, non-canon, and carry
    project id, scene id, source revision/hash, route/model provenance, and
    validation status. Deterministic code validates the response schema,
    evidence spans against source text, referenced entity ids, bounds, and
    source revision. An edit invalidates the digest. No output writes to
    canon, mechanics, state, or production memory in this slice.
  - **Decision gate.** Produce a go/no-go result for a production digest
    feature and a named `memory-extraction` route. Consider a bundled
    quantized generator only if the pilot shows material value and separately
    installed local models prove an unacceptable dependency. Do not schedule
    either merely because the prototype runs.
  - **Verify.** Tooling or unit-only tier while the prototype remains outside
    production behavior; use the full-coverage tier if shared runtime,
    persistence, provider, or prompt-assembly code changes. Record the exact
    fixture revision, model, quantization, context, hardware, settings, and
    measured outputs for reproducibility.

- **4.84 Workspace dialogs open above the context drawer.** Found while
  building 4.27b. Dialogs opened from the Workspace context drawer render
  underneath it: `.modalOverlay` uses `z-index: 1000` and the drawer's
  `.contextOverlay` uses `1250` (`WorkspaceRoute.module.css`). Below roughly
  1,200px wide, the open drawer covers part of the dialog. In the scene
  roster, `Record change here` hid the change dialog's Location field at
  1,000px. Affected: the positioned change dialog (`Record change here`,
  `Consume here`, timeline `Edit` and expiration) and the selection item
  capture dialogs when the drawer is open. Check every Workspace dialog that
  can open while the scene or context drawer is open. Fix the stacking order
  so a dialog always sits above both drawers and below nothing it should
  cover (the consistency popover is `1300`). Prefer one shared layer scale
  over another one-off number. Focus trap, Escape, and focus return to the
  drawer control must keep working.
  - **Verify.** Fast battery plus the Workspace Cypress specs; e2e at
    1,000px wide that opens `Record change here` from the scene roster with
    the drawer open and types into the dialog without forcing. Then remove
    the wide-viewport workaround in `general-fiction-state.cy.ts`.

- **4.85 Corkboard planning chat (read-only).** From the 2026-11-22
  dogfood run. Today no AI surface reads the outline: the Writing coach sees
  only deterministic dashboard measurements
  (`summarizeStoryDashboardForCoach`), Draft this scene reads one linked
  card's summary and plot points (`sceneGoalFromCards`), and the Workspace
  assistant never reads chapter cards. The author wants to talk through the
  chapter arc and plan individual scenes.
  - **Behavior.** A chat panel on the Corkboard with a scope picker: **Whole
    board** (every chapter card in order: title, status, summary, plot
    points, linked scene titles and word counts) or **This card** (that card
    in full plus its neighbours' titles and summaries). Retrieved World Bible
    records and accepted facts join through the existing assistant retrieval,
    labeled by trust tier as in the assistant. Scene prose is not sent by
    default; at most a bounded excerpt of linked scenes, disclosed.
  - **Trust boundary.** Read-only. Replies are conversation, never canon, card
    edits, or manuscript text; nothing on the board changes from this slice.
  - **AI plumbing.** Follows the AI coaching switch. Requests go through
    `useFeatureModelRun` under a new `ConsultationFeature`
    (`corkboard-planning`), with route disclosure, Stop, and consultation
    accounting. Conversation is session-local and project-scoped, like the
    Workspace assistant.
  - **Also fix (small).** Say what a card is in the Workspace corkboard
    dialog: a card is the plan, scenes are separate documents, and Link
    current scene links the open document. The fixture's one-scene-per-
    chapter import made linking look like it attached the whole chapter.
  - **Verify.** Fast battery plus Corkboard Cypress specs. Unit tests for the
    prompt builder (both scopes, ordering, empty plot points, missing linked
    scenes, size bounds) and that no write path is reachable; e2e with a
    stubbed provider that asks a question in each scope.

- **4.86 Planning chat proposes outline changes.** After 4.85. A **Propose
  changes** action on a planning-chat reply asks the model for structured
  edits, shown through `AIProposalPreview` and accepted one at a time.
  - **Proposal kinds.** Board: reorder cards, add a chapter card, revise a
    card summary. Card: add, revise, or reorder plot points. Scenes: split a
    card's plot points into planned scenes with goals; accepting one creates
    an empty scene linked to the card (the existing Create linked scene path),
    ready for Draft this scene or writing.
  - **Validation.** Deterministic code checks the response schema, that every
    referenced card, plot point, and scene id exists in this project and is
    unchanged since the proposal was made (revision check), and length
    bounds. Invalid or stale proposals are dropped with a plain message.
    Accepted edits go through `useWorkspaceCorkboard`'s existing card and
    plot-point actions; no new persistence path. Nothing touches canon,
    mechanics, state, or scene prose.
  - **Verify.** Full-coverage tier. Unit tests for the parser and validator
    (unknown ids, stale revision, oversized text, mixed valid/invalid
    batches); e2e that accepts one proposal of each kind and dismisses one,
    and that the board is unchanged until acceptance.

- **4.87 Export a chosen set of characters.** From the 2026-11-22 dogfood
  run. Character packages (More → Character packages) offers only
  **Export all characters** / **Export all with sheets**; one character
  exports from its World Bible detail. There is nothing in between. The
  service already takes a subset (`exportCharactersJson({entityIds})` in
  `services/characters/characterTransferService.ts`); only the route lacks a
  picker.
  - **Behavior.** On `CharacterPackagesRoute`, a searchable checklist of the
    project's World Bible characters (name, aliases, whether a sheet exists)
    with Select all / Clear, a selected count, and **Export selected** (with
    and without sheets). Keep Export all as is. Records still in the
    `Needs canon link` queue are listed but not selectable, with the reason,
    matching the existing export rules.
  - **Also fix (copy).** The lead says what packages are for: copying
    characters into another project, for example a standalone book or a
    new project that reuses a cast. For a series that shares one world, point
    to **Parent project** on Projects, which shares canon read-only instead of
    copying it (`docs/domain-model.md`: inheritance covers canon only, not
    sheets or state).
  - **Verify.** Fast battery plus the character-package Cypress coverage.
    Unit test that the route passes exactly the selected entity ids; e2e that
    exports two of three characters and re-imports the file into a second
    project with only those two present.

- **4.88 Feature toggles that fit the project mode.** From the 2026-11-22
  dogfood run: Settings → Feature Toggles shows four checkboxes even in a
  General Fiction project, where all four default off and the mode already
  decides what the project is.
  - **Correction (2026-11-24, while implementing).** This finding was
    wrong: `CompendiumRoute` reads both flags (Settlement/Zone gates the
    world-systems tab, settlements, zone progress, and party synergies;
    Runtime Modifiers gates crafting modifiers). Author decision: keep all
    four toggles, each with a sentence on what it shows; the General
    Fiction behavior below still applies.
  - **Found while checking.** Two of the four do nothing.
    `getProjectCapabilities` (`projectMode.ts`) computes
    `canUseRuntimeModifiers` and `canUseSettlementAndZoneSystems`, but no
    component, hook, or command reads either. **Enable Game Systems** gates
    sheets, Compendium, stat pins, and Workspace mechanics; **Enable Rule
    Authoring** gates the Ruleset route.
  - **Behavior.** Remove the two dead toggles from the UI and the capability
    type; keep their stored values readable so old settings and backups still
    load (no schema change). In General Fiction, replace the section with one
    line: mechanics and rulesets are off in this mode; switch Project Mode to
    LitRPG to use them. If a General Fiction project already has either
    remaining toggle on, keep showing the toggles so the author can turn them
    off. LitRPG keeps both, with one sentence each on what they show.
    Author decision (2026-11-22): hide in General Fiction, not a collapsed
    Advanced disclosure; the replacement line must say how to turn
    mechanics on (switch Project Mode to LitRPG).
  - **Verify.** Fast battery. Unit tests that capabilities no longer expose
    the removed flags and that old settings with them still normalize; route
    test for both modes, including General Fiction with Game Systems on.

- **4.89 Spacing pass: stacked controls and inline labels.** From the
  2026-11-22 dogfood run.
  - **Known case.** Settings → Reading & Editor: the **Source Notes open in**
    buttons sit flush against the Inline feedback box below.
    `.sectionBody` (`styles/SettingsRoute.module.css`) is a plain block, and
    `EditorAppearanceControl`'s container has no bottom margin. Make section
    bodies a flex column with one gap so stacked controls are spaced
    consistently, and drop the one-off margins that then double up.
  - **Known case 2 (screenshot 2026-11-22).** Settings → **Highlight
    visibility**: the select sits on the same line as its label with no gap.
    `.fieldLabel` is `display: block`, so the inline select follows the text;
    its `margin-top: 0.35rem` shows the intent was a stacked label. Make
    `.fieldLabel` a flex column with a small gap; this also fixes **Mode**
    under Project Mode and the other Settings `fieldLabel` uses. The Settings
    `.helperText` under a field should keep a little space from the field above.
  - **Sweep.** Check the other `fieldLabel` classes (Projects, backup import,
    Source Note editor) for the same inline pattern and fix with the same
    rule, not per-field margins. No spacing tokens exist in `theme.css`; add
    shared ones only if more than one file needs the value.
  - **Verify.** Lint and unit tests; before/after screenshots of each fixed
    screen in both themes at desktop and narrow widths.

- **4.90 Editor text options: paragraph style, narrow width, more fonts.**
  From the 2026-11-22 dogfood run; the author wants each one switchable.
  Today Settings → Editor Appearance offers font size, text style (serif,
  sans, dyslexia-friendly), width (Focused 760px, Wide 980px), line spacing,
  surface, and the Source Notes view. Each is a `data-*` attribute on the
  root that sets a CSS variable (`AccessibilityContext`, `styles/theme.css`),
  saved in `localStorage` (per device, not per project). Follow that pattern.
  - **Paragraph style.** Spaced (today: a blank line between paragraphs) or
    Indented (first-line indent, no gap between paragraphs, no indent on the
    first paragraph after a heading or scene break). Applies to the
    manuscript and Source Notes visual editors only; export is unaffected.
  - **Width.** Add **Narrow** (about 640px) before Focused and Wide.
  - **Fonts.** Add a few more bundled-or-system stacks (for example a
    monospace and a second serif), plus **Custom**: a typed font-family name
    the computer already has, with a live preview line and a fallback to the
    current stack when the font is missing. A system font picker
    (`queryLocalFonts`) only if it works in the Electron renderer without a
    new IPC channel; otherwise the typed name is enough.
  - **Verify.** Fast battery. Unit tests for storage defaults and unknown
    stored values; screenshots of each option in both themes; e2e that a
    choice survives reload.

- **4.91 Focus mode.** From the 2026-11-22 dogfood run. A Workspace toggle
  (button, command palette entry, keyboard shortcut, and Escape to leave)
  that hides the navigation rail, scene list, context drawer, and editor
  toolbar, leaving the scene and a minimal word count. Remembered per device
  like the appearance settings, with an option in Editor Appearance for
  whether it starts on.
  - **Rules.** Nothing is lost while hidden: autosave, review, and
    highlights keep running (highlights follow the existing visibility
    setting). Dialogs and the selection menu still open. Hovering or moving
    to the left edge does not reveal the rail; leaving is explicit.
    Accessible: the toggle's state is announced, focus stays in the editor.
  - **Verify.** Fast battery plus Workspace Cypress specs; e2e that enters
    focus mode, types, leaves with Escape, and finds the text saved and the
    panels restored as they were.

- **4.92 Typewriter scrolling.** From the 2026-11-22 dogfood run. An Editor
  Appearance option that keeps the line being typed at a fixed height
  (about a third of the way down) by scrolling the editor as you type or
  move the caret, in the manuscript editor. Off by default.
  - **Rules.** Scroll only on typing and keyboard caret moves, never on
    mouse selection or when the author scrolls away to read; add bottom
    padding so the last line can reach the fixed height. Respect
    `prefers-reduced-motion` (jump, do not animate). Works in focus mode.
  - **Verify.** Unit test for the scroll target calculation; e2e in a long
    scene that the caret line stays within a band while typing and that a
    manual scroll is not undone until typing resumes.

- **4.93 Backup reminder.** From the 2026-11-22 dogfood run. Projects
  save continuously to IndexedDB in the app's data folder, but the only copy
  outside it is a manual **Export Backup**, and nothing reminds the author.
  The only automatic backups are the pre-migration ones, kept in the same
  database. A lost or wiped data folder loses every project.
  - **Behavior.** Record when each project was last backed up (export
    succeeded; later also 4.94's automatic runs) on the project record, and
    carry it through backup/restore. Projects shows **Last backup: 9 days
    ago** / **Never backed up** on each project card. After a threshold
    (default 7 days, and only once the project has real content) a quiet
    reminder appears on Projects and at the top of the Workspace with
    **Back up now** (the existing export dialog) and **Remind me later**
    (snoozes for a day). Never modal, never blocks writing. Settings sets the
    threshold or turns reminders off.
  - **Browser.** The web build also calls `navigator.storage.persist()` once
    and, if refused, says in the reminder that the browser may clear data.
  - **Verify.** Fast battery. Unit tests for the threshold, snooze, empty
    projects, and the timestamp surviving backup/restore; e2e that exporting
    clears the reminder.

- **4.94 Scheduled automatic backups to a chosen folder (desktop).** After
  4.93. Settings → Backups: choose a folder (for example one synced by
  iCloud Drive, Dropbox, or OneDrive), a schedule (daily, or on quit), and
  how many copies to keep per project (default 10).
  - **Behavior.** On schedule, for each project with changes since its last
    backup, build the same snapshot as **Export Backup** and write
    `<project>-backup-<date-time>.zip` into `<folder>/<project>/`, then prune
    the oldest beyond the limit. Runs in the background without blocking
    writing; the result (time, file, or a plain error such as folder missing)
    shows in Settings and updates 4.93's last-backup time. A missing folder
    pauses backups and the 4.93 reminder says why.
  - **IPC.** One narrow channel: the renderer sends bytes and a file name;
    the main process writes only inside the folder the author picked through
    a native dialog (stored in the data folder, path-checked so names cannot
    escape it), and prunes only files matching the backup name pattern. No
    general file access.
  - **Protected projects.** The passphrase is never stored, so a locked
    project cannot be backed up and an encrypted copy cannot be made
    unattended. Author decision (2026-11-22): skip protected projects, list
    them as skipped in the run result, and keep them on 4.93 reminders. A
    per-session backup passphrase was considered and not chosen.
  - **Browser build.** Not offered; 4.93 reminders cover it.
  - **Verify.** Full-coverage tier plus desktop unit tests for the path
    guard and pruning; packaged desktop e2e that a scheduled run writes a
    restorable backup, that restore of it matches the project, and that
    pruning keeps the newest N.

- **4.95 Scene snapshots: save, compare, restore.** From the 2026-11-22
  dogfood run. There is no version history for scenes: the editor's undo
  lasts only for the session, the only automatic copies are pre-migration
  backups, and Export Backup feels final. The model is Scrivener's
  snapshots.
  - **Behavior.** **Take snapshot** on a scene (button, command palette, and
    shortcut) saves its full text with a time and an optional name ("Draft 1",
    "before cutting the dream"). Automatic snapshots, marked as such: before
    any AI replacement is applied (the scene revision preview), before
    restoring another snapshot, and the first time a scene is edited each day.
    A **Snapshots** panel lists them per scene; selecting one shows it
    read-only beside the current text, with a **Compare** toggle that marks
    words added and removed since the snapshot. **Restore** replaces the
    scene text after taking an automatic snapshot of the current text, so a
    restore is itself undoable. **Copy** puts a snapshot's text on the
    clipboard to salvage a passage without restoring. Named snapshots are
    kept until deleted; automatic ones are pruned to the newest 20 per scene.
  - **Trust and data.** Snapshots are the author's own text, never canon,
    never sent to AI or used in review or retrieval. Restoring triggers the
    normal re-review of the scene like any edit. New project-owned store:
    carried by backup/restore and project deletion (one list, per 3.64),
    covered by vault protection, and counted in the backup size.
  - **Verify.** Full-coverage tier; DB_VERSION bump, so packaged desktop e2e
    and a grep for pinned versions. Unit tests for the word diff, pruning,
    and restore-takes-a-snapshot; e2e that takes, compares, restores, and
    then restores back.

- **4.96 Draft milestones.** After 4.95. **Save draft milestone** on the
  Workspace (and Projects) takes a named snapshot of every scene at once
  ("Draft 1 complete") and records the milestone with its date, scene count,
  and word count. A **Drafts** list shows milestones; opening one shows the
  manuscript as it was, read-only, with per-scene compare against now, and
  **Export this draft** (the existing manuscript export, from the milestone's
  text). Restoring a whole milestone is not offered; restore scene by scene
  through 4.95, so a draft can never silently overwrite later work.
  Milestones keep their snapshots out of automatic pruning.
  - **Deleted scenes.** Author decision (2026-11-22): deleting a scene keeps
    its snapshots, so an author can go back on a bad decision. 4.95 already
    keeps them, takes a `before-delete` snapshot of the scene's last text,
    and stores the scene title on each snapshot. 4.96 makes them reachable: a deleted scene that has
    snapshots is listed (with its title as of its newest snapshot), and
    restoring one recreates the scene from that snapshot.
  - **Verify.** Fast battery plus Workspace Cypress; e2e that saves a
    milestone, edits two scenes, opens the milestone, sees the old text, and
    exports it.

- **4.97 Rewrite beside the original.** After 4.95. Select a passage and
  choose **Rewrite beside original** (selection menu and command palette).
  A split view shows the original passage read-only on one side and an
  editable copy on the other; the rest of the scene stays in place. **Use
  rewrite** replaces the passage (after an automatic 4.95 snapshot);
  **Keep both** saves the rewrite as a named alternative on the scene to come
  back to; **Discard** closes it. Saved alternatives list in the Snapshots
  panel by passage. No AI involved; the existing AI selection actions may
  later open their output in the same view.
  - **Rules.** If the original passage changes while the rewrite is open,
    **Use rewrite** asks again rather than replacing the wrong text (the
    same stale-range check as the scene revision preview). Undo after
    **Use rewrite** restores the original.
  - **Verify.** Fast battery plus Workspace Cypress; e2e that rewrites a
    paragraph, keeps both, comes back, and uses the alternative; unit test
    for the stale-range refusal.

- **4.98 Settings hints that follow the choice; export paragraph style.**
  Pre-beta. From the 2026-11-28
  dogfood run. Settings → Reading & Editor → Highlight visibility shows the
  same hint (about Hidden while typing) for every mode. Show one line per
  mode: Visible (full highlights), Subtle (lighter underlines, still
  clickable), Hidden while typing (back after a short pause). Do the same
  for the Paragraphs hint, and reword it so it does not read as a
  limitation: this is how the editor looks on this device; exports use their
  own layout. Sweep the other Editor Appearance choices for static hints
  that describe only one option.
  - **Export paragraph style.** EPUB and DOCX export get a Paragraphs
    choice, **Indented** (default) or **Spaced**, kept separate from the
    editor setting (author decision, 2026-11-28: spaced paragraphs suit
    neither publishers nor book readers). Indented means a first-line
    indent and no gap, with no indent on the first paragraph after a
    heading or scene break. EPUB does it in `book.css` with a class on
    first paragraphs; DOCX through the paragraph style (Normal with a
    first-line indent, plus a no-indent style), not direct formatting.
    Markdown export is unchanged. The choice is remembered per project.
  - **Verify.** Fast battery; a component test that the hint changes with
    the selection; `sceneExport` unit tests for both styles in both formats
    (CSS rules, `w:ind` in the styles part, first paragraph after a heading).

- **4.99 Batch import: heading choices across drafts.** From the 2026-11-28
  dogfood run. When several documents are imported into one category, a
  heading choice (send to a field, new field, skip) is saved on one draft
  only; the other drafts pick up a new field only after the first one is
  imported.
  - **Apply to matching headings.** After a destination change, offer
    **Apply to N other drafts with this heading** (same heading text, same
    category, not yet imported, not changed by hand on that draft). One
    click updates them; the per-draft choice stays editable.
  - **Import without opening.** Add **Import** beside **Import and open**
    on each card, so finishing one draft does not open the full record
    editor. After either, keep the place in the list: scroll and focus move
    to the next draft still to import, and imported cards collapse to their
    one-line summary.
  - **Rules.** Nothing is saved until a draft is imported (unchanged). A
    planned new field is still created once, by whichever draft imports
    first.
  - **Verify.** Fast battery; hook unit tests for apply-to-matching
    (skips hand-changed and imported drafts); Cypress batch import of three
    documents sharing a heading.

- **4.100 Character images.** From the 2026-11-28 dogfood run; this is
  the parked "Images" backlog item (2026-10-06), now with dogfood evidence.
  **Pre-beta** (author decision, 2026-11-28). Split while building (it
  was larger than M): **4.100a** is storage, backups, vaults, merge and
  delete, and the record's Images panel with list portraits; **4.100b** is
  character card PNG import and export and character packages. One
  or more images on a World Bible record (characters first, any category
  allowed), with one chosen as the portrait shown on the record and in
  pickers. Stored in the project the way map images are (4.80: data URL
  with type, size, dimensions), carried by backup, restore, vaults, and
  character packages. Display only: AI surfaces do not see images.
  - **No size limit** (author decision, 2026-11-28). Still show each
    image's size and the record's total, and fail with a clear message if
    the browser or disk refuses the write (storage quota), never silently.
  - **Character cards keep their portrait** (author decision,
    2026-11-28). Importing a card PNG stores the PNG as the record's
    portrait; remove the dialog line saying the portrait is not imported.
    Card export writes the chosen portrait as the card image.
  - **Verify.** Fast battery plus World Bible Cypress; backup round trip and
    package export/import keep images; DB version bump rules if the schema
    changes.

- **4.101 DOCX manuscript format.** Pre-beta (author decision,
  2026-11-28); after 4.98. A **Manuscript format** option on DOCX export for
  submitting to agents and publishers: standard manuscript format through
  real Word styles (so a typesetter can restyle it), not direct formatting.
  12pt Times New Roman or Courier, double spacing, 1" margins, first-line
  indent with no gap, scene breaks as a centered `#`, each chapter starting
  on a new page, and a header with author surname, short title, and page
  number. A title page with the author's name and contact block, title, and
  approximate word count (rounded, as agents expect). Author name and
  contact come from a small form remembered per project; nothing is sent
  anywhere.
  - **Rules.** Scene titles and numbering are left out of the body in this
    format (today's DOCX export prints "1. Title" headings); chapters keep
    their headings. Manuscript text is unchanged; only layout differs.
  - **Verify.** Fast battery; `sceneExport` unit tests on the styles part,
    section properties (margins, header), scene-break paragraphs, and word
    count rounding; open a sample in Word and LibreOffice and attach
    screenshots.

- **4.102 World Bible record: Images at the top.** Pre-beta (author
  decision, 2026-12-05). From the 2026-12-05 dogfood run. On an open record the **Images** panel
  (`RecordImagesPanel`) sits below the form and its Save button
  (`WorldBibleRecordEditor.tsx`), so a long character or item record hides
  it. Move it to just under the heading row, above the AI helper and fields,
  for every category.
  - **Rules.** The panel stays outside the record `<form>` (its file input
    and buttons must not submit the record), so split the form or render the
    heading row above it rather than nesting the panel. Still shown only for
    a saved record (`editingId`); a new record shows nothing there. Same
    panel on every character detail section.
  - **Verify.** Fast battery; the 4.100a Cypress spec for images still
    passes; before/after screenshots of a character and an item record.

- **4.103 Find in scene: Next and Previous scroll to the match.** Bug from
  the 2026-12-05 dogfood run: a search found 18 matches and showed the
  first, but **Next** selected the following match without scrolling to
  it (typewriter scrolling was on).
  - **Likely cause (read from code, not yet reproduced).**
    `useCurrentSceneFind` selects the match with ProseMirror's
    `scrollIntoView()`, then calls `revealEditorPosition`. ProseMirror's
    `scrollToSelection` does nothing when the page's text selection is
    outside the editor, and here focus is in the find bar. Then
    `revealEditorPosition` (`hooks/useEditorScrollMemory.ts`) only scrolls
    **up**, for a match above the visible area, so a match below it is never
    shown. Typewriter scrolling is probably not involved: its hook acts only
    on key presses while the editor has focus. Confirm with it off.
  - **Fix.** Make the reveal also scroll down when the position is below the
    visible area, to the same top offset. Check the other caller,
    `useEditorReviewFocus`, which shares the function and may have the same
    bug. With typewriter scrolling on, placing the match a third of the way
    down would match typing; optional.
  - **Verify.** Fast battery; a Cypress case in
    `workspace-continuity-find.cy.ts` on a scene longer than the view: Next
    and Previous each bring the active match into view, with typewriter
    scrolling off and on.

- **4.104 Spell check in the editors.** Pre-beta (author decision,
  2026-12-05). From the 2026-12-05 dogfood run: there is no spell checker.
  The manuscript editor turns Chromium's off (`TipTapEditor.tsx`,
  `spellcheck="false"`, from `e4a8fd9`). Other fields show the system's
  underlines but offer no suggestions, because the app builds no context
  menu for them. Desktop only (architecture-review "Supported targets").
  Rewritten 2026-12-21: the app owns the checker and the dictionary
  (author decision), so no platform checker is used.
  - **Why not Electron's built-in checker.** Adding a word through it writes
    to the system's user dictionary on macOS and Windows, which is global
    and outlives the project, so canon names would pollute it. On Linux it
    downloads Hunspell dictionaries from Google's CDN, which the privacy
    promise does not allow without asking.
  - **Checker.** A Hunspell-compatible checker bundled with the app, with a
    bundled English dictionary, registered in each window with
    `webFrame.setSpellCheckProvider`. Chromium still draws the underlines;
    the app decides which words are wrong. Turn off Electron's own checker
    so nothing is downloaded and the system dictionary is never read or
    written. The renderer content security policy already allows
    WebAssembly. Same on every platform.
  - **App dictionary.** Three word sources, checked in this order:
    1. **Canon names.** Names and aliases of the project's World Bible
       records, refreshed when a record is saved. Never written to any
       dictionary file.
    2. **The author's words.** **Add to dictionary** saves a word to an app
       word list in the data folder, for all projects, and Settings lists
       them so one can be removed.
    3. The bundled dictionary.
  - **Spike first, and report before building.** On the packaged app on
    macOS and Windows:
    - Does `setSpellCheckProvider` still work in Electron 43, from the
      preload with context isolation on?
    - Do underlines appear in the TipTap editor once `spellcheck="false"`
      is removed?
    - Are suggestions fast enough (under about 100 ms for a typical
      misspelling)? If not, compute them off the main thread.
    - Is the dictionary's license compatible with a paid app, with its
      notice included?
    - How much does the app grow?
  - **Suggestions in the manuscript editor.** Right-click on a selection
    already opens the AI selection menu (`useEditorSelectionMenu`), and on
    macOS a right-click selects the word under it. When the selection is
    one misspelled word, show up to five suggestions and **Add to
    dictionary** at the top of that menu. Apply a suggestion as an editor
    transaction, so it can be undone.
  - **Other fields** (Source Notes, World Bible text areas): a small native
    menu from the main process `context-menu` event with the app's
    suggestions, Add to dictionary, and Cut/Copy/Paste, shown only when the
    renderer did not already handle the right-click. Add any new channel to
    the IPC table.
  - **Setting.** Settings → Reading & Editor: **Check spelling**, on by
    default, per device. Off removes underlines and suggestions everywhere.
  - **Out of scope.** Languages other than English, grammar checking, and
    per-project word lists.
  - **Verify.** Fast battery; unit tests for the word-source order and the
    menu's suggestion section; packaged desktop e2e on macOS and Windows: a
    misspelled word in a scene shows suggestions and one replaces it (Undo
    restores it); a character's name is not underlined; Add to dictionary
    survives a restart and leaves the system dictionary unchanged; the
    setting turns underlines off. Screenshots on macOS and Windows.
  - **Spike result (2026-12-21/22, draft PR #185, closed).** The provider
    works in Electron 43 on macOS and Windows, packaged. The checker is
    nspell 2.1.5 (MIT) with dictionary-en 4.0.0 (SCOWL, MIT and BSD; its
    license file ships beside it in the app). It runs in the main process,
    because the sandboxed preload cannot load it, and the preload's provider
    sends words over IPC. The dictionary loads in about 35 ms (84 ms on the
    Windows runner), a batch checks in under 0.5 ms, a suggestion takes about
    1 ms, and the app grows by 603 KB. typo-js was rejected: suggestions took
    up to 432 ms. Chromium fills `misspelledWord` on right-click but no
    suggestions, so the app supplies them.
  - **As built.** How Chromium behaves shaped three choices:
    - It checks the whole scene when the author clicks into the editor, then
      only text that changes, and never checks again on its own. So
      spellcheck stays off until the open project's names reach the checker.
      A name saved mid-session is accepted from then on; a copy already
      underlined clears when that text is edited.
    - Add to dictionary saves the word, then types it over itself so
      Chromium checks it again and the underline clears.
    - The halves of contractions Chromium sends apart (`doesn`, `ve`), a
      possessive of a name or added word (`Sera's`), and words with digits
      are accepted. Two swapped neighbouring letters (`teh`) are suggested
      first, which nspell alone misses.
    - The selection menu now refits when it grows and keeps clear of the
      side rail, which covered its first suggestion.

- **4.105 Passage alternatives: clear names and a one-step Use this
  version.** Pre-beta (author decision, 2026-12-05). From the 2026-12-05
  dogfood run. The author rewrote a passage
  in the 4.97 panel, chose **Keep both**, and expected the scene to show the
  rewrite. It did not: Keep both only saves the rewrite as a passage
  alternative in Snapshots and leaves the scene unchanged. Putting it in
  later takes **Snapshots → Passage alternatives → Open beside original**,
  then **Use rewrite**, and nothing on screen says so.
  - **Rename.** **Keep both** becomes **Save as alternative** in
    `PassageRewritePanel.tsx`, its stale-passage alert, the help topic, and
    `docs/status-writing-workspace.md`. After saving, a status message says
    where it went ("Saved under Snapshots → Passage alternatives; the scene
    is unchanged").
  - **Use this version.** Each alternative in `WorkspaceSnapshotsModal.tsx`
    gets **Use this version**, which does what **Use rewrite** does in one
    step: same automatic "before a rewrite was used" snapshot, one change
    that Undo reverses, and the same refusal when the original passage is
    not in the scene exactly once (then point to **Open beside original**).
    Close the dialog and select the new passage.
  - **Out of scope.** Switching back and forth between versions in place,
    or showing which version is current.
  - **Verify.** Fast battery; extend the 4.97 Cypress spec: Save as
    alternative leaves the scene unchanged and says where it went; Use this
    version replaces the passage, Undo restores it, and a passage edited
    since is refused.

- **4.106 World Bible small fixes: clipped section pill, onboarding copy.** Pre-beta (author
  decision, 2026-12-21).
  From the 2026-12-21 dogfood run. Two unrelated one-file fixes.
  - **Clipped pill.** On a character record, the selected section pill
    (Canon, Notes, ...) loses its top border. Cause (read from the CSS):
    `.characterDetailTabs` in `WorldBibleCharacterSections.module.css` sets
    `overflow-x: auto`, which also clips vertically, and the active and
    hovered pills move up 1px with no padding above them. Add top padding to
    the row; keep the sideways scroll for narrow widths.
  - **Onboarding copy.** The World Bible rail's **Onboarding** panel
    (`WorldBibleCategoryRail.tsx`) says "Start here when you need stable
    canon before writing", which reads as if canon matters only before
    drafting. Proposed: "The World Bible holds your story's canon: the facts
    that should stay true. Add to it before you write, while you draft, or
    when you revise. To begin, add only the records your next scene needs."
  - **Verify.** Fast battery; before/after screenshots of the pill row with
    the first and a later pill selected, and hovered, in light and dark.

- **4.107 Tooltips for Workspace controls.** Pre-beta (author
  decision, 2026-12-21). From the 2026-12-21 dogfood
  run: the snapshot buttons may not be understood. In
  `WorkspaceEditorFooter.tsx`, **Take snapshot** has a native `title` that
  only repeats its label and shortcut, and **Snapshots**, **Extract
  memory**, **Promote scene to parent**, **Scratchpad**, **Corkboard**,
  **Scenes**, and **Context** have none.
  - **Component.** One shared tooltip in `components/common`, shown on hover
    and on keyboard focus, closed by Escape, linked with
    `aria-describedby`, on the `--layer-*` scale. Native `title` is slow and
    never appears on keyboard focus. Escape closing a tooltip must not also
    leave focus mode.
  - **Copy.** Say what the control does and what happens to the text, not
    its name. Take snapshot: "Save a copy of this scene as it is now, so you
    can compare or go back later (Cmd/Ctrl+Shift+S)". Snapshots: "See saved
    copies of this scene. Compare, restore, or copy one".
  - **Scope.** The Workspace footer first. Replace the footer's native
    titles so two tooltips never show together. Other screens follow only
    where dogfooding shows a control is unclear.
  - **Verify.** Fast battery; component tests for hover, focus, and Escape;
    screenshots at the bottom edge and at a narrow width.

- **4.108 Writing coach replies: readable and easy to expand.** Pre-beta (author
  decision, 2026-12-21). From the
  2026-12-21 dogfood run: a coach reply was hard to read, and the author
  could not find the way to enlarge it. The author used the Workspace
  assistant with nothing selected, so do that surface first. There are two
  coach buttons:
  - **Workspace assistant, Ask the writing coach** (`AIAssistant.tsx`). The
    reading view from 4.65 exists, but its **Expand** button is a small pill
    under the reply and its source lists, so a long reply pushes it out of
    sight. The reply in the drawer also shows raw Markdown.
  - **Story dashboard, Ask the coach** (`WritingCoachSection.tsx`). No
    reading view at all. The reply shows raw Markdown, and the Source Note
    preview below it prints the whole reply a second time.
  - **Fix.** Put **Expand** at the top of each assistant reply. Give the
    dashboard reply the same `AssistantReplyReader` (no follow-up box; that
    prop is already optional). Format Markdown in both places with
    `sourceNoteContentToHtml`, as the reader does. On the dashboard, offer
    **Save as Source Note** as a button and show the preview only after it is
    pressed; saving still needs the confirmation.
  - **Check.** Selecting reply text in the assistant feeds its scene
    revision; formatting must not change what is selected or stored.
  - **Verify.** Fast battery; extend the reader tests to the dashboard coach;
    screenshots of a long reply in the drawer and on the dashboard.

- **4.109 Corkboard: move a beat to another card.** Pre-beta (author
  decision, 2026-12-25), an exception to the rule that authored Corkboard
  expansion is post-v1. From the 2026-12-25 dogfood run: beats only move up
  and down within one card, so splitting or regrouping chapters means
  retyping them.
  - **Behavior.** A **Move to card…** control on each beat lists the other
    cards in board order, by number and title. The beat goes to the end of
    the chosen card with its title and notes unchanged; Up and Down place it
    from there. Say where it went, and offer Undo, which returns it to its
    old card and position. Hidden when the board has only one card.
  - **Surfaces.** The Corkboard route (`CorkboardRoute.tsx`) and the Workspace
    corkboard (`WorkspaceCorkboardModal.tsx`, where beats are called plot
    points). One shared control for both.
  - **Data.** A new action in `useWorkspaceCorkboard`, beside
    `movePlotPoint`. Keep the beat's `id` and `createdAt`, set its
    `chapterCardId` to the new card, and renumber both cards. No schema
    change.
  - **Do not lose the beat.** Autosave writes each card in its own
    transaction, so a failure between the two could leave the beat on both
    cards or on neither. Save the two cards in one transaction.
  - **Check.** On the route, moving a beat that is open in the edit form must
    not strand the edit: saving looks for the beat on the selected card and
    would silently do nothing. A pending planning proposal about a moved beat
    must be dropped with its usual message, not applied to the wrong card.
  - **Out of scope.** Dragging, moving several beats at once, a holding area
    for unplaced beats, and move proposals from the planning chat.
  - **Verify.** Fast battery; hook tests for the move, renumbering, Undo, and
    a failed save; a Corkboard Cypress spec that moves a beat and reloads;
    keyboard use of the control; screenshots of both surfaces.

- **4.110 Corkboard autosave: stop losing edits.** Found while building 4.109
  and reproduced in tests. Autosave waits half a second after an edit, and
  could lose work in two ways: an edit made while a save was running was
  overwritten when that save finished, and an edit made in the half second
  before leaving the Corkboard (or switching project) was never saved.
  - **Fix.** In `useWorkspaceCorkboard`, a finished save no longer replaces
    newer edits, and a waiting edit is written when the screen closes or the
    project changes. If that last write fails, a toast says so. Quitting the
    app inside the half second can still lose the edit.
  - **Verify.** Full tier; hook tests for both cases; a Cypress test that
    edits and leaves at once.

- **4.111 Corkboard: import an outline.** Author decision, 2026-12-25, an
  exception to the rule that authored Corkboard expansion is post-v1. From
  the 2026-12-25 dogfood run: a 19-card, 104-beat outline had to be typed in.
  - **Behavior.** **Import Outline** on the Corkboard route takes pasted text
    or a Word, Markdown, or text file. Headings of one level become cards
    (the author can change which level); `Summary:` and `Status:` fill them;
    bullets, title-and-notes pairs, and smaller headings become beats.
    `Scene:`, `Missing:`, to-do lines, and tables are left out and listed.
  - **Author confirms.** Every card is previewed with a checkbox. A card
    whose title is already on the board starts unselected. Cards are appended,
    never merged. Undo is offered while the Corkboard stays open.
  - **Rules, not a model.** `services/corkboard/outlineImport.ts` is
    deterministic, so nothing leaves the computer.
  - **Out of scope.** Linking scenes named in the outline, updating existing
    cards from a changed outline, and exporting the board.
  - **Verify.** Full tier; parser tests; dialog tests; a Cypress spec for
    preview, import, reload, and Undo; screenshots at two widths.

- **4.112 Layout check: no control cut off, on any page.** From 2026-12-25
  dogfood: a button in AI settings is cut off at the borders, and this kind
  of bug keeps coming back (the character section pills were another).
  - **Check.** A Cypress spec opens every route, the Settings sections, and
    main dialogs and drawers at three widths, with medium and large text (the
    themes change colors only). It fails
    when a button, link, or field is cut off on any side by its container or
    the window, when a label does not fit, or when a focus ring is clipped.
    Rows that scroll sideways on purpose are listed as exceptions.
  - **Prove it.** The check must catch the reported AI settings button before
    the fix, and the old pill bug when its fix is undone.
  - **Found.** The reported control is the **AI Settings** section heading:
    its focus ring was cut off by the section's own box, as on every Settings
    section. Also the Workspace footer buttons, scene Title, and Scenes
    drawer buttons; two Settings text areas; and the detected-model buttons.
    The text boxes shared one cause: `width: 100%` did not include padding.
  - **Fix.** Everything it finds. Where several share a cause, fix the shared
    style or component, not each page.
  - **Out of scope.** Redesigning layouts, and pixel-by-pixel screenshots.
  - **Verify.** Full tier; before and after screenshots of each fix.
- **4.113 World Canvas: intro width, and notes left by a deleted card.** From
  2026-12-25 dogfood.
  - **Intro.** Both intro paragraphs use the same line width.
  - **Deleted card.** Importing a character card also saves a Source Note and
    any lorebook notes. Deleting the character keeps them without saying so,
    and the Canvas goes on suggesting them. The delete dialog lists the
    imported notes linked to the record and offers to delete them too, off by
    default. A note that is linked to another record is never offered,
    nor is one the author wrote or imported as a document.
  - **Labels.** The
    Canvas marks them as Source Notes from an imported card, so they do not
    read as the deleted character.
  - **Verify.** Full tier; a Cypress spec that imports a card, deletes the
    record both ways, and checks the Canvas and Source Notes.

- **4.114 Reload keeps the game-system pages open.** Found while building
  4.112 (2026-12-25). Reloading on Character Sheets, Ruleset, or Compendium
  opened the Workspace.
  - **Cause.** The open project is remembered across a reload, but its
    settings are not, and only Workspace and Settings loaded them. Other
    pages ran without them, so game systems looked switched off.
  - **Fix.** The app shell loads the open project's settings after a reload.
    The gated pages wait for them before deciding. A project with game
    systems off still goes to the Workspace.
  - **Verify.** Full tier; a Cypress spec that reloads each page, with game
    systems on and off.
- **4.115 Interface size: scale the whole app.** From the 2026-12-26 dogfood
  run: everything feels large on a desktop monitor.
  - **Cause.** Font Size changes only the manuscript text and the shared text
    sizes. Most labels have a fixed size, and spacing and controls never
    change, so a smaller step would not make the app feel smaller.
  - **Build.** Settings gets **Interface size**: 80%, 90%, 100%, 110%, 125%.
    It sets the desktop window's zoom, so text, spacing, and controls scale
    together, and it is remembered on this computer and applied before the
    window shows. The menu's Zoom In, Zoom Out, and Actual Size use the same
    steps and saved value. Font Size stays, relabelled to say what it changes.
  - **Decided (author, 2026-12-26).** Wide (980px) suits the monitor, so
    Reading width gets no new step. Zoom Out twice, about 83%, feels right for
    the whole app, so the steps need one close to that.
  - **Verify.** Desktop unit tests for the steps and stored value; a packaged
    test that the size survives a restart; the layout check at 125% in the
    smallest window (1024 × 640).
- **4.116 Corkboard: when a card or beat happens.** Author decision,
  2026-12-26, an exception to the rule that authored Corkboard expansion is
  post-v1. The author had nowhere to put the novel's day-by-day calendar.
  - **Behavior.** An optional **When** on each chapter card and beat, in the
    author's own words: a date and time, "three days later", or an invented
    calendar. It shows on the board and in the Workspace corkboard dialog.
  - **Told order is not story order (author, 2026-12-26).** The board is the
    order the story is told. Flashbacks and nonlinear stories make When differ
    on purpose, so the app never sorts by it, compares it, or warns about it.
    The planning chat and its proposals are told the same.
  - **Outline import** reads `When:` or `Date:` lines for cards and beats.
  - **Out of scope.** A board view by day, parsing dates, and sending When to
    Draft this scene. No model proposes a When.
  - **Verify.** Full tier; parser and prompt tests; Cypress for edit, reload, a
    flashback out of order, the dialog, and import. No database version change:
    the fields are optional.
- **4.117–4.120: the Corkboard as a whole-story view.** Author decision,
  2026-12-26: four more exceptions to the rule that authored Corkboard
  expansion is post-v1. With 19 cards and 104 beats, the author found no way to
  see where a character, place, or clue runs through the story. Plot templates
  and free card arrangement were considered and are not wanted.
- **4.117 Corkboard: characters, places, tags, and filters.**
  - **Links and tags.** A card or beat can link to any World Bible record and
    carry tags in the author's own words. One box adds both: a record's name or
    alias links it, anything else becomes a tag, and `#name` is always a tag. Two
    records with one name are never guessed between. A card also has an optional
    **Viewpoint** character. Subplots and clues are tags, not a separate feature.
  - **Names already written.** The card lists records named in its text or its
    beats but not linked there. The author links them one at a time or together;
    nothing is linked without that. Matching is by rule, not a model.
  - **Filter.** Above the chapter list, by viewpoint, record, or tag, each with
    the number of cards it is on. Several choices narrow the list to cards that
    have all of them, on the card or its beats. Cards keep their board number.
  - **Deleted records.** The link stays as "Deleted record" until removed.
  - **Outline import** reads `Tags:` lines for cards and beats.
  - **Out of scope.** Sending links or tags to the planning chat or to Draft
    this scene, editing them in the Workspace corkboard dialog, and showing
    Corkboard use on a World Bible record. Links never write canon.
  - **Verify.** Full tier; unit tests for matching, mentions, filters, import,
    and backup copies; Cypress for link, tag, filter, reload, and a deleted
    record. No database version change: the fields are optional.
- **4.118 Corkboard: word counts and targets on cards.**
  - **Behavior.** A card shows the words in its linked scenes, using the Story
    Dashboard's count, and an optional target: "1,850 of 3,000 words". The board
    shows the total, counting a scene on two cards once, and what the targets
    add up to. The open card says when it has no linked scene; the chapter list
    says so only when the card has a target.
  - **Tone.** No streaks, colors for being behind, or advice about length.
  - **Out of scope.** Words per beat: the app does not know which paragraphs
    belong to a beat. Revisit only if the author wants to mark them.
- **4.119 Corkboard: grid of chapters against characters or tags.**
  - **Behavior.** **Grid**, a third Corkboard view, read-only: chapters down the
    side in board order, and one group across the top, such as characters,
    places, or tags. A cell shows how many of the chapter's beats the item is in,
    whether it is only on the card, and the viewpoint; it opens that chapter, and
    pointing at it names the beats. Records run from the most present to the
    least, tags in order. It shows gaps and does not call them mistakes.
  - **Out of scope.** Choosing single columns, and editing in the grid. Add
    either only if use shows the need.
  - **Verify.** A real table with row and column headings; chapter names stay in
    view while it scrolls; 23 cards by 15 characters at desktop and narrow
    widths.
- **4.120 Corkboard: story days beside the board.**
  - **Behavior.** A view of cards and beats grouped into story days that the
    author names and puts in order. When is shown but never parsed, so "ten years
    earlier" and invented calendars work. Each entry keeps its chapter number, so
    told order and story order can be read side by side.
  - **Rule.** As in 4.116: it never reorders the board or remarks on a mismatch.
  - **Suggestions** (author decision, 2026-12-26). The app offers days from the
    words before the first comma of each card's When. Nothing is stored until the
    author keeps them, and later suggestions only add what is on no day. A beat
    joins a day only when its own When names it.
  - **Several days.** A chapter or beat may be on more than one day; only the
    first is suggested.
  - **Storage.** The days are kept with the project's settings, so backups and
    copies carry them without a database change.
- **4.121 Corkboard: edit a beat in its own place.** Author request,
  2026-12-26. **Edit** loaded the beat into the new-beat form at the top of the
  list, so nothing seemed to happen where the author clicked.
  - **Behavior.** Edit opens the form inside that beat, with the cursor in the
    title. Several beats can be open at once. The new-beat form appears only
    from **New Beat**, at the end of the list where the beat will land, and
    stays open for the next one. Closing a form returns focus to its button.
  - **Unsaved text (author, 2026-12-26).** Choosing another card, the Story
    Dashboard, a scene, or a page in the navigation asks first when an open form
    has changes. Before this the text was lost without a word.
  - **Known limit.** Quitting the app, reloading, and going somewhere from quick
    search do not ask.
- **4.122 Corkboard: add a card or day where it belongs.** Author request,
  2026-12-27. A new one always landed at the end and had to be moved up a step
  at a time.
  - **Behavior.** Each story day has **New day above** and **New day below**
    beside **Add a chapter or beat…**. The open chapter card has **Add Above**
    and **Add Below**. Whatever is added opens with the cursor in its name,
    including from **New Day** and **New Chapter Card**. Buttons rather than a
    right-click menu, so they can be seen and work from the keyboard.
  - **Also fixed.** Switching chapter cards left extra copies of **Characters,
    places, and tags** on the page, because two parts of the card shared a React
    key (since 4.117).
- **4.123 Empty scenes and scratchpads fill their space.** Author request,
  2026-12-27. An empty scratchpad was one line high in a tall window, and an
  empty scene stopped at 300px. The page is wrapped once more than the styles
  expected, so it never stretched.
  - **Behavior.** The page fills the space under the toolbar in the Workspace,
    both scratchpad windows, and the scratchpad drawer, and grows with the text.
    The scratchpad windows may also be taller on a large screen: 60% of the
    window, up to 760px (was 56%, up to 520px).
- **4.124 Project review reads the text on screen.** Run right after typing, the
  project review read the last save, so it could report no issues in a scene that
  had some; the autosave then added them without a word. It now reads the open
  scene as it is on screen, without saving it. This was also the cause of the
  occasional `lore-review-matching` failure.
- **4.125 Project review leaves ordinary wording alone.** Author report,
  2026-12-27: the review flagged "Uniforms", "faint warmth", and
  "Self-inflicted" as unknown names. Each came from a different rule.
  - **No longer flagged.** The lowercase object of a built-in action word ("drew
    a faint warmth"); a hyphenated word capitalised only because it opens a
    sentence, when its first part is a common word ("Self-inflicted"); and a
    common word's plural that opens a sentence, seen once ("Uniforms found…").
  - **Still flagged.** Capitalised objects ("the Glass Key"), names such as
    "Ana-Lucia", a plural-looking surname used more than once in a scene, and
    lowercase objects of action words the author added in Settings. World Bible
    records always match.
  - **Saved results.** The stored review now records the version of these rules,
    so the next review rechecks unchanged scenes once.
  - **Limit.** "Common" means the app's 10,000-word list, so a rarer word that
    opens a sentence before a verb ("Curtains opened") can still be flagged.
- **4.126 Names that look misspelled.** Drafted 2026-12-28 after reviewing
  Aventuras, an AI text-adventure app. Review matches exact names, aliases, and
  first names, so "Kaelan" is only an unknown name, with no hint that the
  record is "Kaelen".
  - **In the manuscript.** When an unknown name is one or two letters from a
    record's name or alias, its existing finding asks "Did you mean Kaelen?".
    The author can correct the text, add the spelling as an alias, or say it is
    a different name, which is remembered.
  - **In the World Bible.** The review queue also lists two records in one
    category whose names are that close, with its existing merge, alias, and
    keep separate choices.
  - **Limits.** No difference is allowed in names under five letters
    ("Mara", "Sara"), one in five to eight, two in nine or more. Two names that
    are both records are never a manuscript finding. These numbers are a
    starting point; tune them on the continuity corpus.
  - **Rules.** No AI, no automatic correction, and no new findings: it only
    explains names review already flags, so 4.125 is not undone. The comparison
    lives in `services/names/`.
  - **License.** Aventuras is AGPL-3.0. Build from this description; do not copy
    or adapt its code or prompts. The same holds for 4.127.
  - **Verify.** Unit tests for the limits, accents, and non-Latin names; the
    continuity corpus gains no findings; Cypress for each choice.
  - **As built.** The limits apply to each word, with at most two differences in
    a whole name, so "Mira Voss" and "Mira Moss" stay apart; two swapped letters
    count as one. One word is also compared with each word of a character's
    name, so "Kaelan" finds "Kaelen Voss". Correcting changes every use in the
    open scene, in one undoable step. "It is a different name" is the existing
    add and **Always ignore** actions, not a new button.
- **4.127 Repetition report.** Drafted 2026-12-28, from the same review. Nothing
  in the app shows an author the phrases and habits they repeat.
  - **Behavior.** The author runs it on the open scene or the whole manuscript.
    It lists repeated phrases, the same word used again close by, runs of
    sentences with the same opening, and scenes that open or close with the same
    words. Each result has a count and links to the places it occurs.
  - **Quiet by design.** It never runs by itself, underlines nothing, and gives
    no score. World Bible names and very common phrases are left out. **Ignore**
    hides a phrase for this project, since repetition can be deliberate.
  - **Rules.** Counted on this computer, without AI. Results are not canon and
    are not sent to AI.
  - **Open questions.** Where it lives (beside project review is the likely
    place); the starting thresholds, to be set on the author's own manuscript;
    and whether ignored phrases travel in backups.
  - **Out of scope.** Rewriting, grammar, and patterns that need judgment, such
    as every scene ending on a one-liner.
  - **Verify.** Unit tests for counting, names, and dialogue punctuation; a timed
    run on a novel-length project; Cypress for run, open a result, and ignore.
- **4.128 Check grammar: a sixth AI action preset.** Author request, 2026-12-28.
  4.104 left grammar checking out; this covers it on request, with the AI
  actions from 5.19 and no new checker.
  - **Behavior.** **Check grammar** joins the presets in
    `SELECTION_ACTION_PRESETS`, switched off like the others. It sends only the
    selected text and writes a note.
  - **Why a note.** A rewrite replaces the whole selection, so one corrected
    comma would mark the passage as AI text and drop formatting such as italics.
  - **Draft instructions.** "List only clear errors in grammar, punctuation,
    agreement, and tense. For each one, quote the few words that contain it,
    give the corrected words, and explain why in one short sentence. Leave alone
    deliberate fragments, dialect, dialogue, invented words, names, and matters
    of style. Don't suggest rewording for flow or taste. If there are no clear
    errors, say so."
  - **Try first.** The author can add it as a custom action today. Settle the
    wording on real pages, with a local and a hosted model, before shipping it.
  - **Existing projects.** A project that has saved its own action list gets the
    preset from **Install Presets**; one that has not sees it at once.
  - **Out of scope.** Underlines while typing, automatic fixes, and a bundled
    grammar checker.
  - **Verify.** Fast battery; preset and install tests updated for six presets;
    Help and `PROJECT_STATUS.md` list the new preset.

### Phase 5 — Release engineering

- **5.2 Code signing + notarization.** Author decision (2026-10-31): builds
  stay **unsigned through the beta (6.1)**, and each release page carries the
  "first launch" steps in `docs/release-process.md`. Signing lands before
  the paid launch, macOS first: Apple Developer ID + notarization, then let
  signed macOS builds install updates in place (5.1 leaves macOS on the
  release page). Windows signing may follow the paid launch; the likely
  route is Azure Artifact Signing (US/Canada individuals, no hardware token,
  works in CI), with an OV certificate on a cloud-held key as the fallback.
  When it lands, set the Windows `publisherName` so downloaded updates are
  signature-checked, and add signing settings only when the CI secrets are
  present (electron-builder's Azure setting forces signing when it is in the
  config). Unsigned costs: Windows shows "Unknown publisher" and SmartScreen
  "Run anyway", and every new version starts with no SmartScreen reputation;
  macOS blocks the first open (Privacy & Security → Open Anyway) and can
  report a downloaded app as damaged.
  Data folder (found in 5.1, done ahead of signing): the packaged app is
  named `desktop`, which was the author's data folder. The main process now
  uses a `SagaSpine` data folder and moves the old `desktop` folder there in
  one rename on first launch (`dataFolder.ts`, packaged test
  `data-folder.e2e.ts`). The Electron app name stays `desktop` so keys saved
  with the system keychain still decrypt; renaming it, and the Windows
  install folder, would need its own migration.
- **5.7 Trial + license key gate.** Merchant-of-record checkout, license key
  issuance/validation (offline-tolerant), trial period behavior, and a
  restore-purchase path. Keep it thin; no accounts service. Before
  implementation, compare Paddle and Creem (`creem.io`) for one-time desktop
  purchases, hosted checkout and customer portal support, tax handling,
  license issuance/validation and webhooks, refunds/chargebacks, pricing, and
  restore-purchase ergonomics. Record the provider decision and integration
  boundary in this slice; neither provider is selected yet. Preparatory
  research is recorded in
  [`research-payment-provider.md`](research-payment-provider.md): Creem is the
  conditional sandbox favorite, but production selection waits on its listed
  security, recovery, coverage, pricing, and operations gates.
  **Hosting (plan, 2026-11-23):** the entitlement service is a Cloudflare
  Worker with D1 (or KV) storage, beside the 5.9 site. It receives the
  provider webhook, holds the provider keys and webhook secret in
  Cloudflare's secret store (never in the repo, which is public), and returns
  the signed lease. Only the lease-verification public key ships in the app.
  If the chosen provider turns out to offer client-safe, locally verifiable
  licenses (Creem gate 1), the Worker may not be needed; confirm before
  building it.
- **5.9 Landing page + demo assets.** Portability ("your data leaves with
  you") is a homepage-level promise once 4.29 exists; before that, state only
  the backup-zip and manuscript export truth. Build the simple landing page and a
  60–90 second demo of the implemented core loop; include privacy/data-flow
  copy, download/checkout paths, and a plan for collecting
  permissioned beta proof. Claims must stay within verified product behavior;
  quantified performance claims wait for dogfood or beta evidence. Once 5.15
  is complete, distinguish **Stored locally**, **Locked with your passphrase**,
  and **Private local AI** rather than collapsing them into a single offline
  claim. Do not advertise encrypted working projects before the vault smoke
  and packaged-desktop checks pass.
  **Hosting (plan, 2026-11-23):** a plain static site on Cloudflare Pages
  (free) at `sagaspine.com`, with `saga-spine.com` redirecting to it. No
  website backend: checkout is the provider's hosted page; downloads and the
  auto-update feed come from the public `sagaspine-releases` repo (5.20); the demo video is embedded from a video host or served as a static
  file. Include the public terms, privacy, and refund pages and a visible
  support address that merchant approval requires; forward the address with
  Cloudflare Email Routing. A beta signup form, if wanted, is a small Worker
  endpoint or a free form service. Expected fixed cost is the domains (plus
  the Apple Developer fee from 5.2). If the repo goes private, the update
  feed needs a separate public releases repo (electron-builder can publish
  there) and private Actions minutes become a cost, since macOS runners count
  10×; decide visibility before the paid launch, not after.
- **5.18 Per-project AI switches (coaching, prose).** Raised in 2026-11-07
  dogfooding: an author must be able to write without AI, and to accept AI
  feedback without accepting AI-written prose. Add two independent
  switches at the top of Settings → AI Settings, per project:
  - **AI coaching** — AI that reads and responds and never puts text into
    the manuscript: assistant chat and its prompt tools, writing coach
    (inline and dashboard), **Ask your project**, model-assisted canon
    check and review items, canon decision consultations, progression
    continuity, World Canvas coaching, Workspace context actions, and
    `note` AI actions (5.19). Also World Canvas brainstorming, **Talk to**
    a character, and **Character from a description**, which produce world
    material for review rather than manuscript prose (author decision,
    2026-11-07).
  - **AI prose** — every path that puts model-written text into the
    manuscript: **Preview scene revision** from the assistant, **Draft this
    scene**, **Character scene**, and `replace` AI actions (5.19).
  - **Defaults.** Every project starts with both switches off, including
    projects saved before this slice (there are no released users yet, so
    no migration keeps AI on). AI Settings says where the switches are.
  - **When a switch is off**, its surfaces are hidden, not disabled (with
    coaching off and prose on, the assistant drawer shows only what prose
    needs), and the shared LLM call path refuses requests tagged with that
    switch's features, so a surface the UI missed still cannot send. Every
    `ConsultationFeature` in `services/editor/inspectorBudgetService.ts`
    is assigned to exactly one switch, and a test fails when a new feature
    has none. Deterministic features (review, extraction rules, canon,
    replay, dashboard measurements) and on-device search do not depend on
    either switch.
  - With both off, the rest of AI Settings collapses to a short note; saved
    provider settings and keys are kept.
  - Replace the misleading **Enable AI consultation actions in Lore
    Inspector** checkbox (it gates several features, not the Lore
    Inspector, and the assistant ignores it); fold its stored value into
    the coaching switch without turning anything off for authors who had
    it on.
  - Help (**Setting up AI**, **Where your data goes**) explains both
    switches. Verify with unit tests on the call-path guard and feature
    assignment, a route test per surface family, and a Cypress smoke for
    each switch combination.
- **5.19 Custom AI actions in the selection menu.** Pre-beta (author
  decision, 2026-11-07; after 5.18), raised in 2026-11-07 dogfooding
  (custom tools are a main draw of competing writing apps). Today's prompt
  tools are standing instructions added to every assistant chat message;
  this adds one-shot *actions* the author runs on selected text from the
  right-click selection menu (moved to right-click in the same dogfooding
  session).
  - **Model.** A separate `selectionActions` list in the project AI
    settings: name, instructions, what it receives (the selection always;
    optionally the current scene and the World Bible records the selection
    names, through the 4.71 linked-record pull-in), an output kind
    (`replace`: a rewrite of the selection; `note`: a written reply with no
    edit), and an on/off switch. Prompt tools stay as they are and do not
    apply to actions. Tool pack export/import carries both lists, with a
    schema version bump that still reads version 1 packs.
  - **Presets, off by default.** Ship a few examples, all switched off
    until the author turns them on in Settings, for example **Tighten**,
    **Expand this beat**, **Add sensory detail**, **Vary sentence rhythm**
    (`replace`), and **Check against canon** (`note`: cites accepted facts
    the selection contradicts, changes nothing).
  - **Menu.** Switched-on actions appear in the selection menu after
    **Ask AI about this** (grouped under one entry if there are many). The
    character stat menu does not list them.
  - **Trust boundary.** Author-invoked only. A `replace` result opens the
    existing scene revision preview (`services/assistant/sceneRevision.ts`)
    and changes the scene only on **Confirm**, refusing if the scene changed
    since the request; a `note` result opens in the assistant reply reading
    view. Nothing writes canon or mechanics. Each run counts against the
    consultation budget as its own feature, and hosted runs show the same
    provider disclosure as other AI actions.
  - **Settings.** An **AI actions** section beside Prompt Tools where the
    author adds, edits, deletes, and switches actions on or off; presets are
    ordinary actions once installed, so they can be edited or deleted too.
    **Install presets** re-adds missing presets without touching edited
    ones.
  - **Explaining the two kinds to authors.** Settings shows one line under
    each section, and the **Setting up AI** help topic uses the examples
    below:
    - **Prompt Tools:** "Standing instructions for the AI chat, such as a
      voice or role. Tick them in the AI panel; they apply to every
      message."
    - **AI actions:** "One-click tasks for selected text. Right-click a
      selection to run one. Rewrites wait for your confirmation."
    - *Prompt tool example:* **Blunt Beta Reader**, "Respond as a beta
      reader who reads a lot of LitRPG. Be direct. Point out confusion and
      slow spots before praising anything." Ticked in the AI panel, it
      shapes every chat answer until unticked.
    - *`replace` action example:* **Tighten**, "Cut filler words and
      redundant phrases. Keep the meaning, voice and tense. Don't add
      anything new." Select, right-click, **Tighten**: a preview shows the
      tighter text, and the scene changes only on **Confirm**.
    - *`note` action example:* **Check against canon**, "List anything in
      this passage that contradicts accepted facts, citing each fact."
      Select, right-click, **Check against canon**: a short report, and the
      text is unchanged.
  - **AI switches.** `note` actions follow 5.18's coaching switch and
    `replace` actions its prose switch; an action whose switch is off is
    hidden from the menu and from Settings' on/off list.
  - **Verify.** Unit tests for prompt building and preset defaults;
    integration tests that only switched-on actions appear in the menu;
    Cypress: right-click → action → preview → Confirm writes, Dismiss leaves
    the text unchanged, a `note` action never edits. Update
    `PROJECT_STATUS.md`, `docs/status-writing-workspace.md`, the **Setting
    up AI** help topic, and add a smoke procedure.
  - **Out of scope.** Free-form template variables, actions outside the
    Workspace editor (Source Notes, World Bible fields), and sharing action
    packs beyond file export.

- **5.20 Public release host for builds and updates.** Raised 2026-11-29,
  when the author asked about making the repo private. Today the desktop
  update feed and release downloads are this repo's GitHub Releases
  (`publish` → `provider: github`, `BoDonkey/worldbuilding-desk` in
  `apps/desktop/package.json`). On a private repo, beta testers could not
  download builds and the app could not check for updates. Move releases to
  a public home first:
  - **Option A (smallest change):** a public releases-only repo (for example
    `BoDonkey/sagaspine-releases`). Point `publish` at it, and have
    `release.yml` publish there with a token scoped to that repo only. No
    source code goes in it.
  - **Option B:** Cloudflare R2 with electron-builder's `generic` provider.
    This fits the 2026-11-23 hosting plan (5.7, 5.9 on Cloudflare), but
    needs a bucket, a public URL, and upload credentials in CI.
  - **Decided (author, 2026-12-25): A**, `BoDonkey/sagaspine-releases`. No
    release was ever published from this repo, so no released build uses the
    old feed.
  - **Decide before building (done):** A or B. Either way, installs from earlier
    releases still look at the old feed; check what an installed beta build
    does after the move. Update the release-page links, the "first launch"
    steps in `docs/release-process.md`, and 5.9's download path.
  - **Verify:** publish a test release to the new host; an installed older
    build finds and applies the update on Windows; macOS shows the release
    page (5.1); downloads work while signed out of GitHub.
- **5.21 Trim CI for a private repo.** Raised 2026-11-29. GitHub Actions
  minutes are free only on public repos. One full PR run here is about 95
  weighted minutes: Linux about 54, of which the three Cypress shards are
  about 47; Windows desktop jobs about 6 (×2); macOS desktop e2e about 3
  (×10). Keep the protection CI gives that local runs cannot (Windows
  desktop tests; Cypress without the local renderer crash), and cut the
  rest:
  - **Drop the macOS desktop e2e job.** It runs locally on the author's Mac,
    and the DB-version-bump rule already requires the packaged desktop
    e2e locally.
  - **Keep the Windows desktop jobs.**
  - **Run on pull requests only**, not again on every push to `main`.
  - **Skip the Cypress shards for PRs that change no app code** (docs-only
    and notes PRs), using the existing `changes` job.
  - **Verify:** a docs-only PR runs only the light checks; an app PR runs
    the shards and the Windows jobs; release builds are unaffected; check
    GitHub's current Actions allowance and per-minute rates before the repo
    goes private, and note the expected monthly use here.
  - **Expected cost (checked 2026-12-26).** GitHub now counts the allowance in
    dollars: $12 a month on Free, $18 on Pro. Rates per minute are $0.006
    Linux, $0.010 Windows, and $0.062 macOS. The 30 days to 2026-12-26 (45 PR
    runs, 29 `main` runs) would have cost about $39 before the allowance. PR
    runs alone, without macOS, come to about $20. Shorter Cypress runs are the
    next saving: Linux is about $16 of that.
  - **Trade-off.** Nothing tests `main` after a merge. PRs also lose the
    download caches that `main` runs shared with them, so a PR's first run may
    take a little longer.
  - Making the repo private is the author's own setting, after 5.20 and
    5.21. Not done by an agent.

- **5.22 SagaSpine app icon in place of Electron's.** From the 2026-12-05
  dogfood run. `apps/desktop/package.json` sets no icon and there is no
  `apps/desktop/build/` folder, so electron-builder falls back to the default
  Electron icon for the app, Dock or taskbar, and installers. The renderer
  already has a mark, `apps/web/public/sagaspine.svg` (the favicon).
  - **Decided (author, 2026-12-05).** Use the existing `sagaspine.svg` mark
    as the app icon; no new artwork.
  - **Build.** A 1024×1024 `apps/desktop/build/icon.png` (electron-builder's
    default build-resources folder; it makes the `.icns` and `.ico` from
    it), drawn on the macOS icon grid (about an 824px rounded square with
    transparent margin) so it does not look oversized in the Dock. Set the
    `BrowserWindow` `icon` for Windows and Linux, and `app.dock.setIcon` when
    unpackaged so `start:desktop` shows it too. Keep the source SVG in the
    repo.
  - **Verify.** `pnpm package:desktop:dir`; the icon in the macOS Dock and
    Finder, Windows taskbar and installer (CI artifact), and Linux AppImage.
    Reuse it for the 5.9 landing page.

### Phase 6 — Beta, RC, Launch

- **6.1 Beta.** Unsigned build (5.2: signing waits for the paid launch;
  release pages carry the first-launch steps) to a 10–30 author cohort
  (fiction + LitRPG mix). Windows installs update in place; macOS gets an
  update notice pointing to the release page (5.1). Define what feedback is collected and where —
  including two activation measures the research review asked for: time from
  first open to first accepted canon record, and time to the first review
  catch the author agrees with (self-reported, no telemetry); beta
  exit criteria: no data-loss reports, trust-path holds on real projects,
  authors return to write more than once.
- **6.2 Feedback triage.** Convert beta findings into bounded slices; data
  loss and trust failures block launch, polish items get scheduled honestly.
- **6.3 Release-readiness checklist + RC.** Create a fresh checklist from
  `main` (per the archived April lesson: checklists go stale — build it at RC
  time): backup/restore and manuscript export verified, reload/autosave
  safety, full battery + browser smoke + packaged desktop validation on both
  platforms, only release-blocking gaps recorded.
- **6.4 Launch.** Landing page live, checkout tested end-to-end, launch
  builds published, announcement per the marketing plan.

## Backlog (valid, not scheduled)

Rules-engine R3–R5 (derived values at replay, rule-proposed follow-up commands, rules as continuity validators; revisit after 1.1 dogfooding, see `docs/archive/rules-engine-plan.md`); App-wide search beyond current entry points; AI-to-Scratchpad capture and
Scratchpad organization; item authoring AI
slices 2–6 and ruleset-domain adapters; advanced executable rule generation;
carry weight/encumbrance; nonfiction product; persona/game-engine tool
ecosystems; Zod 4; internal character compatibility retirement after 4.13 —
`'character'` fact/alias/link targets, remaining name joins, and the extension
store (CX-10b, after reader coverage proves removal safe; per
`docs/character-experience-design-review.md`).

From the 2026-11 architecture review (S3): **Workspace data store** — most
Workspace hook parameters are the same project data passed by hand
(`WorkspaceContextDrawer` takes 67 props; documents and review hooks call
each other through a ref bridge). A store the hooks read from would remove
most of that. A design change, not a split; needs its own plan; post-beta.

From the 2026-09-12 review of `docs/tactical-actions.md`, deferred with
reasons: **character knowledge attribution** ("what does Elara know before
Chapter 12?") — a `known by` dimension on facts needs per-character witness
provenance that is semantic, not deterministic; revisit after 4.28 and beta
evidence that authors ask for it. **Spoiler-aware audience permissions** —
publishing/audience control has no surface in a local writing tool and is
out of scope. **World Anvil importer** — only after its export format is
verified as obtainable and stable; 4.29's Markdown-folder import is the
general path. **Relationship graph view** — entity `links` and `relationship`
facts already exist; a read-only derived view is cheap but unproven, so wait
for beta requests. The author raised it again on 2026-10-10 (Obsidian-style
graph) and agreed it is post-release. Shape when promoted: start with a
**per-record local graph** (one record's neighborhood: Source Note links by
relationship, scene mentions, accepted relationship facts, World Canvas
links), with click-through; a whole-project graph only later, framed around
finding unlinked records and notes. Derived and read-only under the
Corkboard dashboard rule: every edge cites its source, nothing on it is
editable, and it never infers links or writes canon. Promote earlier only if
1.1 dogfood shows navigating between related records is a real friction.
**Public sharing, remixable templates, recurring
challenges** — require hosted sharing and accounts, which contradict the
no-accounts, no-telemetry boundary; a downloadable starter project shared in
the niche communities is the marketing-plan substitute. **SEO micro-tools** —
marketing-site work recorded in `docs/marketing-plan.md` as a post-launch
experiment.

From the 2026-10-06 preparation of the author's own novel ("Echoes") for
real-world dogfooding: **Images** — no image support exists anywhere (records,
Source Notes, World Canvas, backups); the prepared corpus has 15 portraits
and scene images (~40 MB) that stay outside the app. Smallest useful slice is
one image per World Bible record (portrait/illustration), stored in the
project and carried by backup/restore; maps and game-mode handouts wait until
game-running needs are defined. Open questions: backup/portable-export size,
desktop vs browser storage, and whether AI surfaces ever see images (display-
only unless the provider supports vision). Revisit with dogfood/beta evidence.
**Chapter epigraphs** — the author plans in-world glossary snippets (from a
Codex Omnium Source Note, an annotated in-world document) at the top of each
chapter. Start with plain text at the chapter top, no new affordance; promote
only if dogfood shows project review or extraction treating epigraph text as
narration or contradictions (in-world sources may be deliberately wrong),
authors need to track which entry opens which chapter, or export needs
distinct formatting. Likely shape: an optional scene `epigraph` field with an
attribution and an optional link to its World Bible record or Source Note,
excluded from or labeled in review.

From 2026-10-10 dogfooding: **Import name cleanup** — imported World Bible
records keep document-title prefixes such as `Country Profile: Verdazia`, so
the record never matches the manuscript. Candidate fix: when a title has a
`Label: Name` shape, suggest the part after the colon as Entry Name on the
import card (author still confirms). **Plural matching in project review** —
4.64 widened singular/plural matching for editor highlighting only; extend to
unknown-name detection only if dogfood shows `Dhemon` being flagged as
unknown while `Dhemons` is a record.

From 2026-12-25 dogfooding: **Story dates on chapter cards** became 4.116 (the
field) and 4.120 (the view by story day).
