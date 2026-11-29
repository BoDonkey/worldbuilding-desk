# Domain Model — Lore, Canon, State, and AI Proposals

Last updated: 2026-09-23

This is the domain specification authority. It consolidates the durable
contracts from `freeform-lore-ingestion-architecture.md`,
`canon-decision-workflow.md`, `customizable-state-model-spec.md`, and
`ai-assisted-item-authoring.md` (full originals, including design rationale
and historical implementation deltas, are preserved in `docs/archive/`).

Most of the lore/canon/state contracts below are implemented;
`PROJECT_STATUS.md` records what currently exists. Item authoring remains a
proposal. The standing trust rule for everything here:

> Models propose. Deterministic application code validates. Authors approve.

## 1. Lore and Canon Model

Three layers separate "written in notes" from "accepted as canon":

1. **`LoreDocument`** — author-facing free-form source material: dossiers,
   place histories, faction notes, timelines, imported `.docx`/`.txt`/`.md`.
   Stored immediately, links to characters/entities, never auto-canon.
2. **`FactProposal` / `LoreEntityProposal`** — internal, schema-validated,
   evidence-backed, confidence-scored interpretations extracted from lore
   documents. Never user-authored JSON; never a direct canon-write path.
3. **Accepted canon** — `CanonicalFact` records (plus alias storage and
   materialized `Character`/`WorldEntity` field updates) linked back to source
   document, evidence span, and acceptance metadata.

`WorldCanvasDocument` sits outside these three layers. It is optional,
project-scoped exploratory planning: a compatible persisted `premise` presented
as Core Idea, author-opened lenses containing stable repeatable sketches, and
Open Threads. Sketches preserve explicit destinations to Source Notes, Open
Threads, and World Bible records; Open Threads retain open/settled/set-aside
history. It is never canon, never an extraction source, never indexed for
retrieval, and never written into World Bible records, canonical facts, or
state. Moving a Canvas idea into canon requires the same explicit author
action and validation as any other proposal or source material.

Keeping Canvas material as a Source Note creates a provenance-marked snapshot
through the normal `LoreDocument` and indexing path; later Canvas edits never
rewrite that note. A canon anchor opens the normal author-selected World Bible
create flow and records only a backlink after the author saves the record. It
does not accept factual assertions. The ordinary World Bible concept/setting
record remains the owner for an overarching canon anchor; there is no separate
World Foundation canon object.

The Canvas Reference Palette is a derived view over those existing stable
links plus deterministic project-record suggestions. A palette pin reuses the
Canvas link arrays; it does not copy source text or create a second record.
World Bible references retain their accepted-canon trust label, Source Notes
retain their source-material label, and missing targets remain explicit until
the author unpins them. Suggestions never become links without an author
action and are not added to retrieval or model prompts.

Canvas coaching is a separate, author-invoked proposal path. Deterministic
retrieval supplies only applicable author-vetted craft chunks, while an
explicit per-request selection may supply World Bible names/aliases or Source
Note titles. Source Note bodies and manuscript prose are outside this contract.
The application validates the entire model response and expected proposal kind
before showing anything actionable. Replacement wording and proposed Open
Threads remain read-only previews until confirmation, then deterministic
application code verifies that the focused Canvas text is still current before
writing only the confirmed Canvas change. The model cannot write Canvas,
canon, or state directly.

Key rules:

- The fact vocabulary (`alias`, `role`, `occupation`, `affiliation`,
  `relationship`, `species`, `heritage`, `identity` (gender and pronouns),
  `trait`, `ability`, `appearance`,
  `belief`, `goal`, `timeline_marker`, …) is application-defined with
  deterministic per-type validation; do not grow it into an open ontology.
- Canon is dual-written: `CanonicalFact` is the authoritative machine-readable
  record; a curated subset materializes into user-facing fields and can be
  rebuilt from facts.
- Alias extraction is a special fact path that writes to alias storage on
  acceptance, keeping consistency matching and lore extraction aligned.
- Canonical facts may have optional manuscript-time boundaries stored as
  stable scene references: `validFromSceneId` is inclusive and
  `validUntilSceneId` is exclusive. Their meaning is resolved from current
  manuscript order at use time; ordinal positions are never persisted. A
  conflicting later fact is accepted by superseding the current fact at an
  author-selected scene, preserving both records and closing the earlier
  fact at that boundary. Missing boundary scenes fail closed rather than
  making a bounded fact timeless. Character-package imports remove these
  project-specific scene references because the package does not carry the
  manuscript; full project backups preserve them.
- Canon-grounded consistency checks rely only on accepted canon (records,
  aliases, canonical facts, accepted state mutations) — never on raw lore
  text, which legitimately contains brainstorming and contradictions. Raw lore
  may appear as supporting context only. Consistency findings remain advisory
  and never block drafting.
