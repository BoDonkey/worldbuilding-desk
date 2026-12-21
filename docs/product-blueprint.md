# Product Blueprint — SagaSpine

Last updated: 2026-10-03

This is the product, UX, navigation, and design authority. It consolidates the
former `product-blueprint.md`, `navigation-ia-decision.md`, `style-bible.md`,
`multi-mode-directives.md`, and the UI-language/a11y guardrails (originals in
`docs/archive/`).

## Core Thesis

SagaSpine should feel like a calm writing workspace that quietly
understands the story around the draft.

The editor is the primary product surface. World data, rules, AI tooling, and
consistency logic are supporting systems that stay mostly invisible until the
author needs them.

**One-sentence summary:** SagaSpine is a writing-first narrative workspace
that keeps the draft and its accepted story truth connected through live
context, soft consistency support, and optional deep world/rules systems.

### Name and verbal identity

The public product name is **SagaSpine**, paired with `sagaspine.com`.
`saga-spine.com` is a defensive domain and should redirect to the canonical
domain. “Saga” signals long-form and series fiction; “Spine” is both a book's
physical backbone and the structure that keeps a long story coherent. Prefer
the short promise **Build stories that hold together.** The name does not
change the product category or authorize enforcement language: review remains
soft, AI remains proposal-only, and the author remains the authority.

Internal compatibility identifiers may retain `worldbuilding-desk`; do not
rename package scopes, persisted keys, portable schema identifiers, or the
desktop application ID as part of the public-brand change.

## Product Promise

What the author should feel:

- I can start writing immediately.
- The app notices important story context without interrupting me.
- I can inspect or correct structure when I want to, not when the app demands it.
- AI helps me refine and reason, but does not take over authorship.

What the product should do: preserve flow, surface context progressively,
track entities and canon passively, offer soft consistency feedback, and keep
advanced systems available for power users without making them mandatory.

### Privacy and data movement

Privacy is a product promise and a selling point, not an advanced setting.

- Projects and manuscripts are stored locally.
- SagaSpine does not send diagnostic telemetry and does not use
  author writing to train AI.
- No background feature sends manuscript or project context to a hosted model.
- Text leaves the computer only when the author explicitly invokes a hosted AI
  provider they configured. The surface must disclose that destination before
  first use and keep the request author-triggered.
- Ollama workflows remain on-device only when the endpoint is the local
  loopback service and the selected model is verified local. Ollama cloud
  models are hosted workflows and must be disclosed as such. A local
  OpenAI-compatible server (KoboldCPP, LM Studio, llama.cpp) is on-device only
  at a loopback address. The app remains
  useful with AI disabled.
- Provider retention or training claims belong to that provider's current API
  terms; SagaSpine must not imply control it does not have.
- Errors and diagnostics remain local. The author may copy a redacted
  diagnostic into a support request, but the app never uploads it
  automatically.

Author-facing copy should say `Stored locally`, `Runs on this computer`, or
`Sends this request to <provider>` where appropriate. Do not use an absolute
`never leaves your computer` claim on a workflow that can invoke a hosted
provider.

Privacy has three distinct author-facing states; never use one as shorthand
for another:

- **Stored locally** — app-owned project data is saved on this computer but is
  not necessarily encrypted by SagaSpine.
- **Locked with your passphrase** — after roadmap Slice 5.15 lands, all
  project-owned content and persistent derivatives are encrypted at rest and
  require the project passphrase after restart, close, or manual lock.
- **Private local AI** — a verified local model is reached through a loopback
  endpoint; neither an Ollama cloud model nor a remote Ollama or local-server
  base URL qualifies.

Project locking is optional. Its recovery warning must be unambiguous: the
passphrase is never stored, SagaSpine has no recovery service or backdoor, and
losing it means losing access. Locking protects app-owned data at rest, not
content visible while the project is unlocked or deliberately exported in an
unencrypted format. Enabling protection on an existing project rewrites the
live app-owned records but is not secure deletion: plaintext fragments from
earlier unprotected writes can remain in browser storage until the operating
system or browser reclaims those pages.

### AI consultation budget

Every model request an author makes costs a **consultation**. The budget exists
to stop runaway loops and surprise provider spend — not to ration deliberate
work. An author who means to keep going must always be able to keep going.

