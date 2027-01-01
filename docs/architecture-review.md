# Architecture Reference — SagaSpine

Last reviewed: 2026-10-19

## Purpose

This document records durable architecture boundaries and current structural
risks. It is not a completed-work log or sprint roadmap.

Use:

- `PROJECT_STATUS.md` for the current implementation snapshot
- `docs/road-to-market.md` for execution order
- `docs/domain-model.md` for detailed domain contracts
- `docs/archive/architecture-review-2026-10-17.md` for the latest
  point-in-time code health review and its evidence
- `docs/archive/architecture-review-2026-10-06.md`,
  `docs/archive/architecture-review-2026-10-03.md`, and
  `docs/archive/architecture-review-2026-09-26.md` for the prior reviews
- `docs/archive/architecture-review-2026-05-10.md` for the earlier
  point-in-time review and its completed action history

## System Shape

SagaSpine is a local-first writing application with:

- `apps/web`: React authoring UI and application orchestration
- `apps/desktop`: Electron host and privileged provider/network bridge
- `packages/rules-engine`: framework-independent rules and state logic
- `packages/rules-ui`: reusable React integration for rules-engine concepts

The writing workspace is the primary product surface. Canon, AI, retrieval, and
LitRPG mechanics support the writing flow rather than owning it.

### Supported targets

Decided (author, 2026-12-05): **the desktop app is the only target that
ships.** `apps/web` stays, because it is the desktop renderer: the packaged
app loads `apps/web/dist`, and `start:desktop:dev` loads the Vite dev server.
Running `apps/web` in a plain browser is a development and test harness only.
It serves hot reload, unit tests, and the Cypress suite, and is not released,
hosted, or supported for authors.

- New features are built and verified for the desktop app. They do not need a
  browser-only fallback, browser-specific copy, or browser parity.
- Browser-only code may stay where the harness needs it (for example, so
  Cypress can configure a provider without the desktop key vault), behind
  `import.meta.env.DEV` rather than reachable from the packaged build.
- Browser-only code that serves authors rather than tests is removed by
  slice 3.67.
- The landing page (5.9) and release host (5.20) are separate static sites,
  not a hosted copy of `apps/web`.

## Domain Ownership

| Concern | Owner |
| --- | --- |
| Manuscript scenes and writing flow | Writing Workspace |
| Canonical identities and world records | World Bible |
| Longform source material and exploratory notes | Lore Documents |
| Candidate facts and entity interpretations | Proposal/review layer |
| Accepted machine-readable truth | Canonical facts plus canon records |
| Character runtime state through the manuscript | State mutation ledger and replay |
| Optional progression/system behavior | Ruleset and Compendium |
| Derived retrieval context | RAG and Shodh indexes |

Derived indexes are rebuildable and must not become the only source of truth.

## Trust Boundary

The standing rule is:

> Models propose. Deterministic application code validates. Authors approve.

Model output is untrusted input even when it satisfies a JSON schema.

Any model-proposed mutation must pass through:

1. a versioned runtime schema
2. project-aware reference resolution
3. domain validation
4. a deterministic create/update diff
5. an editable author review
6. an explicit acceptance action

Providers may have different structured-output, tool-calling, streaming,
context, and sampling capabilities. Product workflows should depend on a
provider-neutral proposal/action contract rather than native provider behavior.
Native structured output is used only to make a valid reply more likely: a
feature may pass its Zod schema as `LLMRequest.responseSchema`
(`defineResponseSchema`), which the local model server receives as
`response_format: json_schema`. A server that refuses it gets the request
again without it. The feature's own parser and validator still decide.

Unsupported or malformed model output must degrade to editable text, an
unresolved proposal, or a retry. It must not be repaired and silently committed.

Factual assistant requests cross an evidence gate before provider prompting.
Deterministic code may answer from an unambiguous accepted fact or explicit
saved passage; otherwise the request fails closed with the retrieved sources
reviewed. Unverified factual wording must never fall through to creative prompt
tools or provider generation. Explicitly creative and analytical requests remain
eligible for provider collaboration. The gate is one function,
`planAssistantTurn` in `services/assistant/assistantTurnPlan.ts`; only its
`provider-request` result may reach a model.