- **Fact-anchored contradiction detection carries no fictional attribute
  rules.** Which attributes matter comes only from accepted facts: each
  fact's value is parsed into a slot (head noun plus one modifier, or a
  number) and scene text attributed to the fact's entity is compared in that
  slot. The engine may know *linguistic* value classes — colors, numbers,
  negation — because they are true of English, not of any story; it must
  never carry lists of what characters, creatures, or places have. A
  competing scene modifier is a conflict only when it is an explicit
  negation, a different number, or a member of the same value class, where
  classes are built-in linguistic ones or *learned* from the author's own
  canon (other accepted values of the same fact type and head noun).
  Adjectives outside any class never fire. Attribution is per claim: the
  nearest preceding known-entity mention; the speaker of quoted dialogue is
  never the subject of claims inside the quotes; second-person speech
  resolves to the preceding narrative block's remaining entity. Paraphrase
  and implication are out of reach for this path by design and belong to
  the author-triggered, evidence-validated model check (roadmap 4.38).
  Precision is measured against the checked-in continuity corpus.
- **The model-assisted canon check proposes; code decides what is shown.**
  Only on an explicit **Check this scene against canon**: one scene's text
  (capped at 12,000 characters) and the accepted, valid-at-scene facts about
  entities it names go to the configured provider; one `canon-check`
  consultation is spent only when something is sent. A candidate survives
  only if it cites a fact that was sent and quotes text that exists
  verbatim in the scene; everything else is discarded and counted. Survivors
  are previewed, join the review queue only on the author's confirmation, are
  labeled model-assisted, and are dismissible. They live in the shared
  review model (4.53): saved with the project review run, underlined in the
  editor, counted in the review indicator, kept through re-reviews and
  project review runs, and dropped when their quoted text leaves the scene. Nothing is applied to
  canon, facts, or state. Corpus `modelCheckTargets` record the structural
  non-hits this path exists for, measured separately from `expected`.

### Retrieval integration

RAG document types: `scene`, `worldbible`, `rule`, `lore`, `canon_fact`.
Accepted facts index as compact factual summaries. For consistency
validation, retrieval prefers `canon_fact` > `worldbible` > `lore` > `scene`;
creative assistance may use a broader mix. Assistant context carries explicit
trust-tier labels (accepted canon, accepted canon facts, linked Source Notes,
general Source Notes, scene drafts, rules references), with a modest ranking
boost so accepted canon outranks Source Notes on close matches. A Source Note
saved from an AI session (`source.type: 'ai-session'`) adds "saved from an AI
session, may be model-written" to its label, and extraction skips its
"Suggested details from the character lab (not canon)" block. Pending and
rejected proposals stay out of ordinary assistant context. Derived RAG/Shodh
indexes are rebuildable and never the source of truth.

Bundled writing-craft references are not another project RAG document type in
the trust hierarchy above. A `craft` chunk belongs to a separate, read-only,
coach-scoped corpus. It is instructional reference material: never canon,
never a Source Note, never project evidence, and never eligible to answer a
factual question about the author's world. Only an explicit coaching request
may retrieve it and pair it with separately cited manuscript evidence.

## 2. Canon Decision Workflow

The layer between extraction and source-of-truth canon. Extraction is
aggressive about finding candidates; canon decision is conservative about
creating truth.

Flow: `extract -> cluster -> review -> decide -> apply -> reindex`.

- Deterministic clustering groups related candidates into small, comprehensible
  `DecisionCluster`s (entity identity, fact conflict, alias resolution) with
  confidence scores and reason codes (`exact_normalized_match`,
  `high_token_overlap`, `alias_collision`, `same_fact_type_same_target`, …).
  No mega-clusters; the LLM does not form clusters.
- Author resolutions: `merge`, `alias`, `keep_separate`, `accept_new`,
  `accept_update` (supersede), `reject`, `defer`. Each applies through
  deterministic handlers (merge helpers, alias storage, fact supersession).
  Supersession requires an explicit "as of this scene" choice; it never
  deletes the earlier truth or guesses a manuscript boundary.
- Suppression memory remembers `keep separate` / alias decisions so resolved
  pairs are not re-flagged without new evidence.
- LLM rubber-duck role is reasoning aid only: summarize a cluster, compare
  candidates, suggest options, draft wording. Forbidden: creating canon,
  silent merges, silent fact rewrites, resolving identity without author
  action.
- Extraction review ("is this worth tracking?") and canon decision review
  ("how does this fit into truth?") remain separate UI surfaces.

## 3. Manuscript-Time State Model

Answers "what is true at a specific point in the manuscript?" with three
layers: schema (ruleset stat/resource definitions plus tracked-state
metadata), snapshot (current known state), and timeline (accepted mutation
events in manuscript order). Canon says what exists; state says what can
change; the mutation ledger says when it changed.

- Tracked fields come from existing ruleset `statDefinitions` /
  `resourceDefinitions` — no parallel field-definition system.
- Field taxonomy: snapshot stats, resources (current/max), statuses,
  inventory/equipment, progression (XP and level), descriptive state
  (location, allegiance, disguise).
- Command set (typed, explicit, `set` vs `change` never conflated):
  `resource_set`, `resource_change`, `stat_set`, `stat_change`,
  `status_apply`, `status_remove`, `inventory_add`, `inventory_remove`,
  `inventory_consume`, `inventory_equip`, `inventory_unequip`, `location_set`,
  `xp_gain`.