- **One budget per project**, not per feature. An author thinks in "requests
  this project made today", so a single daily counter is the model they already
  hold. Each unit still records which feature spent it, so the usage can be
  broken down without fragmenting the limit.
- **Verified local providers do not spend it.** An Ollama or local-server
  request is local only when it satisfies the boundary above. Verified-local
  requests are reported separately and stop only at a much higher runaway
  guard; Ollama cloud models follow hosted-provider accounting and disclosure.
- **The day resets at the author's local midnight**, and every surface that
  names the reset names it in the author's own timezone.
- **Explain it where it is spent, not in Settings.** Every action that spends a
  consultation states, beside the button and before the request, what it costs
  and what remains after. Settings carries the persistent limit, the reset
  time, and today's per-feature breakdown — it is the reference, not the
  disclosure.
- **Over budget is blocking but not a dead end.** The message says what
  happened, when it resets, and offers more units for today in place, so the
  author is never sent to Settings mid-thought. Units granted this way last for
  today only; the persistent limit stays where the author set it.
- **The budget stays local.** No telemetry, no server-side accounting, no
  account. Clearing site data resets it, and that is acceptable for a guard
  rail rather than an entitlement.

### Hosted response cost ceiling

Hosted requests keep one project-level response-token limit as a hard ceiling
on generated output, including billed reasoning or thinking tokens. Settings
states the largest effective cap (including the fixed 1,500-token floor used
by schema-heavy replies) and the worst-case response charge for an exact model
in the dated, maintained price table. This is explicitly a response-only
estimate: input tokens cost extra. Unknown or custom models retain the token
ceiling but show no guessed price.

Provider policy minimizes hidden output within that ceiling: Anthropic
thinking is not enabled, OpenAI reasoning families use low effort and
`max_completion_tokens`, Gemini 2.5 Flash disables thinking, Gemini 2.5 Pro
gets its minimum allowance when the cap can contain it, and Gemini 3+ uses low
thinking. If Anthropic, OpenAI, or Gemini reports that the ceiling stopped the
reply, the app discards the incomplete result and tells the author to raise
**Max response tokens** in Settings. Local Ollama and the local model server
remain uncapped and unpriced; a local server reply cut off at its own length
limit is also discarded.

## Positioning

Against general AI writing tools (which optimize for generation speed and
prompt-driven output), SagaSpine differentiates on context continuity,
story-aware assistance, passive lore/canon capture, and consistency support
inside the writing flow.

Against wiki-style lore tools (which require manual upkeep), SagaSpine
grows structure from the manuscript, connects writing to world context, and
makes references and consistency useful in the moment of drafting.

Differentiators worth preserving: integrated lore and manuscript context,
inline consistency review, parent/child canon inheritance, local/project
memory support, optional rules/stat infrastructure for system-heavy fiction,
and import/export/backup flows suitable for real writing projects.

## UX Principles

1. **Writing comes first.** No onboarding wall before drafting, no required
   schema setup before the first scene; the default route privileges the
   manuscript editor.
2. **Structure is progressive.** Characters, lore, rules, and systems appear
   when relevant; advanced surfaces stay collapsed or hidden by default.
3. **Feedback is soft.** Consistency review flags, never blocks; suggestions
   are dismissible; review feels closer to a linter than a compiler.
4. **AI is assistive.** AI refines, explains, summarizes, and suggests; it
   does not generate large unsolicited chunks or replace the author's voice.
   A project may opt in to AI scene drafts (off by default, a quiet advanced
   setting): drafts are requested, previewed, and inserted only by the
   author, and every AI insert into the manuscript is marked as AI text.
   Copy around drafting is neutral, never warning-laden or judgmental.
5. **Systems support narrative.** Rules, stats, compendium state, and
   progression enrich narrative continuity; they never dominate the primary
   interface.

## Product Layers

1. **Writing Workspace** — manuscript editor, scene navigation, import/export,
   selection tools, lightweight inline feedback. Absorbs most interaction time.
2. **Context and Canon** — World Bible, aliases, memories, lore inspection,
   parent/child canon inheritance. Supports recall and continuity.