## Privacy and Data Egress

Primary project data, manuscripts, derived indexes, and diagnostics stay on
the author's computer. The application has no diagnostic telemetry or
automatic crash-report upload path and does not use author content for model
training.

Network egress containing author content is allowed only for an explicit
author-invoked request to a hosted provider configured for that project. The
request boundary must identify the destination, send only the context required
for the chosen action, and remain fully optional. Background review, indexing,
health checks, migrations, and error handling do not call hosted providers.
Ollama is an on-device provider path only when the configured endpoint is
loopback and the selected model is verified local; remote endpoints and Ollama
cloud models cross the egress boundary and must not inherit local-provider
claims or policy. A local OpenAI-compatible server (`local-openai`: KoboldCPP,
LM Studio, llama.cpp) is on-device only at a loopback address; it never
carries an API key and never uses the hosted OpenAI provider's code or
disclosure. Its reply cap comes from the server's reported context size
(`/props` or KoboldCPP's `/api/extra/true_max_context_length`) minus a
prompt estimate that errs high, because KoboldCPP silently drops the start of
a prompt that does not fit beside the cap; a request without room is refused
before it is sent, and the author's Maximum reply length applies only when
the server reports no size. Renderer (`services/llm/localServer.ts`) and main
process (`localServerPolicy.ts`) apply the same rules.

One provider-route classification (`services/llm/providerRoute.ts`) drives
the data-flow disclosures and consultation accounting: `private-local` only
for loopback Ollama with a model that `/api/tags` lists as installed and not
cloud, or for the local OpenAI-compatible server at a loopback address (its
models cannot be checked the way Ollama's can, and it has no cloud models to
hand a request to); anything unverified is disclosed and budgeted as remote,
and a remote local-server address is blocked. The request
policy enforces the same rule before any text is sent: the desktop main
process (and the browser build's Ollama provider) reads `/api/tags`, refuses
cloud and not-installed models, and auto-selects only local models. Remote
Ollama addresses are blocked outright. There is no opt-in for Ollama cloud
models; private mode is the only mode.

Provider API keys belong to the desktop main process. They are encrypted with
the operating system keychain (Electron `safeStorage`) and stored under the
app's user data folder; when OS encryption is unavailable the app refuses to
save a key rather than storing plaintext. The renderer can only set, clear, or
ask which providers have a key, and never reads one back. Every provider
request, Gemini included, runs in the main process, which attaches the key and
refuses requests whose payload carries one. Provider addresses pass a
scheme/host policy at the IPC boundary: hosted providers only over HTTPS to
their own origin, Ollama and the local model server only on loopback (the
hosted OpenAI provider also still accepts a loopback address). The browser-only dev build keeps keys in browser storage
behind the same `providerKeyStore` module.

The packaged renderer runs under a Content-Security-Policy
(`apps/web/rendererCsp.ts`) that allows code only from the app and network
requests only to the app and loopback (Ollama and the local model server). The
in-app embedding model and its runtime ship with the app
(`services/embeddings/bundledEmbeddingModel.ts` turns remote models off), so no
download host is allowed. The dev-server policy in
`apps/desktop/src/main/windowPolicy.ts` adds only Vite's inline scripts and
hot-reload websocket, and `windowPolicy.test.ts` pins it. Hosted AI providers
are not reachable from the renderer at all.

Technical errors remain local. A support workflow may produce a redacted,
copyable diagnostic, but it must exclude manuscript text, API keys, provider
request/response bodies, and local file paths and must never transmit itself.

## Canon and Lore Boundary

Lore Documents preserve source material the author wrote or chose to keep.
Extraction may produce entity and fact proposals with evidence and confidence.
Accepted proposals may create or update canon through app-owned services.

A Source Note saved from an AI session (an assistant or coach reply, a kept
World Canvas brainstorm item, or a character created from a description)
records `source.type: 'ai-session'` and can hold model-written text. The
shared reader is `services/lore/sourceNoteOrigin.ts`: the Source Notes list,
editor, and extraction review show "From an AI session", and every prompt
that names or quotes such a note adds "saved from an AI session, may be
model-written" (retrieved context, pending-proposal context, and the Canon
Decisions consultation). Extraction never reads the "Suggested details from
the character lab (not canon)" block: from that heading to the end of the note
no fact or record is proposed. A new writer of model text into a Source Note
must set the same source type.

Normal assistant context should distinguish:

- accepted canon
- accepted canonical facts
- linked Source Notes
- general Source Notes
- scene drafts
- rules references

Pending and rejected proposals are excluded unless the author enters an
explicit proposal-review workflow.

Imported third-party material enters the same way. A character card
(`services/characterCards/`, 4.69) becomes a draft character marked Needs
completion plus Source Notes, written in one transaction after an explicit
preview; no fact is accepted. Because Source Notes can be retrieved into the
app's own prompts, text written as instructions to another model (a card's
system prompt and post-history instructions) is not imported.
Export (4.70) goes the other way under the same rule: a card holds only
what the Character Lab grounds the character with at the latest point
(its record, aliases, and fully accepted facts), never pending proposals,
Source Notes, or other records.