- Progression (3.34a): a sheet's `level` and `experience` are starting
  values. Accepted `xp_gain` commands (actor, amount, optional reason; a
  negative amount corrects an earlier gain, and XP never drops below zero)
  add to the XP in scene order. An optional ruleset `levelTable` (rows of
  `level` ≥ 2 and total `experience`) derives the level: the highest row
  reached, never below the sheet's starting level. Without a table the level
  stays as the author set it. Level-ups never rewrite prose, and no reward
  (stat points, unlocks) follows from them. The snapshot, stat cards, inserted
  stat blocks (as of the end of the scene being edited), and Character Sheets
  history show the replayed values.
- Positions and places (4.77): `location_set` carries the written
  `locationName` and an optional `placeId` naming a place record; replay keeps
  both (`locationPlaceId`), and a later move written as text clears the id.
  Saving links a name that matches exactly one place record by normalized name
  or alias (case, punctuation, and a leading "the" ignored); anything else
  stays text and appears in the World Bible queue **Positions not linked to a
  place**, where the author links, creates a place, or keeps it as text
  (`ProjectSettings.placeNamesKeptAsText`). The link is not part of a change's
  identity, so re-derived moves still match accepted ones. Displays use the
  linked place's current name, falling back to the written text. The location
  continuity check compares ids when both sides resolve to a place and treats
  a place and one inside it as agreeing.
- Movement (4.78, `services/worldBible/placeMovement.ts`,
  `services/state/placeMovementReview.ts`): positions at a scene and a
  character's path come from replaying accepted `location_set` changes; a
  position resolves to its live `placeId`, else to the one place its name
  matches. A move is explained when one place contains the other or a chain
  of connections links them; a connection serves the places inside its
  endpoints, places both ends share do not count, and one-way connections are
  followed forward only. Places with no connection anywhere in their chains
  are not checked. Review warns on an unexplained move with no travel cue
  between the two positions, and on a position whose name matches no place
  or several, skipping `placeNamesKeptAsText`. Both are `STATE_CONFLICT`
  findings marked with `placeCheck`; they run only when place records are
  passed in.
- `StateMutationEvent`s are scene-scoped, explicitly ordered
  (`sceneOrder` → `sceneSequence` → `sourceRevision` → `createdAt`),
  replayable, and invalidatable when source scenes change; invalidated events
  stay in the ledger for audit but are ignored in replay.
- `sceneOrder` is a cache of the scene's 1-based place in the manuscript; the
  scene list is the truth (3.38). Read events through
  `loadStateMutationEventsInSceneOrder` (`services/state/stateSceneOrder.ts`),
  which renumbers them from the scene list and invalidates events whose scene
  is gone. Moving a scene renumbers its events; deleting a scene invalidates
  them.
- Write events through `services/state/stateChangeSave.ts` (3.40), not the
  ledger repository. `saveStateChange` checks shape, ruleset, and every
  command against replayed state, then saves; `acceptStateChangeProposal`
  reloads the suggestion and the ledger and runs the same checks. The checks
  are in `stateChangeValidation.ts`. `saveStateChangeRecord` is for an event
  whose commands did not change (re-anchor, reorder).
- **What is fixed in an accepted event, and what may change.** An accepted
  event is never deleted, and the app never changes on its own what it
  records: its `id`, `sceneId`, `sourceType`, `createdAt`, and its commands
  (who: `actorId`; what: the kind and the item, stat, or place name it names;
  how much). Legacy `actorId`s stay as written; replay resolves them through
  the actor-resolution map. Only the author changes a command, by editing the
  change through `saveStateChange`, which runs every check again. The app may
  update:
  - *Where the change sits:* `sceneOrder`, `sceneTitle`, `sceneSequence`,
    `scenePosition`, `sceneAnchor`, `label`, `sourceRevision`, and
    `sourceHash`. This happens when scenes move (`stateSceneOrder.ts`), when
    the author re-anchors the change, and when a scene is reviewed again and
    still yields the same commands (`reconcileSceneStateMutationEvents`).
  - *Its place link:* `placeId` on a `location_set` command, which is not
    part of the change's identity (4.77). A position name links to a place
    record when it matches exactly one, the author can link or create one
    (`useUnlinkedPlacePositions`), and a place merge repoints it
    (`placeMerge.ts`).
  - *Its status:* `accepted` → `invalidated`, with `invalidatedAt` and
    `invalidationReason`, when its scene is deleted, a re-review no longer
    finds it, or the author invalidates it. Invalidated events stay for audit.

  A migration or feature that needs to change a fixed field is a contract
  change: record it here first.
- Replay: accepted events only, applied over a `CharacterSheet`-derived
  baseline; last accepted set-style command wins, additive commands
  accumulate, invalid commands are rejected before persistence.
- Descriptive state (4.27): a World Bible character without a sheet is a
  state subject keyed by its entity id. It replays from an empty baseline
  (no location, nothing held, no ruleset defaults) and accepts only
  `location_set` and `inventory_*` commands
  (`DESCRIPTIVE_STATE_COMMAND_TYPES` in the engine). There is no stored
  starting state: an author records a character's opening location and items
  as changes in their first scene. App code builds subjects with
  `buildStateSubjects` (`services/state/stateSubjects.ts`); derivation,
  continuity review, the review queue, and the Workspace scene roster and
  capture dialogs (4.27b) work on subjects, not sheets; new commands use the
  subject's World Bible id.