3. **Assistance** — AI tools, prompt management, contextual retrieval,
   consistency review, and author-triggered writing coaching grounded in a
   curated craft reference plus cited manuscript evidence.
4. **Advanced Systems** — rulesets, stats, resources, compendium mechanics,
   settlement progression, LitRPG runtime logic. Valuable and differentiating,
   but optional and discoverable rather than foregrounded.

## Navigation and Information Architecture

Decided hierarchy (settled 2026-07-26; do not open parallel navigation
roadmaps — refine through this document):

- `Projects`
- `Workspace` — write
- `World Bible` — structured canon (the single canonical record system)
- `Lore Documents` — longform source material and deep notes, not a second
  canon database
- `More` — grouped secondary destinations: Planning (Canon Review, Corkboard,
  World Canvas), optional Systems (Rules, Sheets, Mechanics), utilities (Ask
  your project, Character packages), and settings

Corkboard and World Canvas are sibling brainstorming surfaces under Planning.
Corkboard develops story progression—what happens and in what order. World
Canvas develops the world behind those events through a Core Idea and directed
lenses. Canvas is useful both before drafting and after prose exposes gaps; it
does not claim to analyze chapters. Its content stays exploratory until the
author deliberately keeps it as a Source Note or proposes a record through the
normal World Bible flow.

Each lens is an evergreen prompt, not a field to complete. An autosaved working
composer produces stable, repeatable sketches; after the author routes a sketch
to an Open Thread, Source Note, or suitable World Bible anchor, they explicitly
start another and can reopen any earlier sketch with its destinations intact.
Open Threads accept questions, tensions, possibilities, contradictions, and
undecided statements; Settled and Set aside entries remain as compact history.
Core Idea can be kept as a provenance-marked Source Note snapshot or proposed
as a normal World Bible record. These actions never write accepted facts.

The post-WC-6 product checkpoint found the normal author-selected World Bible
concept/setting anchor sufficient for an overarching canon reference. Do not
add a second project-level "World Foundation" canon owner before observed use
shows a distinct need; revisit this decision before expanding the Reference
Palette beyond its planned author-controlled references.

The Reference Palette is a separate return-to-project aid, not part of a lens
composer. Pinned references are only the Source Notes and World Bible records
the author deliberately links or pins; suggestions remain visibly separate,
state the deterministic category, note-kind, or record-link rule that produced
them, and never pin or repair themselves. Unclassified custom material remains
browsable without being forced into a lens. World Bible references are labeled
accepted canon and Source Notes as source material. Missing targets stay visible
until the author unpins them. Palette text is not additional model context.

Craft-guided Canvas coaching is optional and author-triggered on Core Idea or
an opened lens. It may teach an applicable vetted craft pattern and propose a
tighter focus, deeper question, central tension, or clearer wording, but it
must not judge unseen manuscript prose or establish project truth. The request
contains only the focused Canvas text plus references selected for that request:
World Bible names and aliases or Source Note titles, never Source Note bodies.
Craft citations and selected project references are shown as separate sources.
Suggested replacement wording or Open Threads use the shared read-only proposal
preview and require explicit confirmation; the existing Canvas text stays
unchanged until then, and a stale proposal fails closed.

The writing coach is not a separate destination. It is available when the
author explicitly asks for craft feedback anywhere an existing AI interaction
lives, scoped to the current selection or scene. A manuscript-level coach
section lives in the derived Corkboard dashboard. These scopes remain visibly
different so a local question does not silently become an expensive,
whole-manuscript review.

The derived dashboard is read-only. Authored Chapter Cards and Plot Points must
never look like computed observations, and computed observations are never
editable. Deterministic panels describe only explicit manuscript, planning,
ruleset, and accepted-state inputs; semantic interpretation is labeled as
author-triggered coaching and cites the scenes it considered.

Canonical ownership rules:

- Characters, locations, items, factions, creatures, concepts, and custom
  categories live inside World Bible. There is no separate character
  destination: dialogue-style assignment and single-character transfer live
  in World Bible detail; sheets/state remain an optional system surface; batch
  character-package transfer is a utility, never a canon owner.
- If a surface is about identity, aliases, canon role, or descriptive editing,
  it belongs to World Bible. If it is about sheets, tracked state, resources,
  or progression, it is a secondary tool attached to a World Bible record.