Context budgets (4.71) only remove: what does not fit the model's context is
left out, lowest priority first, and listed for the author. Linked World
Bible records, when the project turns them on, are accepted canon one step
from a grounded character (its links, or records its accepted facts name
exactly); they add nothing that is not already canon.

The bundled craft library is a separate read-only reference corpus, not project
context, Source Notes, accepted canon, or factual evidence. It uses a
coach-scoped provider rather than the ordinary project `CompositeRAGService`.
Craft chunks are excluded from factual evidence gates, normal assistant
retrieval, canon decisions, project context-health diagnostics, backup, and
project deletion. Coaching may combine craft references with manuscript
evidence only inside an explicit author-triggered coaching request, with each
source labeled by role.

Bundled craft embeddings carry model, version, dimensions, normalization, and
content-version metadata. Query-time embeddings must be compatible. If the
compatible model is unavailable, retrieval falls back to lexical search rather
than comparing vectors produced by different contracts.

Primary reference: `docs/domain-model.md` (§ lore/canon model and canon
decision workflow).

## Ruleset and State Boundary

Project rulesets define available stats, resources, templates, and typed game
rules. Character state records runtime values, inventory, equipment, statuses,
and custom data.

Manuscript-time changes belong in ordered, scene-scoped mutation events.
Accepted events can be replayed to derive state at a point in the manuscript.
Proposal extraction must remain separate from accepted mutation persistence.

Do not create parallel field-definition or item-schema systems when the current
ruleset/state models can be extended.

Rules that keep state open to new modes (author decision, 2026-11-08; see
Slices 3.34–3.36):

- **One change vocabulary.** Every path that changes state (the manual form,
  the Workspace composer, AI observations, consumables, Compendium rewards,
  and later authored rules) produces ledger commands through the state-change
  kind modules (3.34). Do not add another effect or command shape. Kind
  modules build commands; the caller decides whether they are proposed or
  applied.
- **Ordering through replay.** New code does not sort or compare events by
  `sceneOrder` / `scenePosition` itself; it uses
  `compareStateMutationEvents` and replay's `upTo…` parameters. Existing call
  sites move over when they are next changed. A future timeline (sessions,
  turns, in-story time) should then need changes in replay, not everywhere.
- **Subject by id.** New kinds and replay code identify whose state changes by
  actor id and do not assume a `CharacterSheet`, so parties, settlements, or
  sheet-free characters (4.27) can hold state later.
- **Mode through capabilities.** Decisions that differ by project mode go
  through `getProjectCapabilities` in `apps/web/src/projectMode.ts`; no new
  direct `projectMode` comparisons elsewhere (3.35).

What Game Simulation would need from these rules is in
`docs/game-simulation-brief.md` (design only; not a commitment to build).

Primary reference: `docs/domain-model.md` (§ state model and AI proposal
boundary).

## Persistence