- Deterministic review may compare prose observations with replay immediately
  before their evidence span. Impossible proposed commands surface as
  warning-level `INVALID_MUTATION` findings; incompatible custody, equipment,
  or static-location claims surface as warning-level `STATE_CONFLICT`
  findings citing the accepted scene that established the prior state.
  Movement cues suppress static-location conflicts until state catches up.
  Review and assistant custody answers use the same ordered manuscript walk.
- Proposal layer (manual, deterministic extraction, or local LLM — with
  confidence/evidence/status) is strictly separate from the accepted mutation
  ledger. LLM integration affects proposal generation only; it never changes
  the event schema, replay rules, or ordering.
- Subject scope is character-first: every World Bible character, with or
  without a sheet. The event schema permits later expansion to locations,
  factions, items, and world.
- The command types, schemas, ordering, application, replay, and ruleset
  validation live in `packages/rules-engine/src/manuscript/`; persistence and
  project lookups stay in the web app.
- Each kind of change has one module per side, grouped by family (resource,
  stat, status, inventory, location, progression). The engine module
  (`packages/rules-engine/src/manuscript/kinds/`) holds the command type,
  schema, replay step, state and ruleset checks, label, and before/after
  summary; no UI. The app module (`apps/web/src/services/state/kinds/`) holds
  the Character Sheets form fields, the Workspace composer input, editing an
  existing command, the AI observation mapping, the history label, and the
  dashboard category. Each side has a registry (`stateMutationKinds`,
  `appStateKinds`) typed over the whole command union, so `tsc` fails when a
  kind lacks a piece. The form and composer dropdowns, the discriminated-union
  schema, and the AI observation enum all come from the registries. Kind
  modules build commands; they never decide whether a command is proposed or
  applied (the caller does) and never read scene fields.
- One change vocabulary: Compendium consumable effects become commands only
  through the kind modules (`consumableEffectToCommand`), and rules-engine
  `Effect`s through `translateEffectToStateMutationCommand`, which maps
  `stats.<id>` and `resources.current.<id>` with plain values and reports
  anything else (formulas, min/max limits, other targets or operations) as
  not translatable. Stored effect shapes are unchanged.

### Adding a state-change kind

1. Engine: add the command type, its Zod schema, and its registry entries
   (`apply`, `label`, `summarizeEffects`, plus `validateAgainstState`,
   `validateIds`, or `validateValueTypes` when they apply) to the family's
   module in `manuscript/kinds/`, or to a new family module.
2. Engine: add the type to the `StateMutationCommand` union in
   `manuscript/types.ts`. A new family also needs one spread line each in
   `stateMutationKinds` and `StateMutationCommandSchema` in `kinds/index.ts`.
3. App: add the kind's entry (form fields, composer input, `fromObservation`,
   history label, dashboard category) to the family module in
   `services/state/kinds/`. A new family needs one spread line in
   `appStateKinds`. Forms reuse the existing field types; a kind that needs a
   new kind of input adds it to `SheetFormField` or `ComposerInputSpec` and
   the renderer in `MutationForm` or `PositionedStateChangeComposer`.
4. Run `tsc`: any missing piece fails to compile. Add replay and
   presentation unit tests for the new kind.

Checks that are about one particular kind (for example the continuity
review's location and item conflicts, or stat/resource-only views such as the
basic sheet panel) still name those kinds directly. They are not lists of
every kind, so a new kind does not need to touch them.
- Authored game rules (`WorldRuleset.rules`) are typed by `GameRuleSchema`.
  Every ruleset write moves rules that fail the schema into
  `quarantinedRules`, kept verbatim with their validation issues. Quarantined
  rules are never executed or sent as AI context, survive exports and
  backups, and are shown to the author on the Ruleset route.
- Rule output, when rules are wired in (backlog R3–R5), takes only two forms:
  derived views recomputed at replay and never stored, or proposed
  `StateMutationCommand`s that go through the normal author confirmation.
  Rules never write to the ledger directly.

## 4. Character Identity Contract

_Status: adopted target contract. `PROJECT_STATUS.md` records which parts are
implemented; `docs/road-to-market.md` owns the migration and delivery order._

Authors have one character identity: a `WorldEntity` in a character-kind
World Bible category. Dialogue styling, sheets, state, and transfer are
optional capabilities attached to that identity by stable IDs, not separate
author-facing identities.

### Identity and capability records

- **`WorldEntity` is the sole character identity.** `EntityCategory.kind`
  explicitly distinguishes `'character'` from `'general'`; custom category
  names and slugs remain free-form. Canonical name, aliases, accepted facts,
  provenance, review state, and lore links key off `entity.id`.
- **`Character` narrows to an extension record.** New records require an
  `entityId` foreign key and retain only capability data that has no canon
  home, currently `characterStyleId`. Legacy descriptive fields may remain
  readable during migration but do not own name, description, age, role, or
  notes. Creating or deleting an extension never creates, renames, or deletes
  canon.