- New canon anchors default to World Bible; freeform background writing
  defaults to Lore Documents; review completion and alias cleanup stay
  centered in World Bible.
- Canon that changes during the story remains one readable history. Canon
  Decisions labels the action **Supersede**, requires an explicit "as of this
  scene" selection, and explains that the earlier fact applies before the
  selected scene while the new fact applies from it onward. Scene order is
  resolved live from stable links, so rearranging chapters does not silently
  rewrite the boundary.
- Items, creatures, and locations gain mechanics only through an explicit
  author action; accepting a detected entity never auto-creates a Compendium
  record.
- Character possession and equipment are not fields on the canonical item;
  they belong to character state and manuscript-time mutation events.
- Prose that introduces, acquires, equips, uses, or consumes an item may
  prepare an in-workspace proposal beside the relevant text. The proposal may
  coordinate an inventory event, an optional reusable World Bible item, and
  optional mechanics, but those remain distinct records and nothing is
  created or applied before author confirmation.
- A named inventory item does not require a World Bible record. Generic or
  one-off objects default to state-only tracking so the app does not turn
  every rope, cup, or ordinary weapon into canon. Creating or linking a
  reusable canonical item is an explicit choice in the proposal.
- Optional-system routes stay grouped behind `More` with actionable-state
  badges; general-fiction projects are never framed as incomplete without
  mechanics.

Optional-system disclosure rules:

- A first mechanics visit starts with one plain-language basic journey, not
  the complete rules/runtime model. The basic journey is: define one useful
  stat or resource, attach a sheet from a World Bible character, and record
  one scene-scoped change.
- Formula, effect, runtime, progression, recipe, milestone, zone, and
  settlement controls remain available, but appear only when their
  prerequisite exists or the author explicitly opens an advanced section.
- Empty states explain what a capability changes in the manuscript workflow,
  the minimum prerequisite, and the next action. They must not read like a
  configuration error or unfinished-project warning.
- First-run guidance teaches writing and canon before optional systems.
  Mechanics guidance is contextual, dismissible, resumable, and entered only
  after an explicit author choice.
- Once mechanics are enabled, the shortest state-change path stays in the
  writing workspace. Selecting or acting on prose such as `Bill drank a
  health potion` opens a compact, keyboard-accessible proposal with actor,
  item, attribute, `Change by` / `Set to`, inventory effect, and before/after
  preview prefilled where deterministic evidence allows. New or ambiguous
  item definitions are resolved in that proposal without forcing navigation
  to World Bible, Sheets, or Compendium.
- Exact author-approved item mechanics may be reused automatically to prepare
  later proposals. Detection and prefill may be automatic; accepting canon,
  defining mechanics, and changing manuscript-time state never are.

The automagic principle: the author should never have to reason about internal
data ownership. Detect or create a character once, store it in one obvious
canon home, and expose deeper options (sheets, linked lore documents) from that
record when they become relevant. Likewise, let prose initiate an item or
state workflow while deterministic application code keeps reusable canon,
mechanics definitions, and scene-scoped state changes correctly separated.

### Character stat peek (settled 2026-09-26, Slices 4.46–4.48)

A LitRPG author can read any character's stat block without leaving the
current surface. Every peek surface is read-only and appears only when game
systems are enabled; state changes stay on the proposal path.

- One shared card (`CharacterStatCard`) built from one snapshot service
  (`buildCharacterSnapshot`) serves the scene roster, the editor peek, the
  palette, and the pinned panel. Cards follow the project's stat-block style
  and stat/resource scope, so they match the book's status windows.
- **Workspace:** Cmd/Ctrl+Alt+S or right-click **Show stats** on a character's
  name or alias (exact matching; a shared name asks) opens the card at the
  cursor. Hovering a highlighted name shows the same card.
- **Command palette, every route:** **Show stats for…** picks a character.
  Workspace shows it at the cursor; elsewhere it shows the latest state.