Primary project data is stored locally in IndexedDB, reached only through
`apps/web/src/services/storage/` (Slice 3.23a). The connection (`db.ts`, store
names, upgrades), the shared request helpers (`idbRequest.ts`), and every
repository (`repositories/`) live there. The rulesets database (`worldbuilding-desk`)
is opened by `repositories/rulesetStorage.ts`. Code outside the folder imports its
index, which does not export `openDb`; ESLint rejects deep imports into the
folder and any use of `indexedDB` elsewhere (tests may reach in to seed
databases). Services that need several stores at once either call a storage
function that takes a pure planner (character identity resolution) or use
`runProjectWriteTransaction`. Components should not introduce new direct
persistence paths when an owning service or store already exists.

Author-typed content belongs in project storage. Since Slice 3.23c that
includes the unfinished first-mechanics form (`mechanics_drafts`, `DB_VERSION`
30, snapshot `schemaVersion` 10). It survives a reload and travels with
backups. Device-local UI preferences go through `utils/browserPreferences.ts`
(collapsed panels through `hooks/useCollapsedPreference.ts`) or a persisted
Zustand store, and they keep their existing keys.

### Browser storage inventory (3.23c)

Slice 5.15 must account for every key below. Most are preferences. The keys
marked **content** hold project text or text derived from it. These are not
author-typed drafts, but a locked vault must still encrypt them, clear them,
or rebuild them after unlock.

| Key | Holds | Kind |
| --- | --- | --- |
| `theme`, `fontSize`, `editorFont`, `editorWidth`, `editorSurface`, `editorLineHeight`, `sourceNoteView` | Display and editor choices | preference |
| `wbd:corkboard:chapter-rail-collapsed:<p>`, `wbd:world-bible:category-rail-collapsed:<p>`, `wbd:lore:document-rail-collapsed:<p>`, `wbd:lore:starter-collapsed` | Collapsed panels | preference |
| `recentCommands` | Command-palette command ids | preference |
| `sceneRosterPreferences:<p>` | Scene roster layout | preference |
| `wbd-workspace-ui` (Zustand) | Drawer layout, selected scene id, pinned stat sheet ids, panel toggles | preference |
| `wbd-app-shell` (Zustand) | Rail state and the **active project record** (name and metadata) | **content** |
| `workspaceReviewPrefs:<p>` | Dismissed unknown names per scene (words from the manuscript) | **content** |
| `progressionContinuityReview:<p>` | Hidden progression-review items | preference |
| `systemHistory:<p>` | App-generated System history; messages name entries | **content** |
| `loreSynopsis:<p>:<subject>:<rev>` | Cached AI synopsis of a character or entry | **content** |
| `inspectorBudget:<p>` | Daily AI consultation counts | preference |
| `wbd:ai:last-provider` | Last chosen AI provider | preference |
| `anthropic_api_key`, `openai_api_key`, `gemini_api_key` | Provider keys, dev and test harness only (behind `import.meta.env.DEV`); the desktop app keeps them in the OS-encrypted vault and moves old copies out | secret |
| `worldbuilding-desk:diagnostics` | Redacted error ring buffer (slice 5.6) | diagnostic |
| `wbd.routeDebugLog`, `wbd.routeEventLog` | Route-change debug log | diagnostic |
| `wbd:first-run-checked`, `wbd:onboarding-guide-projects`, `wbd:onboarding-guide-dismissed:<p>`, `wbd:dogfood-tools` | Onboarding state and the dogfood-tools switch | preference |
| `wbd:first-mechanics:<p>:<entity>` | Legacy mechanics drafts; moved into `mechanics_drafts` the next time the World Bible opens a character in that project, and removed with the project | legacy, migrating |

`sessionStorage` holds one more: `wbd:assistant-conversation[:<scope>]:<p>`,
the author's assistant chat for the current tab (**content**, cleared when
the tab closes). 5.15 already names assistant conversations, so this inventory
leaves the chat where it is.