- **`CharacterSheet` attaches to canon directly.** New sheets require
  `characterEntityId`, unique per project and entity. `characterId` is a
  legacy-read compatibility field; sheet display names derive from canon.
  A character may exist without a sheet. A sheet cannot create a hidden
  identity: if no canon record exists, creating one is an explicit author
  action first.
- **State events use canonical actor identity.** New commands store the
  character entity ID as `actorId`. An accepted event's `actorId` is never
  rewritten (§3, what is fixed in an accepted event); a persisted actor-resolution map translates legacy character and sheet IDs to
  entity IDs during replay. Name-based actor matching is not part of the
  target model.
- **Facts, aliases, and lore links converge on entities.** All new writes use
  the `entity` target. The legacy `character` target remains a compatibility
  adapter only and resolves through the same identity map until retired.
- **Parent/child inheritance covers canon only.** Inherited entities remain
  read-only context. Character extensions, sheets, and state ledgers do not
  inherit; importing a prior end state as a new baseline requires a future
  explicit author action.

One tested character link resolver owns entity ↔ extension ↔ sheet ↔
legacy-ID resolution for roster, capture, review linking, health, inspector,
grounding, and other consumers. Surfaces must not recreate normalized-name
joins; names are compared only through `normalizeNameExact` and
`normalizeNameLoose` in `apps/web/src/services/names/nameMatching.ts`. Legacy records are classified exactly once as `already-linked`,
`unambiguous-same-identity`, `tools-only-orphan`, `world-bible-only`,
`ambiguous-collision`, or `sheet-only`. Unresolved records remain usable where
safe but are never presented as canon or assistant grounding.

### Migration invariants

1. **Versioned and idempotent.** Character migration runs under the persisted
   schema-version contract, takes an automatic backup first, and uses restore
   as rollback.
2. **No silent merges.** Automatic linking is allowed only for an exact
   normalized-name match that is unique on both sides within character-kind
   categories. Every other collision enters author resolution.
3. **No canon invention.** Migration never creates a `WorldEntity`; only an
   explicit author action can create canon.
4. **Ledger immutability.** Migration never changes the fixed fields of an
   accepted `StateMutationEvent` (§3, what is fixed in an accepted event);
   legacy identity resolves through the actor-resolution map.
5. **Replay parity.** For each linked character, replayed state at every scene
   is byte-identical before and after migration.
6. **Rename stability.** Renaming canon after migration changes no identity
   linkage.
7. **Conservation.** Every legacy character-related record receives exactly
   one classification, and migration-report totals reconcile with store
   counts.
8. **Backup completeness.** Snapshot v2 includes consistency aliases and all
   new link fields. Snapshot v1 and character-package v1 remain importable
   through the classifier; round-trip preserves counts, links, and replay.

These rules preserve the trust boundary: deterministic code classifies and
validates possible links; the author resolves ambiguity and creates canon.

## 4.1 System Negative-Space Records

Mechanics-enabled projects may opt in to one explicit built-in World Bible
category whose `recordType` is `system-negative-space`. The author adds it from
Manage Categories; nothing creates it automatically. Its id is fixed per
project (`system-negative-space-<projectId>`), so it can exist at most once. Its records capture problems
that character progression cannot solve. The category identity comes from the
typed field, never from its editable display name or slug. General-fiction
projects do not expose this category.

Each record remains a normal `WorldEntity` for canon, retrieval, aliases, and
Source Note linking, with an additional author-maintained
`systemNegativeSpace` structure:

- `status`: `open`, `worsening`, `changed`, or `resolved`;
- `sceneIds`: unique stable IDs of explicitly linked manuscript scenes.

Deterministic code validates statuses, removes duplicate links, discards links
to missing scenes, and may summarize counts and linked sources. It must not
infer that prose meaningfully engages the problem or that a power has quietly
solved it. Those are semantic conclusions and remain author-triggered,
model-assisted observations subject to the normal proposal trust boundary.

Project storage and backup snapshot schema 5 register the additive category
and entity fields. Migration leaves existing categories and records
unclassified and unlinked; it never guesses author intent.

## 4.2 Places: Containment and Connections

Design: `docs/places-and-maps-brief.md` § 3. A place is a World Bible record
in a location category (slug hint `location`, `place`, `region`, `zone`); there
is no separate record type. Location records may carry an optional
author-maintained `place` structure (slice 4.76):

- `parentId`: the one place this place is inside. Parents nest to any depth.
  A parent that is the place itself or already inside it is refused, so
  containment is always a tree. Being inside a place implies being inside
  every place that contains it.