- **Pinned stats:** up to three characters pinned from the peek, palette,
  roster, or World Bible appear in a collapsible app-shell panel on
  Workspace, World Canvas, Corkboard, and World Bible (above the Scratchpad).
  The panel follows the cursor in Workspace. Elsewhere it shows the latest
  state or the end of a chosen scene. Each card offers **Changes since
  previous chapter**, with the chapter found through Corkboard scene links (or
  the previous scene when none links it), and **Open sheet**. Pins are a
  per-project UI preference, not project data, and are never in backups. On
  narrow screens the panel is a bottom sheet.

### Character lab (settled 2026-09-27, Slices 4.42–4.45)

Authors can talk to a character, test a reaction, draft a short scene, or
start a character from a rough description. Everything the lab produces is
draft material; it never changes canon, facts, state, or manuscript without
an explicit author action.

- **World Bible character page:** **Talk to <name>** opens Talk and Reaction
  test, grounded at the latest point by default. The Characters page offers
  **Start from a description** beside Create Manually and Import.
- **Workspace context drawer, Characters tab:** **Open character lab**
  (grounded at the cursor in the current scene) and **Write a character
  scene** for two or three characters, Directed or Surprise me.
- Every run shows what it is grounded in, the story point (with a stat card
  when game systems are on), a hosted/local data disclosure, the
  consultation cost, and Stop. Story state is labelled as what is true at
  that point, not what the character knows.
- Output leaves the lab only by **Save to Scratchpad**, **Insert at cursor**
  (an ordinary undoable edit), or, for a description, a draft character
  marked Needs completion with a linked Source Note and proposed facts in
  the normal review.

## Fiction-First Product Boundary

Fiction is the shipping product. Nonfiction remains a parked, separate future
product:

- Shared infrastructure is allowed; domain workflows, copy, and packaging stay
  product-specific. No mode-specific business rules in shared services.
- Nonfiction work stays on isolated spike branches until an explicit go
  decision backed by market validation; it must never create fiction release
  timeline risk.
- Treat Fiction and Nonfiction as separate SKUs with separate messaging,
  onboarding, and pricing hypotheses.

## UI Language and Accessibility Guardrails

Apply these when touching any surface; do not run them as a big-bang rewrite.

Language:

- Use author-facing language; never expose storage terms (`entity`, `schema`,
  `field key`, `upsert`, `record`) in primary workflows.
- Prefer direct verbs: `Create character`, `Import profile`, `Save changes`.
- Keep AI language author-controlled: draft, suggest, expand, review. Never
  imply autonomous writing or background mutation. AI-text provenance copy is
  platform-neutral and factual: it reports what the app inserted and leaves
  disclosure judgments to the author.
- Copy must not imply rulesets/sheets/stats are part of the default fiction
  workflow.
- When touching high-churn system copy, extract it into the typed app-copy
  module rather than leaving new hardcoded strings; defer a full i18n
  framework until multi-locale is a real requirement.

Accessibility baseline:

- Every modal, drawer, and overlay traps focus and restores it on close;
  Escape closes.
- Every form control has a programmatic label; validation errors render
  inline, never via native `alert()`/`confirm()`.
- Keyboard-only navigation must work for primary nav, command palette, World
  Bible review queue, workspace drawers, and import dialogs.
- Verify visible focus states and contrast in both themes; respect
  reduced-motion preferences; use `aria-live`/`role="status"` for
  post-action feedback.
- The product remains operable at the mobile breakpoint.

## Design System (Style Bible)

Consult this before creating or altering UI, CSS, layout, or component
styling. Use existing CSS variables from `apps/web/src/styles/theme.css`; do
not hardcode colors or invent one-off component variables. If a token is
missing, use the closest existing token or add shared theme tokens
deliberately.

### Core aesthetic

Warm, tactile, distraction-free — a modern digital writer's desk. Heavy use of
rounded corners (10–16px containers, 12px buttons, 999px pills/badges). Nearly
all surfaces, panels, and inputs use a soft 1px border
(`var(--surface-border-soft)` or `var(--color-border)`) instead of harsh drop
shadows.

### Color tokens

- Backgrounds: `--color-bg-primary` (app), `--color-bg-secondary`
  (sidebar/nav), `--surface-panel` (cards/panels), `--surface-panel-elevated`
  (modals, chat, floating elements).
- Text: `--color-text-primary`, `--color-text-secondary` (muted/helper).
- Accents: `--color-accent` (primary brand blue), `--color-focus` (keyboard
  focus outline).