A change that spans several stores and must not be left half-done — accepting
or removing canon is the main case — commits through
`runProjectWriteTransaction` (`services/storage/projectWriteTransaction.ts`):
read with the ordinary getters, plan in plain code, then write every record in
one `readwrite` transaction using each store's `…InTransaction` writer, which
keeps that store's validation and change event. Change events fire only after
commit. Derived indexes (retrieval, memory) update after the commit and can
be rebuilt; bookkeeping such as resolving a canon-decision cluster may follow
as a separate step, because leaving it open is safe.

Importing as a new project gives every record a new id
(`projectBackupIdRemap.ts`, slice 3.24b), so a backup can be copied into the
browser it came from without touching the source. One old-to-new map is built
first, and every string in the backup is rewritten through it. References in
any field follow, including fields added later. Ids the app derives keep their
shape: `settlement:<project>:global` gets the new project id. A merge keeps
ids, except those that belong to another project; those get ids derived from
the target and the old id, so merging the same backup again updates in place.
Restoring into the source project changes no ids. Ruleset definition ids are
never remapped. As a safety net, `projectBackupCollisions.ts` (3.24a) still
refuses, before any write, an import that would overwrite another project's
record.

Project backup is the portability boundary. Derived RAG/Shodh data may be
rebuilt from primary records. Every project-scoped store is either backed up
or named, with its reason, in `BACKUP_EXCLUDED_STORE_NAMES`
(`services/storage/db.ts`, slice 3.64). The import writes
`BACKED_UP_STORE_NAMES`, and `projectBackupStores.test.ts` fails when a new
store is in neither list or is dropped by export or import.

Project deletion removes the manifest and all project-owned records in the
main database in one transaction. The legacy ruleset database is separate:
deletion snapshots its ruleset and restores it if the main transaction fails.
This is compensating recovery, not a cross-database atomic transaction.
Retrieval and memory connections, including cached inherited providers, close
before derived databases are deleted. Blocked/error cleanup fails before any
primary deletion so it can be retried; it must never be treated as success.

Roadmap Slice 5.15 adds an optional project-vault boundary. A vault must cover
every project-owned persistence service and persistent derivative, not only
document content. A random per-project data key encrypts records with
authenticated encryption; a versioned passphrase-derived key wraps that data
key so passphrase changes do not require rewriting the project. Only the
minimal versioned unlock manifest may remain outside the vault. Plaintext may
exist in process memory while unlocked, but no component may introduce a
parallel plaintext persistence path, preview, cache, search index, recovery
copy, or migration backup.

Vault enablement and disablement are verified, rollback-safe migrations. The
encrypted copy must be complete and readable before plaintext removal;
failure or cancellation leaves the original representation unchanged. The
normal pre-migration backup rule below does not authorize a plaintext backup
while enabling a vault. There is no application or hosted passphrase-recovery
path. Replacing live records is not secure deletion: packaged-profile scans
must keep proving that no live app-owned store contains planted text, while
privacy copy states that Chromium's append-only storage can retain fragments
from earlier unprotected writes until those pages are reclaimed.

The vault seam (5.15a, `services/storage/vault/`) is the connection that
`openDb()` returns, plus the rulesets database. It seals records on `put`
and opens them on `get`/`getAll`/`index().getAll`, and it refuses cursors,
because `cursor.update` would skip sealing. A new persistence path is
covered as long as it goes through `openDb()`. Opening the database with
`indexedDB.open` directly (only `openRawDb` and the vault service may do
this) or adding a separate database bypasses the vault. The seam uses
synchronous AES-GCM (`@noble/ciphers`), so a sealed write can sit inside a
`runProjectWriteTransaction`. The data key lives only in the in-memory
registry, so a reload locks every vault. Retrieval and memory stores open
through `openDerivedRecordStore`, which keeps a protected project's records
in memory only, and the content keys below go through
`projectBrowserStorage`, which does the same (5.15b). A new derived database
or content key must use these too.

IndexedDB's structural `DB_VERSION`, per-project `storageSchemaVersion`, and
portable project-snapshot `schemaVersion` are separate contracts. Opening a
project runs the deterministic per-project migration chain before consumers
read project data. Migrations advance exactly one version, are idempotent, and
checkpoint only after success; a recoverable project-scoped IndexedDB backup
is captured before the first step. Projects or backups written by a newer app
fail closed with an update instruction. Snapshot imports run their own
ordered compatibility chain before validation and persistence.