- `connections`: links to other places, each with an `id`, `toId`, `kind`
  (author's word), optional `oneWay` (from this record to `toId` only),
  optional `distance`, and optional `travelTimes` by `mode`. Distances and
  times are `AuthoredMeasure`s: the author's words and/or a number and unit.
  A connection is stored once, on the record where it was added, and read
  from both ends.

Deterministic code (`services/worldBible/places.ts`) trims and de-duplicates
connections, drops empty measures and links to missing or non-place records,
and refuses cycles. Reads stop at missing parents and at cycles in stored data.
AI may propose a parent or connection only as an observation the author
accepts; nothing writes place data without an author save. Project storage
schema 10 and backup snapshot schema 12 register the additive field. Project
storage schema 11 and backup snapshot schema 13 link existing positions to
places once, where a name matches exactly one place record (4.77).

## 4.3 Maps, Placements, and Distance

Design: `docs/places-and-maps-brief.md` §§ 4–5 (slice 4.79). Coordinates
belong to a map, never to the world; there is no global grid.

- **Map** (`WorldMap`, store `maps`): `name`, `distanceUnit` (the author's
  word: miles, leagues, squares), `scale` (distance units per map unit),
  optional `image` (the author's imported background, stored inline as a
  data URL with its pixel size, slice 4.80; one map unit is one pixel), and
  optional `parentPlacement` (the point where the whole map sits on a larger
  map), and optional `grid` (slice 4.81: `kind` square or hex, `cellSize`
  in map units between neighbouring cell centres, `hexOrientation`, and an
  origin). A grid map's unit is squares or hexes and its scale is one cell
  per `cellSize`. Parent maps nest; a map
  that would sit on itself or on a map inside it is refused.
- **Placement** (`place.placements` on a location record): `{mapId, x, y}` in
  that map's units, at most one per map.
- **Unit conversions** (`ProjectSettings.unitConversions`): "1 `from` =
  `factor` `to`", set by the author. Units compare by name ignoring case and
  a plural "s"; no other conversion is assumed.

Distance (`services/worldBible/placeDistance.ts`) uses the most trusted source
and always returns it: (1) authored distance or travel time on a direct
connection; (2) the shortest route over connections, adding up legs whose
units the conversions link; (3) a straight line on the most detailed map both
places share, lifting a placement through parent placements, times that map's
scale. On a grid map the straight-line figure is instead the number of cells
between the two points (a diagonal step counts as one square; hexes count hex
steps), and says it was counted on the grid. A straight line never replaces an
authored or route figure. Figures in
units no conversion links are returned side by side and never compared.

A place with no point on any map is measured from the point of the nearest
place it is inside that has one, and the figure says whose point it used
(author decision, 2026-11-14). When both places would use the same record's
point, there is no straight-line figure.

Placements and child maps that point at a deleted map are ignored when read.
Validation lives in `services/worldBible/maps.ts`. AI never places pins, sets
scales, or writes distances. Project storage schema 12 and backup snapshot
schema 14 register the maps store and placements (additive); backups and
import-as-copy carry and remap map ids.

## 5. AI Proposal Boundary and Item Authoring

_Status: item authoring is a product proposal (2026-07-26); the shared
proposal boundary is the reusable pattern for all author-invoked AI actions._

Description-first authoring: the author describes an item in prose, saves it
with or without AI, and optionally gets a compact evidence-backed proposal —
never a full form to page through. Items are the pilot domain; the same
envelope should later serve stats/resources, statuses, recipes, milestones,
and (last, highest-risk) typed rules and formulas, each behind its own domain
adapter, resolver, and fixture suite.

The common proposal envelope carries: untouched source text, domain, contract
version, operation (create/update/unresolved), target and possible matches,
proposed values, resolved project definitions, evidence spans, origin
classification (`explicit` / `derived` / `suggested` — suggested values never
mixed in as if author-stated), confidence, deterministic validation results,
unresolved terms, and the destination of each accepted change.

Validation boundary (model output is untrusted input): strict versioned
schema, discard out-of-contract fields, verify evidence spans, resolve
references against the active ruleset/project, validate types and ranges,
detect duplicate/ambiguous matches, compute the create/update diff
deterministically. Schema-valid ≠ canon-correct; author approval remains
required. Provider failures degrade to editable text or retry — malformed
output is never repaired and silently committed.

The most important failure metric is **unsupported confident invention**: a
useful model may miss optional fields; it must not quietly create false canon.
Build a fixture suite of realistic item descriptions and evaluate each
provider before product commitment.

Delivery slices (detail in `docs/archive/ai-assisted-item-authoring.md`):

1. Description-first manual creation (no AI required)
2. Basic identity and explicit-value extraction
3. Project-aware mechanics mapping
4. Existing-item update diff
5. Workspace-to-item and state-event handoff (item definition changes stay
   separate from character acquisition/equipment/consumption events)
6. Advanced conditional mechanics — only after fixture evaluation

### Character lab boundary

_Status: implemented (Slices 4.42–4.45, 2026-09-27)._

- **Grounding** comes only from `buildCharacterVoiceContext`: the canonical
  World Bible record and aliases (through the shared character link
  resolver), accepted canon facts valid at the chosen position, the assigned
  dialogue style name, and replayed story state from `buildCharacterSnapshot`.
  A canonical fact whose known source proposal is not `accepted` is
  excluded. Story state is labelled as what is true at that point, never as
  what a character knows; per-character knowledge attribution is not modelled.
- **One prompt module** (`buildCharacterVoicePrompt`) carries the
  in-character rules (may disagree or refuse, no people-pleasing, no invented
  major biography, state uncertainty) for talk, reaction, and scene, and
  embeds grounding in the system prompt so every provider,
  including local Ollama, receives it.
- **Character from a description** treats the reply as untrusted input: a
  strict schema; a name is kept only if the description contains it; every
  stable fact must quote the description and carries that span as evidence.
  Generation is the one lab mode that invents: it asks for appearance,
  biography, personality, voice, wants, relationships, and a secret, but only
  as suggested details, never as stable facts.
  Accepting is an explicit author action that creates a draft `WorldEntity`
  (`needsCompletion`) whose Description field holds the author's own
  description and whose Notes field holds the suggestions the author kept
  (each one explicitly ticked and editable before accept), a linked Source
  Note holding the same, and `LoreFactProposal`s in the ordinary review.
  Unkept model suggestions never enter World Bible fields, and adding to an
  existing character changes none of its fields; an accepted age or occupation
  fact fills an empty Age or Role field on the character entity, as it does
  for legacy character records. A name that matches an
  existing character's canonical name or alias requires an explicit choice:
  add to that character (proposals only, no merge) or create a separate one.

### AI text in the manuscript

- Every path that inserts model-written prose into a scene (assistant scene
  revision, character-scene insert, opt-in scene drafts) applies an `aiText`
  mark inside the same undoable insert transaction, carrying origin,
  provider, model, route kind, and time. The app never applies it in the
  background or to author-typed text; only the author can clear it.
- The mark is provenance, not canon: AI-drafted text reaches canon and state
  only through the ordinary review, like author prose. Exports strip it;
  backups keep it.
- The AI text report reads only these marks: it is a record of what the app
  inserted, not a detector, and unmarked text is never counted.
- Scene drafts require the project's "Allow AI scene drafts" setting (default
  off, not copied to child projects) and AI consultation. They are offered
  only on scenes of 50 words or fewer, send only the inputs the author sees
  plus the present characters' grounding, are cut at 1,500 words in code, and
  write nothing but an author-confirmed scene insert or Scratchpad note. The
  app never removes or disguises provider watermarks.