- Editor canvas: `--editor-surface-bg`, `--editor-text-color`.

### Components

Buttons: 12px radius, 1px solid border matching the variant, slight
`translateY(-1px)` plus background change on hover. Variants: default
(`--button-bg`/`--button-text`/`--button-border`), primary earthy green/sage
(`--button-primary-*`), secondary warm taupe (`--button-secondary-*`), danger
soft red (`--button-danger-*`).

Inputs: 10px radius, `--input-bg` background, `--input-border` border. Focus:
`outline: none`, border switches to `--input-border-focus`, 3px soft focus
ring via `box-shadow` with `color-mix`. Checkboxes are custom-styled, turning
`--color-accent` when checked.

Badges/pills/chips: `border-radius: 999px`, 1px solid border, tight padding
(~`0.2rem 0.5rem`), small font (12px / `--font-size-sm`), weight 600–700.

Chat/AI interface: user messages max-width 80% aligned right, styled like a
primary button; AI messages max-width 80% aligned left, styled like a surface
panel with soft border.

Feedback placement (toast versus inline): transient confirmations ("Scene
saved.", "Source Note created.") post to the single app-shell toast viewport
via the notification store (`RouteFeedback` bridges a route's local feedback
state; `pushToast` for direct use), so every route reports success in one
predictable place: bottom-right, `aria-live="polite"`, auto-dismissed after
four seconds, identical repeats replaced rather than stacked. Errors that
belong to a control stay anchored beside it as an `InlineAlert`; only
Workspace, whose feedback was always a toast, sends errors to the viewport too
(sticky, with a Dismiss control). Routes do not render their own transient
banners. Async work with no visible confirmation of its own (autosave,
consistency review refresh, extraction, project storage migration, AI
streaming) announces through the shell's one shared status live region via
`useStatusAnnouncement` / `announceStatus`; do not add per-component
`aria-live` regions for that. Validated fields carry `aria-invalid` and
`aria-describedby` pointing at their inline error text.

Error text: rendered error strings go through `describeError(error, fallback)`
(`services/errors`), never `error.message` directly. The helper keeps the
app's own plain-language validation messages, maps known failure classes
(network, provider key, provider limit or outage, local storage full, project
saved by a newer version, cancelled request) to fixed author-facing sentences,
and returns the caller's fallback for technical noise. The raw error goes to
the console and to the redacted local diagnostics log shown under Settings →
Diagnostics, which the author may copy by hand; nothing is ever transmitted.

Layers: anything that stacks above the page takes its `z-index` from the
`--layer-*` scale in `theme.css` (overlay, drawer, popover, navigation,
modal, modal-raised, confirm, toast), never a new number. Dialogs sit above
drawers and navigation, confirmations above any dialog, and the toast
viewport above everything so a sticky error can always be dismissed. Use
`calc(var(--layer-…) ± n)` for a small offset inside one layer.

Tooltips: explain a control whose label is not enough with `Tooltip`
(`components/common`), not the native `title`, which never appears on
keyboard focus. Say what the control does and what happens to the author's
text, not its name. Never put needed instructions only in a tooltip.

### Layout and breakpoints

Desktop: fixed 88px left rail; main content uses
`padding-left: calc(88px + 1.75rem)`. Mobile (`max-width: 900px`): rail
disappears, a fixed bottom bar (`min-height: 66px`) takes over navigation,
modals become bottom-anchored slide-ups with `rgba(15, 23, 42, 0.45)` overlay,
and bottom padding accounts for `env(safe-area-inset-bottom)`.

### Typography

UI text uses `system-ui`. Text representing user-generated worldbuilding
content hooks into `--editor-font-family` and `--editor-line-height`. Tiny
subheadings/section labels use `letter-spacing: 0.04em`–`0.06em` with
`text-transform: uppercase`.

## Near-Term Emphasis

Focus: tighten the writing-first workspace UX, reduce default UI complexity,
soften review and entity interactions, keep import/review flows resilient.

Avoid: pushing users into system configuration early, foregrounding rules/stat
complexity on first load, or letting the pitch sound like a mechanics IDE
before it sounds like a writing tool.