## Application Boundaries

### Web UI

Routes compose workflows and presentation. Domain transformations, matching,
validation, persistence, and replay should live in services or framework-neutral
helpers rather than growing inside route components.

Large routes should be decomposed incrementally around coherent workflows.
Avoid broad rewrites that move complexity without clarifying ownership.

### Desktop host

The Electron process owns privileged operations, provider credentials, and
every provider request. Keep the IPC surface narrow, validate payloads at the
boundary, allow
provider addresses and external URLs only through explicit scheme/host
policies, and keep the main window on the renderer (`will-navigate` guard).
The desktop package is linted and unit-tested like the other workspaces.

The preload bridge (`apps/desktop/src/main/preload.ts`) exposes fixed channel
names only; none comes from the renderer.

| Channels | Direction | Registered in |
|---|---|---|
| `llm:complete`, `llm:stream`, `llm:stream:cancel`, `llm:local-context-size` | renderer → main (`invoke`) | `apiHandler.ts` |
| `provider-keys:status`, `provider-keys:set`, `provider-keys:clear` | renderer → main (`invoke`) | `apiHandler.ts` |
| `updates:get`, `updates:check`, `updates:download`, `updates:install`, `updates:set-check-automatically`, `updates:open-release-page` | renderer → main (`invoke`) | `updateIpc.ts` |
| `backups:get`, `backups:choose-folder`, `backups:set-preferences`, `backups:write`, `backups:record-run`, `backups:close-run-finished` | renderer → main (`invoke`); only `backups:write` touches files, inside the folder chosen in the native dialog | `scheduledBackupIpc.ts` |
| `spellcheck:check`, `spellcheck:suggest`, `spellcheck:get`, `spellcheck:set-enabled`, `spellcheck:add-word`, `spellcheck:remove-word`, `spellcheck:set-project-words` | renderer → main (`invoke`); words only, never a path; `spellcheck:check` comes from the preload's `webFrame` spell-check provider | `spellCheckIpc.ts` |
| `interface-size:get`, `interface-size:set` | renderer → main (`invoke`); only the five listed sizes are accepted | `interfaceSizeIpc.ts` |
| `llm:stream:chunk`, `llm:stream:complete`, `llm:stream:error` | main → renderer (events) | `apiHandler.ts` |
| `backups:changed`, `backups:run-before-close` | main → renderer (events) | `scheduledBackupIpc.ts`, `main.ts` |
| `updates:changed` | main → renderer (event) | `updateIpc.ts` |
| `spellcheck:changed` | main → renderer (event) | `spellCheckIpc.ts` |
| `interface-size:changed` | main → renderer (event) | `interfaceSizeIpc.ts` |

A new channel goes in this table in the same change.

### Rules engine

`packages/rules-engine` is framework-independent and testable without React.
It owns the live manuscript-time state core (`src/manuscript/`), the ruleset
and game-rule schemas, and the rule evaluation classes (`RulesEngine`,
`ConditionEvaluator`, `EffectApplicator`, `FormulaParser`). Rules UI adapts
engine concepts for authoring without moving domain logic into components.

- Formulas are evaluated by a restricted mathjs instance; functions that can
  evaluate code or modify the instance are disabled inside expressions. Keep
  it that way before evaluating any author- or model-supplied formula.
- Wall-clock simulation (`StateManager`, effect timers, exposure tracking)
  lives under the non-exported `src/experimental/` path. Nothing in the app
  may import it until those concepts are rebuilt on manuscript time.
- Design reference for later rule work (derived values, rule-proposed
  commands, rule-based continuity checks):
  `docs/archive/rules-engine-plan.md`.

## UI Architecture

The application uses shared theme tokens in
`apps/web/src/styles/theme.css`. Component styles must use the established
token vocabulary rather than one-off variables or hardcoded colors.