- Plan and decisions: `docs/archive/ai-scene-drafting-plan.md`.

### Scene snapshots

- A scene snapshot (slice 4.95, `SceneSnapshot` in `entityTypes.ts`) is a
  saved copy of a scene's HTML with a time, an optional author name, and a
  kind: `manual`, or automatic `before-ai`, `before-restore`, `daily`,
  `before-delete`. It records the scene title at the time, to name a scene
  that has since been deleted.
- Snapshots are the author's own text, not canon and not evidence. Nothing
  reads them but the Snapshots dialog: no model prompt, review, retrieval
  index, memory, or state replay. Restoring one is an ordinary scene edit,
  re-reviewed like typing, and always saves the current text as a snapshot
  first.
- They live in the `scene_snapshots` store, read through the `projectId`
  index and filtered by scene (a locked vault record exposes only `id` and
  `projectId`). Backups carry them (snapshot schema 15); a copy remaps their
  ids and `sceneId`. Automatic snapshots are pruned to the newest 20 per
  scene in the same write as a new one; manual ones are never pruned.
  Deleting a scene keeps its snapshots and first takes a `before-delete` one
  of its last text; only project deletion removes them. Manual and
  `before-delete` snapshots are always taken, even of unchanged text.
- A draft milestone (slice 4.96) is not a record of its own: it is the set of
  `milestone`-kind snapshots sharing `milestone.id`, one per scene, with
  `milestone.order` the scene's manuscript position then and `name` the
  milestone's name. They are never pruned. A deleted scene is a `sceneId`
  that has snapshots but no `writing_documents` record; restoring it
  recreates the document under that id, so its snapshots belong to it again.
- A passage alternative (slice 4.97) is an `alternative`-kind snapshot whose
  `content` is the rewrite of one passage, with `passage.original` (the
  passage's HTML) and `passage.originalText` (its text, paragraphs separated
  by a blank line), by which it is found in the scene again. Using a rewrite
  first takes a `before-rewrite` snapshot of the whole scene. Alternatives
  are never pruned and never count as the scene's newest text.

### Record images

- A World Bible record can hold any number of images (slice 4.100,
  `EntityImage` in `entityTypes.ts`): a data URL with type, pixel size, byte
  size, and file name. There is no size limit (author decision, 2026-11-28);
  the record's Images panel shows each size and the total.
- Images are display only. No model prompt, review, retrieval index, memory,
  or state replay reads them, and they are not canon or evidence.
- They live in the `entity_images` store (DB_VERSION 34), read through the
  `projectId` index and filtered by record (a locked vault record exposes only
  `id` and `projectId`). Backups carry them (snapshot schema 16); a copy
  remaps their ids and `entityId`. Deleting a record deletes its images;
  merging moves them to the kept record.
- The record's `portrait` names one image and holds a 160 px thumbnail, so
  lists show it without loading full images. The first image added becomes
  the portrait when there is none. The record form keeps the portrait when it
  saves; a merge keeps the kept record's portrait, or takes the duplicate's.