Shared page chrome, dialogs, alerts, focus behavior, and form primitives should
be reused across routes. The product must remain operable at the mobile
breakpoint and by keyboard.

Design authority: `docs/product-blueprint.md` (design system and
navigation/IA sections).

## Verification Strategy

Use layered verification:

- type checking and lint for static correctness
- unit tests for schemas, services, matching, state replay, and transformations
- rules-engine tests for deterministic mechanics
- web and desktop builds for integration
- focused browser smoke for author workflows
- packaged desktop validation for IPC, provider streaming, file operations, and
  external links

Smoke coverage should target trust and data-loss boundaries rather than mirror
every visual detail.

The roadmap's verification policy defines the required tier. Web CI uses a
tested, conservative path classifier: known documentation/size-gate work skips
application tests, explicit local UI scopes select related browser workflows,
and shared, high-risk, CI-policy, or unmapped changes select full coverage.
The dependency audit runs first, and the other application checks wait for it.
Full browser coverage is partitioned into five disjoint groups of similar
duration. Superseded PR
runs are cancelled; a final aggregate check fails on planning failures or
unexpectedly skipped selected jobs. Full release coverage is started by hand.

Test-result reuse requires an identical application/test/dependency/CI tree
and coverage fingerprint, a successful source workflow, and a successful
preceding run on the same head repository/branch. Missing or uncertain proof
causes fresh tests. Current production dependency advisories are audited even
when test results are reused. This keeps documentation-only close-outs quick
without turning cancelled or unverified code into a passing check.

## Current Architecture Risks

1. Persistence has one boundary (`services/storage/`, Slice 3.23a), and
   project-scoped reads use a `projectId` index (3.23b). As of 3.23c, no
   author-typed draft remains in `localStorage`. Several keys still hold
   project-derived text (see the browser storage inventory under
   Persistence), and 5.15 must encrypt, clear, or rebuild each of them.
2. Slice 3.22 moved the remaining hook-held domain logic into tested
   services: World Bible draft, classification, and review-queue planning
   (`services/worldBible/worldBibleEntityPlans.ts`) and Workspace stat-block
   resolution (`services/workspace/statBlockResolution.ts`), with the hooks
   split by responsibility and none over 600 lines. The compendium is split
   into pure mechanics and two repositories, pinned by characterization tests
   that 3.23a uses as its safety net. Scene-roster
   mutation planning already lives in pure workspace services; its hook owns
   confirmation, validation, persistence calls, and React state. Service-owned
   roster and Lore Inspector types keep production services independent of
   components.
3. The rule evaluation classes are tested and hardened (Slice 3.11) but no
   app path uses them yet; wiring them in (backlog R3–R5) must keep rule
   output to derived views and author-confirmed proposals.
4. The hotspot freeze introduced in Slice 3.14 now covers non-test source
   files over 1,000 lines (Slice 3.18). Existing files above that threshold
   may shrink but cannot grow past their recorded baseline; new files cannot
   cross the threshold. Compendium form drafts and submit handlers live in
   focused hooks beside its tab components, mounted for the route's lifetime;
   pure parsing and validation belong to the Compendium service helpers.
   Other large routes still hold substantial per-form state. Continue incremental,
   responsibility-based extraction rather than broad rewrites.
5. Provider capabilities are not yet normalized behind one proposal/action
   contract.
6. Some assistant/retrieval behavior still needs realistic provenance testing.
7. The renderer has no network egress beyond loopback: the embedding model
   ships with the app and the CSP allows no download host. Keep it that way;
   any new destination needs a CSP change, a test, and a line here.

Evidence for risks 1, 2, and 4:
`docs/archive/architecture-review-2026-10-17.md`. Prior evidence:
`docs/archive/architecture-review-2026-10-06.md` (assistant request policy,
closed by Slices 3.17 and 1.4a) and
`docs/archive/architecture-review-2026-10-03.md`.

## Change Rule

Update this document only when a durable architecture boundary changes.

Implementation status belongs in `PROJECT_STATUS.md`; execution tasks belong in
`docs/road-to-market.md`; point-in-time audits and completed plans belong in
`docs/archive/`.