- Character cards (slice 4.100b): a PNG card's picture is stored with its
  `chara`/`ccv3` chunks removed, so a stored image never holds a stale card.
  It becomes a new character's portrait, or an existing character's only if
  it has none. Card export writes a fresh `chara` chunk into the portrait
  (redrawn as PNG when it is JPEG, WebP, or GIF).
- Character packages carry the chosen characters' images in
  `data.entityImages` (optional, so older packages still import); import
  gives them new ids and repoints `entityId` and `portrait.imageId`.

### Prose-proximate item and state handoff

_Status: accepted product/domain direction (2026-08-16); implementation is
owned by roadmap Slice 4.16._

Item prose can initiate three related but independent outcomes:

1. **Reusable identity/canon.** A World Bible item answers what the item is in
   the setting. Creating one is optional and author-confirmed; ordinary or
   one-off inventory objects need not become canon.
2. **Reusable mechanics.** A Compendium consumable/effect definition answers
   what the item does when used. It may link to a canonical item, but it is
   never created merely because an entity was detected and no effect value is
   inferred from genre convention.
3. **Manuscript-time occurrence.** One or more `StateMutationEvent` commands
   answer what happened to a character at a specific point: acquire, consume,
   equip, change a stat/resource, or apply a status. These events do not edit
   the reusable item definition.

The workspace handoff follows these rules:

- Evidence such as `Bill found a health potion` may prepare an inventory-add
  proposal. State-only tracking is the default; `Save as a reusable world
  item` is an explicit option, not a prerequisite.
- Evidence such as `Bill drank a health potion` may prepare a consumption
  proposal. An exact, stable link to previously approved mechanics may
  prefill inventory and stat/resource effects. If no mechanics exist, the
  author can choose an existing tracked attribute, select `Change by` or `Set
  to`, enter the value, and explicitly choose whether to remember that effect
  for later uses.
- Selection or cursor context supplies the evidence span and scene position;
  known character, sheet, scene, item, and current replayed values are
  preselected. The author sees the complete before/after result and may edit
  every proposed destination before confirming without leaving Workspace.
- One confirmation may run a deterministic, rollback-safe orchestration that
  creates or links the explicitly requested reusable records and then writes
  the accepted scene event. Validation failure leaves all destinations
  unchanged; cancellation writes nothing.
- Exact unique matches may resolve automatically for proposal preparation.
  Ambiguous item/canon/mechanics matches require author resolution and never
  silently merge. Stable IDs, not display names, carry accepted links through
  later renames.
- State-only inventory entries may remain name-based quick entries. Once the
  author links or creates a reusable World Bible item or mechanics definition,
  the accepted inventory command/state retains the corresponding stable
  reference; display labels resolve from the linked definition. Backup,
  import, replay, and rename behavior must preserve those references.
- If consumption is proposed for an item absent from replayed inventory, the
  author chooses `Add one and consume it`, `Consume without inventory
  tracking`, or cancel. The application does not invent an acquisition event.
- Later scene edits make affected proposals stale and use the existing
  invalidation/review behavior. Accepted ledger events keep their fixed
  fields (§3, what is fixed in an accepted event), and reusable definitions are not deleted or rewritten as a side effect.

Deterministic phrase detection is sufficient for the basic path; model help
may broaden proposal generation only through the same evidence, schema,
validation, and author-approval boundary.

Non-goals: automatically designing balanced items or whole rulesets, inferring
genre-standard mechanics as canon, JSON as an author-facing format, requiring
a hosted model for basic authoring, auto-creating stats/resources/rules/slots.

## 6. Writing Coach and Derived Analysis

_Status: accepted product/domain direction (2026-08-30); implementation is
owned by roadmap Slices 4.17–4.22._

The writing coach combines two explicitly different source roles:

1. **Craft reference** explains a vetted pattern and carries its own citation,
   content version, confidence, applicability, detectability, and scope.
2. **Manuscript evidence** shows what the author's draft or accepted structured
   data contains and cites the scenes or records inspected.

The coach must never turn a craft claim into story truth or present library
text as something established in the author's project. Coaching is
author-triggered. A response is read-only advice; only a separate save/apply
action enters the shared proposal → validation → preview → confirmation flow.

Detectability has three meanings:

- **`deterministic`** — the complete observation is computed from explicit
  stored inputs, with no semantic inference. It names those inputs.
- **`model-assisted`** — deterministic code may shortlist evidence, but a model
  interprets narrative meaning. The note says it is an interpretation and
  cites the evidence considered.
- **`practice`** — advice about author behavior or publishing activity that is
  not present in manuscript text. The coach may teach it but must not claim to
  have checked the draft for it.

Absence of a lexical or structured reference is not proof of narrative
absence. Whether an ability would solve a scene, a character has meaningful
agency, a human problem was solved by power, or an in-world reason is adequate
is model-assisted unless the author explicitly recorded the decisive relation.

Derived dashboard observations are read-only and distinct from authored
Corkboard records. Stable links, not title or order heuristics, connect plans
to scenes. Persisted link additions follow the storage-version, backup, and
migration contracts before any comparison relies on them.
