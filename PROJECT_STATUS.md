# SagaSpine Project Status

**Last Updated:** November 8, 2026

## Project Overview

SagaSpine is a desktop writing environment for fiction authors. The current product direction is **writing first**: authors should be able to open the app, start drafting immediately, and let structure, lore tracking, and consistency support appear progressively instead of blocking the writing flow.

### Product Brand

- Public product name: **SagaSpine**.
- Canonical web domain: **sagaspine.com** (secured October 3, 2026).
- Defensive domain: **saga-spine.com**, reserved to redirect to the canonical
  domain when the website is configured.
- Brand promise: build stories that hold together.
- Compatibility identifiers such as the `@worldbuilding-desk` package scope,
  `worldbuilding-desk/portable/*` schema names, persisted storage keys, and the
  desktop app ID remain unchanged during this light rebrand.

### Current Privacy Boundary

- Project data is stored locally. Unprotected working projects are not
  encrypted by SagaSpine. Optional **Protect with Passphrase** on the Projects
  page seals a project's live app-owned records and keeps its retrieval index,
  memories, and browser-storage text in memory only. Packaged-profile
  verification confirms the planted text leaves every live store after
  protection; because Chromium storage is append-only, fragments from earlier
  unprotected writes can remain in reclaimable IndexedDB pages. Protection is
  not secure deletion, does not hide an unlocked project, and does not cover
  deliberately unencrypted exports. Backups can be encrypted (Slice
  5.14): **Export Backup** offers a plain `.zip` or an encrypted
  `.sagabackup` file. The passphrase is never stored and cannot be recovered.
- Local AI stays on the computer only on a verified route: Ollama at a
  loopback address with a model `/api/tags` lists as installed and not cloud,
  or a local OpenAI-compatible server (KoboldCPP, LM Studio, llama.cpp) at a
  loopback address. Ollama cloud models and remote addresses for either are
  blocked, and anything unverified is disclosed and budgeted as remote.
- There is no diagnostic telemetry or automatic crash-report upload.
- The search (embedding) model, `Xenova/all-MiniLM-L6-v2` (Apache-2.0) at a
  pinned revision, and its ONNX Runtime Web WebAssembly files (MIT) ship in
  the app under `renderer/models/` with their licenses and a notice. The
  web build fetches them by checksum (`apps/web/scripts/prepare-embedding-model.mjs`,
  manifest in `apps/web/embedding-model/`); at run time transformers.js may
  load only those files, and the renderer CSP allows no download host. Earlier
  builds downloaded the model from Hugging Face on first use (found in 5.8).
  Project retrieval and the writing coach's query embeddings both use it in
  packaged builds; dev and Cypress keep the lexical/fallback paths. The
  installer is about 45 MB larger.
- The desktop app keeps its data (projects, settings, saved keys) in a
  `SagaSpine` folder: `~/Library/Application Support/SagaSpine`,
  `%APPDATA%\SagaSpine`, or `~/.config/SagaSpine` (Slice 5.2). Earlier builds
  used a folder named `desktop`; the first launch moves it in one rename, and
  sets aside (never deletes) any unrelated folder already named `SagaSpine`.
  If the move fails, the app keeps using `desktop` and tries again next launch.
- Update checks (Slice 5.1) are the desktop app's only network contact
  outside author-invoked AI requests. The installed app asks once whether to
  check GitHub Releases automatically at startup and never checks before that
  answer; Settings → Updates changes it or checks by hand. A check sends no
  project data, and downloads and installs wait for the author. Windows and
  Linux AppImage install in place; macOS opens the release page until signed
  builds (5.2). Releases upload as drafts and reach authors only when
  published (`docs/release-process.md`).

Under the hood, the app still includes rich systems for world data, rules, character state, AI assistance, and consistency review. The difference in the current direction is presentation: those systems are support infrastructure, not the primary surface.

---

## Current Product Direction

### UX North Star
- Open directly into writing.
- Hide advanced systems by default.
- Keep feedback soft and ignorable.
- Make lore and structure auto-assisted where possible.
- Treat AI as a collaborator, not an authoring replacement.

### Product Positioning
- Primary value: maintain creative flow while keeping story context coherent.
- Secondary value: provide optional structured systems for authors who want deeper world/rules support.
- Differentiator: passive context awareness and narrative consistency support, without forcing up-front setup.

---

## Current Features

### Writing Workspace
- TipTap editor with scenes, autosave, Find, and Markdown/DOCX/EPUB export;
  EPUB and DOCX export (scenes and draft milestones) take a **Paragraphs**
  choice (slice 4.98): Indented (default; first-line indent, no gap, none on
  a scene's first paragraph or after a scene break) or Spaced, remembered per
  project on this device (`utils/exportParagraphStyle.ts`). DOCX carries a
  styles part (Normal, First Paragraph, Scene Break, Title, Heading 1) so the
  layout comes from Word styles; the editor's scene break exports as a
  centered `* * *`. Markdown export is unchanged.
- Scene export to DOCX has a **Manuscript format** option (slice 4.101) for
  agents and publishers: 12pt Times New Roman or Courier New, double spaced,
  1" margins, every paragraph indented half an inch, `#` between scenes,
  each chapter on a new page under its chapter card's title (chapters come
  only from chapter cards' linked scenes), a `Surname / SHORT TITLE / page`
  header from page 2, and a title page with the author's name, contact
  block, title, byline, and word count rounded to the nearest 100 (under
  10,000) or 1,000. Scene titles are left out; the text is unchanged. All
  layout is in named Word styles. Name, contact, short title, and font are
  remembered per project on this computer (`utils/manuscriptFormat.ts`) and
  go only into the file. Draft milestone export keeps the ordinary DOCX.
  scene import with deferred consistency review; inline review and lore
  highlights; the Review drawer; and editable item/state proposals in
  mechanics-enabled projects.
- Scene snapshots (slice 4.95): take, compare, restore, and copy saved copies
  of a scene; automatic ones before AI revisions, before restores, and on the
  first edit each day. A new `scene_snapshots` store (IndexedDB version 33),
  carried by backups (snapshot schema 15; older apps refuse it), project
  deletion, and vault protection. Never canon, never sent to AI or read by
  review or retrieval.
- Draft milestones (slice 4.96): **Save draft milestone** (Workspace Drafts,
  command palette, or a project card) snapshots every scene at once; **Drafts**
  opens a milestone read-only with per-scene compare and exports its text.
  Deleted scenes with snapshots are listed there and can be restored. No
  schema change: a milestone is a set of `milestone` snapshots.
- Rewrite beside the original (slice 4.97): **Rewrite beside original**
  (selection menu or command palette) opens an editable copy of a passage
  beside it. **Use rewrite** replaces it as one undoable change after an
  automatic snapshot, and refuses if the passage itself changed meanwhile;
  **Save as alternative** saves the rewrite as a passage alternative in
  Snapshots, leaving the scene unchanged; there **Use this version** puts it
  in place in one step (4.105), or it can be reopened beside the original.
  No AI and no schema change.
- Spell check (slice 4.104, desktop): the app's own checker and bundled
  English dictionary; World Bible names are never underlined; suggestions and
  **Add to dictionary** on right-click in the manuscript and in other fields;
  added words kept for all projects in the data folder and listed in
  **Settings → Reading & Editor**, where **Check spelling** turns it off. No
  system dictionary and no download.
- Full current behavior:
  [`docs/status-writing-workspace.md`](docs/status-writing-workspace.md).
  Update it, not this file, when Workspace behavior changes.

### Help
- **Help** (More → App, `/help`, command palette **Go to Help**; Slice 5.8)
  is an offline, in-app page of eight short topics: getting started; World
  Bible, Source Notes, and canon; reviewing suggestions; importing; backups
  and exports; setting up AI; where your data goes; and the portable export
  format (built from the same README constant the export writes). Topics are
  collapsible and start collapsed; choosing one from the list, a search
  match, or a `/help?topic=<id>` deep link opens it, and **Expand all** /
  **Collapse all** toggles every topic. It also has **Open …** links to each
  topic's screens. Content lives in `apps/web/src/help/helpTopics.ts`; update
  a topic in the same change as the workflow it describes.

### Settings and Reading
- Every Settings section starts collapsed and opens on click.
- **Interface size** (slice 4.115, desktop only), in Settings → Reading &
  Editor: 80%, 90%, 100%, 110%, or 125%. It sets the window's zoom, so text,
  spacing, and controls scale together. The View menu's Zoom In, Zoom Out, and
  Actual Size use the same steps. Saved per device in `interface-size.json` in
  the data folder and applied as the window opens
  (`apps/desktop/src/main/interfaceSize.ts`). **Font Size** still changes only
  the manuscript and the shared text sizes, and now says so.
- The **Dyslexic** text style uses OpenDyslexic, bundled with the app
  (`@fontsource/opendyslexic`, SIL Open Font License; license shipped as
  `fonts/OpenDyslexic-LICENSE.txt`), so it no longer depends on an
  installed font. Serif, Book, Sans, and Mono use fonts already on the
  computer.
- Editor text options (slice 4.90), in Settings → Reading & Editor → Editor
  Appearance, saved per device like the other appearance settings
  (`services/editor/editorAppearance.ts`):
  - **Paragraphs**: Spaced (a gap between paragraphs) or Indented (a
    first-line indent and no gap; no indent after a heading, scene break, or
    list). Manuscript and Source Notes visual editors only; exports have
    their own Paragraphs choice (below).
  - **Reading width**: Narrow (640px), Focused (760px), Wide (980px).
  - **Text style**: Book (a second serif) and Mono join Serif, Sans, and
    Dyslexic. **Custom** takes a typed name of an installed font, shows a
    preview line, says when the font was not found, and falls back to the
    Serif stack. There is no system font picker: one would need the browser's
    local-fonts permission, which was not tried in the desktop app.
- Focus mode (slice 4.91) hides everything in Workspace but the scene and a
  word count with **Leave focus mode**: the navigation rail and mobile bar,
  pinned stats, header and banners, scene title, both drawers, the editor
  toolbar, and the footer. Turn it on with the footer's **Focus mode** button
  (`aria-pressed`), the command palette, or Cmd/Ctrl+Shift+F (Find's Cmd/Ctrl+F
  now ignores Shift); Escape or the button leaves, and the change is announced.
  Panels are hidden by CSS (`data-focus-mode` on the root, `[data-focus-hide]`),
  never unmounted, so autosave, review, highlights, and the drawers' open state
  carry on; on a narrow screen, entering closes the drawer overlays. Escape is
  left to any open dialog, menu, popover, or selection menu first. Whether
  Workspace opens in focus mode is a per-device setting in Editor Appearance
  (off by default); leaving Workspace always turns it off
  (`hooks/useWorkspaceFocusMode.ts`, `store/focusModeStore.ts`).
- Typewriter scrolling (slice 4.92), an Editor Appearance option (per device,
  off by default): in the manuscript editor, after a key press changes the
  text or moves the caret, the editor scrolls so the caret line sits a third
  of the way down (`services/editor/typewriterScroll.ts`,
  `hooks/useTypewriterScrolling.ts`). Clicks, drags, and the author's own
  scrolling never trigger it; the next key press does. It jumps instead of
  animating under `prefers-reduced-motion`. Bottom padding (66vh) lets the
  last line reach that height. Works in focus mode.

### Story Context Systems
- World Bible with dynamic categories and custom field schemas.
- Places: containment and connections (slice 4.76). A location record's
  **Place** section names one parent place (**Inside**), nested to any depth;
  only parents that cannot make a cycle are offered, and saving refuses one.
  It lists the places inside it and its connections: a kind (road, river,
  portal, stairway, or the author's word), two-way unless marked one-way, an
  optional distance in the author's words plus a number and unit, and
  optional travel times by mode. A connection is stored on the record where it
  was added and shown on both ends, with **Edit on** the other record.
  Backups carry it (ids remap on import as copy), and portable export writes a
  `place` frontmatter map, **Inside** and **Connections** sections, and
  `inside` / `connections` CSV columns for location categories. Project
  storage schema 10 and backup snapshot schema 12 (both additive). References
  to deleted places are ignored when read, as record links are. Merging one
  place into another (or converting it into an alias) moves every reference
  to the kept place (3.45): places inside it, connections to it, and linked
  positions. The kept place also gains the merged place's connections, its
  map points on maps it was not on, and its parent if it had none. A merge
  that would make a cycle is refused before anything is written.
- Every World Bible record save goes through one service
  (`services/worldBible/worldBibleRecordSave.ts`, 3.45): place rules, the
  save, aliases, and search and memory indexing. So a record created from an
  unknown name in the Workspace, from **Create place**, from an accepted
  entity proposal, or by any import is searchable at once. Before 3.45 those
  first three waited for an index rebuild. Indexing failures no longer fail
  the save; search catches up on its next rebuild. Accepting a proposal from
  Canon Decisions indexes for search only (that route has no memory
  service). Portable Markdown import now stores a file's aliases in the alias
  store too, except aliases another record already answers to.
- Positions refer to place records (slice 4.77). A move (`location_set`)
  keeps its written name and links to a place record when the name or an
  alias matches exactly one place; otherwise it stays text. Location fields
  in scene changes suggest place names. The World Bible **Review** view lists
  **Positions not linked to a place**, grouped by name, with **Link to
  place**, **Create place** (for names matching no record), and **Keep as
  text**; a single match is preselected but never linked without the author.
  Linked positions show the place's current name, and the location continuity
  check treats a tavern inside a city as agreeing with the city. Project
  storage schema 11 and backup snapshot schema 13 link existing positions
  once, unambiguous names only.
- Maps and distance (slice 4.79). **Maps and distances** on the Locations
  page creates maps with a distance unit, a scale, and an optional point on a
  larger map (nesting checked for cycles), plus project unit conversions
  ("1 league = 3 miles"). Location records put the place on maps by number
  (**On maps**) and show **Distance to** another
  place with its source: authored on a connection, a route over connections,
  or a straight line on the most detailed shared map; a place with no map
  point uses the point of the nearest place it is inside, and says so. Figures in unlinked
  units are shown side by side. Maps travel in backups (copy remaps their
  ids) and portable export (`maps/maps.csv`, `maps/unit-conversions.csv`,
  `placements` in place frontmatter and CSV). Project storage schema 12,
  backup snapshot schema 14, IndexedDB version 31 (32 since slice 3.63,
  which deleted the write-only `consistency_proposals` and
  `consistency_events` stores; scene review no longer writes a log).
- Map surface (slice 4.80). **Open** on a map in **Maps and distances**
  imports a background image (PNG, JPEG, WebP, or GIF; up to 10 MB and 16384
  pixels a side, refused with a message naming the limit) and shows it with
  place records pinned on it; one map unit is one image pixel. The author
  pins a place by choosing it and clicking the map, or with **Pin at centre**
  and the arrow keys on the focused pin (Shift moves further, Enter saves,
  Escape puts it back); a pin is a placement, so **On maps** and **Distance
  to** read the same point. **Who is where at the end of** a chosen scene
  shows each character at their place's pin, or at the pin of a place it is
  inside, and lists characters the map does not show; **Show the path of**
  draws one character's moves between pinned places up to that scene. Points
  entered by number outside the image are listed with **Move onto the map**.
  **Export image** saves the pinned map, with who is where and any path, as a
  PNG. The image is stored on the map record, so backups, vaults, project
  copies, and project delete carry it with no schema change; portable export
  adds the image file under `maps/` and an `image` column in `maps/maps.csv`.
  No drawing tools.
- Grid and hex maps (slice 4.81). A map can have a **Grid** of squares or
  hexes (pointed or flat top), with the map units between neighbouring cell
  centres and where the grid starts, so it can line up with a grid drawn on
  the image. Distance on that map is counted in cells: **Distance to** reads
  "6 hexes — counted on the Marches grid", and a diagonal step counts as one
  square. A grid map's unit is squares or hexes; add a unit conversion
  ("1 square = 5 feet") to add its routes to other units. The map surface
  and the exported image draw the grid. Portable export adds `grid`,
  `cell_size`, `hex_top`, `grid_x`, `grid_y` to `maps/maps.csv`. Stored on
  the map record; no schema change.
- Names are compared by one module, `services/names/nameMatching.ts`
  (slice 3.46): an exact form (case and spacing) for records, aliases, and
  duplicate checks, and a loose form (letters and digits only) for names
  pulled from prose and scene changes. Both keep letters from every script, so
  place, item, and holder names in Cyrillic, Greek, CJK, or with accents now
  match and are offered for linking instead of being dropped.
- Where is everyone (slice 4.78). The World Bible Locations category shows
  **Where is everyone**: each character's position at the end of a chosen
  scene (or the latest), grouped by place with the places around it, and a
  character's **Path** over a range of scenes with links to each scene. Both
  are replayed from accepted scene changes. Project review adds two warnings:
  **Move with no route** (a move between two place records that no
  connection or route links, with no travel words such as "rode" or "days
  later" naming the character in the prose between the two positions) and
  **Unknown place** (a recorded position whose name matches no place record,
  or several; **Link or create place** opens the World Bible review queue).
  Moves inside a place, and places with no connections anywhere around them,
  are not checked. No story time, so travel speed is not checked.
- State changes follow the scene list (slice 3.38). Replay orders state
  changes by their scene's current place in the manuscript. Moving a scene
  renumbers its changes. Deleting a scene invalidates its changes (they stay
  in the ledger for audit); the delete confirm says how many accepted
  changes the scene holds. Every surface that reads state changes (Workspace,
  World Bible, Character Sheets, Character Lab, stat peek, dashboard) loads
  them through one service that repairs stale scene numbers, and invalidates
  changes left behind by scenes deleted before this fix, the first time the
  project is opened.
- One checked path for saving a state change (slice 3.40). Accepting a
  suggested state change, alone or with **Accept all** for a scene, loads the
  suggestion and the ledger again and checks its shape, its ruleset ids and
  values, and every command against the character's replayed state before
  saving. A suggestion that fails stays **Blocked** with the reason; one whose
  character was deleted can only be rejected. The Workspace change composer
  and the Character Sheets form save through the same service
  (`services/state/stateChangeSave.ts`). The ledger repository stores events
  as given; reconciling a re-reviewed scene and linking positions to places
  live in `services/state/`.
- World Bible document import detects Markdown `#` headings and DOCX heading
  paragraphs (Word style ids, Pages-style named styles with outline levels,
  `basedOn` chains, paragraph outline levels), treats a leading title heading
  with no content of its own as the document title, reads list and bold
  `**Label:** value` rows anywhere in the document (Occupation/Profession fill
  an empty Role), keeps Markdown structure in rich-text fields with
  record-section titles as headings, appends same-named sections that land
  in one field, drops HTML comments from Markdown and deleted tracked-change
  text from DOCX, and lists every detected heading. Parsing lives in
  `services/worldBible/worldBibleImportParsing.ts` and `docxImport.ts`.
  HTML imports still flatten headings to text.
- Each detected import heading has a destination picker: **Keep in
  Description**, any text or rich-text field of the target category by name,
  **New field: <label>** (its own title or a new field planned by another
  heading or open draft in the same category), or **Skip**. A heading whose
  chosen field no longer exists shows as Keep in Description. Open drafts
  reconcile with the category whenever its fields change, so a field
  created by one import in a batch becomes a normal field choice for the
  rest; renaming an entry keeps chosen destinations. Characters show the
  category's custom fields on Canon, saved or not. Since slice 3.65 a new
  field's key keeps letters and digits from any script, so a heading such as
  "背景" matches its own field on re-import instead of adding another
  (non-Latin headings used to get a random key each time).
  Every way of making a World Bible type also gives it a key by one rule
  (letters and digits from any script); a type named only in non-Latin
  letters used to be refused when made from a review suggestion, and an
  edited type keeps its stored key while its name is unchanged.
- Character import suggestions deterministically strip the exact record name
  (including possessive and separator variants) from a heading when a useful
  label remains. A **New field** destination exposes an editable, validated
  field name before import; blank, control-character, and overlong labels are
  refused, while duplicate choices stay in the normal reconciliation flow.
- The World Bible import preview states that nothing is saved until a draft
  is imported and shows a waiting / imported / failed count. Imported drafts
  stay listed as **Imported** with an **Open** action; failed drafts show the
  reason and stay importable; drafts are never imported twice. **Import
  and open** scrolls the opened record into view. Since slice 4.99 each
  card also has **Import** (saves without opening the record); after
  **Import**, or once the record opened by **Import and open** closes, focus
  moves to the next draft still to import. A heading destination set by hand
  offers **Apply to N other drafts with this heading** (same heading text,
  same category, structured headings on, not imported, not set by hand on
  that draft); it copies the choice and saves nothing
  (`services/worldBible/importHeadingMatching.ts`,
  `hooks/useImportDraftFocus.ts`). **Import selected (N)**
  replaces Apply Imports, and closing with unsaved drafts asks before
  discarding them. **Manage Categories** is a modal dialog (focus trap,
  Escape backs out of field editing then closes, closes on navigation,
  bottom sheet on mobile).
- World Bible now follows shared page chrome, uses a compact utility rail for import/help tools, opens category tabs in browse/list mode by default, and reveals manual entry forms only after explicit create/edit selection.
- World Bible category task cards reserve stable description height so switching between Characters, Locations, and Items does not shift the list below.
- World Bible AI assistance is being reshaped away from top-level AI draft cards and toward an explicit helper model. The current helper is an interim floating chat with selected-text apply to editable fields; the target model is open brainstorming plus confirmable model-proposed actions for names, aliases, fields, and new sections.
- Character records and character sheets.
- World Bible records hold images (slice 4.100a): **Images** on an open
  record adds one or more (PNG, JPEG, WebP, GIF; no size limit), shows each
  size and the total, views one full size, removes one, and chooses the
  **Portrait**. The first image added becomes the portrait. The portrait's
  thumbnail shows at the top of the record and on its card in the list.
  Images live in the `entity_images` store (DB_VERSION 34), are carried by
  backups (snapshot schema 16) and vaults, follow a merge, and are deleted
  with their record. AI features never see them. A PNG character card's
  picture is kept on import (without the card inside it) as the portrait, or
  added to an existing character's images (4.100b); a character with a
  portrait exports a PNG card of it, and JSON is still offered. Character
  packages carry their characters' images and portraits under new ids.
- The World Bible AI helper now uses a shared read-only proposal preview and
  confirmation hook. Confirmation disables repeat clicks while the app-owned
  action is pending; failed actions retain the preview with inline feedback.
  Workspace assistant output now opens a reviewed scene revision with current
  and proposed text for replacements, or an explicit append-to-scene action.
  Confirmation validates project/scene identity, the original scene snapshot,
  and the selected range against the live editor before one undoable plain-text
  insertion. Stale revisions stay unapplied with recovery guidance. The
  assistant can also capture its own output as a draft Source Note (never
  canon; enters the normal extraction/review pipeline). Notes saved from an
  AI session (an assistant or coach reply, a kept World Canvas brainstorm
  item, a character created from a description) show "From an AI session" in
  the Source Notes list, editor, and extraction review, and carry "saved from
  an AI session, may be model-written" wherever a prompt names or quotes them
  (retrieved context and its `Sources used` list, pending-proposal context,
  the Canon Decisions consultation, which now uses the same trust-tier labels
  as the assistant). Extraction proposes nothing from the "Suggested details
  from the character lab (not canon)" block: everything from that heading to
  the end of the note is skipped, and the review says so. Brainstorm items
  kept before this change were saved as author-typed notes and stay
  unlabelled. The canon
  rubber-duck can prefill its alias/accept/reject choice from a deterministic,
  position-anchored `Suggested Action:` tag in its response — never free-prose
  matching — with the rationale visible and the author's click still required.
  Slice 1.5 is complete.
- World Bible categories now carry an explicit `character` / `general` kind,
  including an author-editable category-kind control; active character-aware
  surfaces no longer infer category identity from names or slugs.
- Character extensions and sheets now support canonical World Bible entity
  links. Project storage schema 2 deterministically classifies legacy World
  Bible characters, Character Tools records, and sheets; it auto-links only
  exact normalized names that are unique on both sides, persists legacy
  character/sheet actor-ID mappings, and retains a conserving migration report
  for unresolved tools-only, sheet-only, and ambiguous records.
- A shared character link resolver now owns explicit entity ↔ extension ↔
  sheet resolution plus the exact-unique legacy fallback. Review linking,
  alias migration, workspace capture/roster/lore snippets, and Character Tools
  handoffs use it instead of independent name joins; unlinked tools records do
  not enter character lore snippets.
- New World Bible items now begin with a generous name-and-description draft
  that saves without AI; aliases, rarity, custom sections, and the existing
  full editor remain available through explicit progressive disclosure.
- Alias tracking and consistency storage.
- Review linking can now target either World Bible entries or characters.
- World Bible review completion now treats saving or marking reviewed as clearing both record completion and alias follow-up.
- World Bible review actions now support explicit canonical rename, alias conversion, persistent `keep separate` / `ignore this match`, and recommended next-action guidance.
- System history and lore inspection surfaces.
- Shared lore/review text matcher now owns canon normalization, possessives, longer-match priority, and in-progress known-name prefix suppression.
- Workspace editor annotations now use the shared lore/review annotation decision pass, so known canon and unresolved review candidates are arbitrated together before TipTap decorations render.
- Deterministic project review now compares accepted eye-color appearance facts with unambiguous paragraph-local manuscript claims, including dialogue about an addressee, so conflicting categorical values surface as canon conflicts. All canon conflicts use a shared evidence contract: they focus and distinctly highlight the conflicting prose, render as high-attention review cards, present known records as related context, omit unknown-name capture actions, and can be dismissed until the next project review. Unknown-name review also distinguishes closing dialogue punctuation from direct address and no longer promotes common single-word nouns solely because an article precedes them.
- Full-name, hyphenated-name, and alias smoke coverage now exists for cases such as `Mira Voss`, `Lantern-Mira`, `Iron Warrens`, and `Warrens`.
- Imported-scene review now keeps strong typed multiword names such as named doors, factions, locations, and items while suppressing bare generic fragments and verb-complement phrases; the trust-dogfood chapters cover the planted hazards and unknowns directly.
- Lore extraction now proposes evidence-backed facts and typed entities from both structured labels and common natural-prose dossier/faction/place patterns, including the trust-dogfood occupation, aliases, relationships, appearance, service conflict, historical faction name, and explicitly speculative claims. All results remain review-only until author acceptance.
- Lore fact review now exposes an editable World Bible target on every fact
  proposal and writes new accepted facts only against stable World Bible entity
  IDs. Explicit but unresolved subjects fail closed instead of inheriting an
  unrelated linked record; accepting a sibling entity refreshes its fact
  candidates against authoritative records. Removing or superseding an
  accepted fact conservatively reverses fact-owned aliases and legacy
  materialized fields, while new background/appearance/trait/ability facts no
  longer copy untracked text into World Bible Notes.
- Parent/child canon inheritance with promotion and sync flows.
- Project backup export/import with validation and conflict review.
- Optional encrypted backups (slice 5.14). Export asks for a plain backup
  (default) or an encrypted `.sagabackup`: a versioned JSON envelope around
  the same backup zip, using PBKDF2-SHA256 (600,000 iterations) and
  AES-256-GCM, with the header authenticated. Import and Validate recognize
  the envelope by content, ask for the passphrase, and read nothing until it
  opens; a wrong passphrase keeps the dialog open with a plain error, a newer
  envelope asks for an app update, and plain backups work as before.
- Backup reminder (slice 4.93). Each project records when its last backup
  was exported (`lastBackupAt` on the project record, never bumping
  `updatedAt`; a save of an older copy keeps the later time) and the backup
  file carries that time, so a restored project shows when its backup was
  made. Project cards show **Last backup: N days ago** or **Never backed
  up**. Once a project has a world record or a scene with words in it and its
  last backup (or creation) is older than the threshold, a quiet reminder on
  Projects and under the Workspace header offers **Back up now** (the export
  dialog) and **Remind me later** (one day). Settings → Backups sets 3, 7
  (default), 14, or 30 days, or turns reminders off; the choice and snoozes
  are kept on this computer. A locked project's record is
  sealed, so its card shows no backup time. "Exported" means the download
  was handed to the browser or the desktop save; a cancelled save dialog is
  not detected.
- Scheduled automatic backups, desktop only (slice 4.94). Settings → Backups
  → Automatic backups picks a folder through the native dialog (refused if it
  is inside SagaSpine's data folder or holds it), a schedule (off, once a
  day, or when SagaSpine closes), and copies to keep per project (default
  10). Each run builds the same zip as Export Backup for every project whose
  snapshot changed since its last automatic backup to that folder (a SHA-256
  fingerprint of the snapshot without its timestamps, kept on this computer
  per folder), writes `<folder>/<project>/<project>-backup-<date-time>.zip`,
  prunes the oldest files matching that pattern beyond the limit, and
  updates the project's last-backup time. Protected projects are skipped and
  listed as skipped, and keep their 4.93 reminders. Daily runs check 15
  seconds after start, every ten minutes, and when the settings change; on
  close the main process holds the window up to two minutes while the
  renderer runs (skipped when restarting into an update). Settings shows the
  last run (written, unchanged, skipped, failed) and **Back up changed
  projects now**. A missing folder pauses runs without creating it, and
  Settings and the backup reminder say why. The main process writes only
  inside the chosen folder (file name pattern, resolved-path and symlink
  checks, `.partial` then rename).
  The project folder is named from the project's name, so a renamed project
  starts a new folder and its old one is no longer pruned.
- Project deletion commits its manifest, project-owned main-database records,
  and migration backups in one transaction. A failed primary deletion rolls
  back those records and restores the ruleset from its separate database.
  Cached retrieval and memory providers, including inherited views, close
  before their databases are removed; blocked or failed context cleanup keeps
  primary data intact and reports a retry instruction. Populated version-1
  retrieval databases upgrade without recreating the existing chunk store.
- Project backup snapshots now use schema 5 and include consistency aliases,
  canonical character link fields, persisted legacy actor resolutions, and
  character identity migration reports plus stable optional World
  Bible/Compendium references for reusable inventory items plus stable,
  optional Chapter Card-to-scene links, plus typed system-negative-space
  categories and author-maintained record status/scene links. Project storage
  schema 5 registers those additive World Bible fields without inferring
  categories, status, or links during migration. Earlier backups
  upgrade through deterministic migrations, including the
  deterministic character classifier before import, with replay parity
  preserved.
- Mechanics-enabled projects can opt in to a built-in World Bible record type
  for problems power cannot solve: Manage Categories offers **Add Problems
  Power Cannot Solve** with a one-line explanation, and the category can be
  deleted like any other. It is never created automatically; a fixed
  per-project id means it can exist only once. Authors maintain each problem's structured
  status and explicit scene links; the World Bible deterministically summarizes
  counts and cited scenes without making semantic claims about the prose.
  General-fiction projects do not expose the record type.
- Character package export now uses schema 2 and carries the canonical
  character categories/entities, aliases, accepted facts, Character Tools
  extensions, and optional sheets as one identity-linked unit. Schema-1
  character packages remain importable through exact-unique classification;
  unresolved records are conserved in the identity report instead of being
  guessed into canon.
- Modern character intake now converges on World Bible identity: Character
  Tools creation establishes or exact-uniquely links canon before writing its
  extension, review capture writes character-kind entities, lore proposal
  acceptance targets canonical entities, v2 packages reject broken claimed
  identity links, and new sheets require a canonical entity link. Storage
  guards prevent new free-standing Character Tools or sheet records while
  still permitting unresolved legacy records to be updated and classified.
- Character sheets and tracked state now use canonical World Bible entity IDs
  as the actor identity for every new mutation. Replay resolves immutable
  legacy character/sheet actor IDs through the persisted identity map, and
  deterministic state derivation no longer matches actors by display name.
  Linked sheet names derive from canon, duplicate sheets for one character are
  blocked on write, and any conserved legacy collisions surface in World Bible
  review for repair.
- Inventory commands and replayed inventory entries now support optional stable
  World Bible item and Compendium definition IDs while retaining name-only
  quick entries. Project storage schema 3 migrates earlier state without
  guessing links, and linked inventory labels follow canonical item renames.
- The World Bible review surface now includes a distinct `Needs canon link`
  queue for tools-only, sheet-only, and ambiguous legacy character records.
  Authors can link an existing World Bible character, explicitly create a
  review-required canon draft from the legacy record, or keep the record
  separate. Resolutions update extension/sheet links and legacy actor mappings
  together; unresolved legacy capability records and sheets carry visible
  `Not linked to canon` badges and remain excluded from canon presentation.
- World Bible character detail now owns dialogue-style assignment and
  single-character export directly. Sheet creation and character-scoped state
  open in the project-gated `/sheets` optional-system surface with canonical
  context prefilled. Batch import/export lives in the `Character packages`
  utility under `More`; `/characters` is compatibility-only and redirects to
  World Bible. The former Character Tools route and independent roster UI are
  removed while storage adapters, v1 packages, and legacy resolution remain.
- Character packages (4.87) has a picker beside Export all: a searchable
  checklist of World Bible characters (name, aliases, whether a sheet
  exists), Select all / Clear, a selected count, and **Export selected**
  with or without sheets. Records in the World Bible's `Needs canon link`
  queue are listed without a usable checkbox: a selected export carries only
  World Bible characters, while Export all still includes them. The lead
  says packages copy characters into another project and points series
  authors to **Parent project**, which shares canon read-only.
- Settings → Feature Toggles (4.88) explains each of the four toggles in one
  sentence. In General Fiction the section is one line saying mechanics and
  rulesets are off and to switch Project Mode to LitRPG Author; a General
  Fiction project with any toggle already on keeps the toggles so it can turn
  them off. All four toggles stay: Runtime Modifiers and Settlement/Zone
  Systems gate Compendium crafting modifiers and world systems.
- Settings sections (4.89) stack their controls in a flex column with one
  gap, and field labels stack the control under the label
  (`--space-field-label`, shared with Projects, Source Notes, and Character
  packages).
- World Bible character detail is now one sectioned experience: `Canon`,
  `Notes`, `Continuity`, project-gated `Mechanics`, and `Writing aids`. New
  characters remain focused on Canon until the canonical record is saved;
  general-fiction projects do not see Mechanics; saved characters expose
  linked notes, scene/state continuity, dialogue style, export, and sheet
  handoffs without another identity or name-entry surface. The composition
  resolves extensions and sheets through the shared stable-ID character
  resolver rather than a display-name join. Canon holds identity, aliases,
  Age, Role, Description, every custom field (including fields created by
  import), and **Add character section**; Notes holds the Notes field and the
  linked Source Note.
- Rules-enabled projects now start character mechanics inside the saved World
  Bible character: one author-confirmed Stat or Resource creates a minimal
  project ruleset plus exactly one canon-linked sheet through a deterministic
  setup service with partial-write rollback. The character stays in context,
  shows the tracked value, and resumes an interrupted first-setup draft.
- Rules, Sheets/State, and Mechanics now open with calm contextual guidance.
  First-use scene changes use plain-language `Change by` / `Set to`, replay
  preview, stable actor identity, and explicit confirmation. Templates and
  limits, level/XP/runtime/history repair, compendium, progression, recipes,
  zones, settlement, transfer, and memory/promotion remain available behind
  explicit advanced reveals; general-fiction projects remain unaffected.
- Character continuity now hands authors directly from the simple numeric
  change form to detailed inventory, equipment, status, and location changes.
  The detailed form uses author-facing action labels, retains character/scene
  context, previews every change, shows replay at the selected scene, and keeps
  recording explicit and scene-scoped; advanced sheet setup remains a separate
  destination.
- The trust-dogfood fixture now includes importable v1 packages for the Tam
  containment boundary and an exact legacy identity-classification matrix,
  plus a scripted G1–G6 character-identity addendum mapped into the active
  smoke procedure. Fixture contract tests lock conservation and classifier
  expectations; the manual A–G run is now the active Phase 1.1 checkpoint
  before release-engineering work begins.
- Project records now carry an application-data schema version independent of
  IndexedDB's structural version. Project load runs a deterministic,
  one-version-at-a-time migration chain, fails closed on newer schemas, and
  takes a restorable project-scoped backup before applying pending migrations.
  Backup snapshot files use a separate version contract and compatibility
  runner, with newer snapshot versions rejected before import writes begin.

### AI and Retrieval
- Per-project AI switches (5.18) at the top of **Settings → AI Settings**:
  **AI coaching** (AI that reads and responds and never writes into the
  manuscript: assistant chat and prompt tools, writing coach, Corkboard
  planning chat, Ask your project, model-assisted canon check, canon decision consultations,
  progression continuity, Lore Inspector consultations, World Canvas
  brainstorming and coaching, Talk to a character, Character from a
  description, and local AI review annotations) and **AI prose** (Preview
  scene revision, Draft this scene, Character scene). Both start off for
  every project, including projects saved before the switches existed; the
  old **Enable AI consultation actions in Lore Inspector** value is dropped.
  A switch that is off hides its surfaces, and `LLMService` refuses any
  request whose feature tag belongs to it or that carries no tag, before the
  cache or a provider is touched (`services/llm/aiSwitches.ts` maps every
  `ConsultationFeature` to one switch). With coaching off and prose on, the
  assistant chat sends `scene-revision` requests and shows only what a
  revision needs. With both off, AI Settings collapses to the switches and a
  note; saved provider settings and keys are kept.
- Multi-provider abstraction for Anthropic, OpenAI, Gemini, Ollama, and a local OpenAI-compatible server (KoboldCPP, LM Studio, llama.cpp).
- Prompt management and provider diagnostics.
- Prompt tools are standing instructions with a name and text (no type);
  the author ticks them in the assistant's **Prompt Tools** bar, the mode's
  defaults start ticked, and each ticked tool goes into every assistant chat
  message as `- Name: instructions`. Only the assistant chat uses them.
  Older saved tools and tool packs still load; their old type is ignored.
- Custom AI actions (5.19) are one-shot tasks the author runs on selected
  text from the Workspace selection menu, kept in a separate
  `selectionActions` list in the project AI settings: name, instructions,
  what they send (the selection always; optionally the current scene and the
  World Bible records the selection names, with their accepted facts and,
  when **Include linked records** is on, records one hop away), a kind
  (`replace` rewrites the selection, `note` writes a reply with no edit), and
  an on/off switch. Six presets (Tighten, Expand this beat, Add sensory
  detail, Vary sentence rhythm, Check against canon, Check grammar) come installed but
  switched off; **Install Presets** re-adds deleted ones and leaves edited
  ones alone. `replace` actions follow AI prose and spend
  `ai-action-replace`; `note` actions follow AI coaching and spend
  `ai-action-note`; an action whose switch is off is hidden from the menu
  and from Settings. A rewrite opens the scene revision preview, changes the
  scene only on **Confirm** (refusing if the scene or selection changed),
  and is marked as AI text with origin `ai-action`; a note opens in the reply
  reading view. Prompt tools do not apply to actions. Tool packs are now
  version 2 and carry both lists; version 1 packs still import and leave
  actions alone.
- Local RAG and Shodh memory services for contextual assistance.
- Selection-aware AI insertion and editor assistance tools.
- Inherited canon support in AI grounding for parent/child projects.
- Deterministic `WorldEngine` boundary for workspace review, with schema-validated observation/classification shapes.
- Feature-flagged local review annotations now run through the `WorldEngine` boundary using project-scoped Ollama settings while keeping deterministic validation as the source of truth.
- Local AI review annotations go through the shared request gate (slice 3.41). The request is sent by `LLMService`, tagged `local-review` under the AI coaching switch, and in the desktop app runs in the main process. It always uses Ollama on this computer, whichever provider the project uses elsewhere, and spends no consultation. The model comes from the shared installed-model lookup: the configured Ollama model if it is installed and local, else the first installed local model. A cloud model or a remote Ollama address is never used; review then keeps its deterministic notes.
- Local review annotation requests now use issue-local context windows instead of full-scene text, reducing latency on longer scenes and falling back cleanly to deterministic annotations on timeout or parse failure.
- Dev-mode RAG embedding loads now default to deterministic lightweight fallback instead of noisy browser-transformer fetch failures.
- Assistant RAG context now carries explicit trust-tier labels before provider prompts are built. World Bible records are labeled as accepted canon, accepted canon facts are labeled separately, linked Source Notes are labeled as source material, general Source Notes are labeled as project reference material, and scene/rules chunks remain clearly draft/reference context. RAG ranking now applies a modest trust boost so accepted canon and accepted canon facts win over Source Notes when matches are otherwise close.
- Assistant input now waits for project RAG/Shodh initialization, honors parent-context inheritance, labels relevant Shodh summaries by trust tier, and refuses to guess when a named factual question has no retrieved project source. Development retrieval uses the deterministic meaningful fallback embedding rather than constant vectors, and lexical ranking ignores common question-word noise.
- Factual project requests cross a deterministic evidence gate before provider prompting. The gate is table-driven and tested (`services/assistant/factualQuestionBoundary.ts`): it covers questions that open with a question word or auxiliary, report-style requests (tell me, remind me, give me, show me, list, recall), polite forms (please, can/could you), and continuations (and, so, what about, how about). Requests for new text (write, draft, describe, brainstorm, suggest, rewrite, expand, and similar), should/could/might/would questions, and requests for invented material ("give me five complications") stay on the creative path. Wording outside these tables is not gated, so the boundary is the tested phrasing set rather than every possible factual sentence. A gated follow-up that refers back ("What is her occupation?", "And his rank?") and names no World Bible record takes its subject deterministically from the records named in the immediately preceding author question and its answer in the same conversation; the reply states the assumed name, and zero or several candidates produce a clarifying question with no provider call. Prior turns are never sent to a provider. Recognized lookups for accepted occupation, service-length, membership, treatment, and eye-color facts are answered deterministically. Storage/custody questions bypass retrieval rank and inspect all primary saved scenes in manuscript order, distinguishing designated storage from later sign-out, named possession, and use; incompatible later custody returns explicit uncertainty with every relevant scene cited. Accepted canon remains a fallback only when saved scenes contain no custody evidence, and Source Notes cannot supply the answer. Any other factual wording that cannot be deterministically verified fails closed with the retrieved sources reviewed; it never reaches prompt tools or a creative provider. Missing membership canon fails closed, conflicting facts/locations are surfaced rather than chosen, and provider output strips leaked silent-system scaffolding.
  - **Known gap (2026-10-06, from code reading; not yet reproduced in the app):**
    the gate recognizes a factual question by its opening word. A factual
    request phrased as an instruction ("Tell me how long Brannic served") or
    as a continuation ("And his rank?") is not gated and can reach the
    provider. Retrieval, the resolvers, and the provider also see only the
    current message, so a follow-up that relies on the previous turn for its
    subject ("What about her brother?") cannot be resolved. Tracked as
    roadmap Slice 1.4b.
- Workspace assistant conversations are retained in session-local, project-scoped storage, so navigating to World Bible or another route and returning restores the conversation immediately without mixing projects or persisting chat indefinitely.
- Workspace and Ask now authorize every ordinary provider request through the
  shared `useAssistantRequestPolicy` boundary. It owns provider readiness and
  route disclosure, consultation blocking/accounting, streaming and Stop, and
  plain-language failures. Deterministic factual answers remain outside that
  boundary and spend zero consultations; successful hosted assistant requests
  record exactly one `assistant` unit, verified private-local runs use the
  existing runaway guard, and writing-coach requests record
  `writing-coach`. Both assistant surfaces show the same point-of-use route and
  budget disclosure beside Send.
- **Corkboard planning chat** (4.85): a read-only chat panel under the
  Corkboard's planning view. **Whole board** sends every chapter card in order
  (title, status, summary, plot point titles, linked scene titles and word
  counts); **This card** sends the selected card in full (with plot point
  notes) and its neighbours' titles and summaries. Scene prose is sent only
  when the author ticks **Include the opening of each linked scene** (600
  characters each, 3,000 in all). Every part is bounded
  (`services/corkboard/planningChat.ts`). Retrieved World Bible records and
  accepted facts join with trust-tier labels as in the assistant, but the
  assistant's factual-question gate is not applied, because it refused
  ordinary planning questions. Requests run through the assistant request
  policy under `corkboard-planning` (coaching switch, route disclosure,
  budget, Stop). The conversation is session-local and per project. Replies
  never change cards, canon, or manuscript text on their own.
- **Planning chat proposals** (4.86): **Propose changes** on a reply sends
  the reply, its question, and the whole board with short keys (C2, C2.P3)
  to the project's main model, which answers with structured edits: reorder
  cards, add a card, revise a card summary, add, revise, or reorder plot
  points, and plan a scene for a card. `services/corkboard/planningProposals.ts`
  checks the schema, length bounds (oversized text is dropped, not cut), and
  that every key names a card or plot point the model was shown; invalid
  proposals are listed as left out with the reason, and the rest are kept.
  Each proposal records the part of the board it depends on (a summary, a
  plot point's text, an order); accepting re-reads it, and a proposal whose
  basis changed is dropped with a plain message instead of applied. Proposals
  show through `AIProposalPreview` and are confirmed one at a time through
  the Corkboard's own card and plot-point actions. Accepting a planned scene
  creates an empty scene linked to the card without leaving the Corkboard
  (toast with **Open scene**); its goal fills **Draft this scene** for that
  scene for the session only. Nothing touches canon, mechanics, state, or
  scene prose. Card and plot-point **Move up / Move down** were no-ops before
  this slice (normalizing re-sorted by the old order); fixed.
- Every other AI feature (Character Lab, Scene Draft, World Canvas coaching and
  brainstorm, Corkboard coach and progression continuity, Canon Decisions,
  model canon check, custom selection actions) sends its request through
  `useFeatureModelRun`, which the assistant policy is also built on. It checks
  provider readiness (`getProviderIssue`) and the budget, spends one
  consultation under the request's feature, and streams the stoppable run.
  Each feature keeps its own prompt, parser, wording, and data-flow
  disclosure. A Canon Decisions request whose project-records retrieval fails is no
  longer charged a consultation, since nothing was sent.
- Future AI expansion should follow the adapter/tool boundary now captured in `docs/architecture-review.md`: provider/model capabilities are explicit, named workflow routes can choose model/reasoning/capability/cache policies per feature, structured output is schema-validated, tool-like actions produce confirmable proposals, and shared read-only project-context extraction feeds features without silently mutating canon or state.
- Scene-scoped state mutation tracking now exists as a project-scoped persistence layer with accepted/invalidation flow, replay, and workspace inspection surfaces.
- Deterministic `state_delta_candidate` extraction now feeds the same typed mutation ledger as proposed `deterministic-review` events rather than mutating tracked state automatically.
- Mechanics-enabled project review now replays accepted character state at each
  scene observation and warns about impossible inventory changes, custody or
  equipment use after removal/consumption, and static location claims that
  contradict the last accepted location without an intervening movement cue.
  Findings cite the earlier accepted scene and never block saving. The
  assistant and review share one ordered manuscript-custody interpreter.
- Descriptive state without a sheet (slice 4.27a). World Bible characters
  with no Character Sheet, in any project mode, now carry where they are and
  what they hold. Manual-save prose such as "Sera entered Highmoor" proposes a
  location or item change in Project Review; accepted changes replay from an
  empty start (nothing held, no location), so a character's starting place and
  items are recorded in their first scene. Only location and item changes
  apply; stats, resources, statuses, and XP stay with sheets. The same review
  findings (contradicted location, using an item given away) now run for
  General Fiction. No stored-data change. Fixed alongside: prose had stopped
  proposing state for any World Bible character because the Workspace no
  longer marked them as characters for the scanner; it now does.
- Workspace and World Bible surfaces for characters without a sheet (slice
  4.27b). `Record item/state` on selected prose now works in General Fiction
  and for any World Bible character without a sheet. The scene roster lists
  those characters (even without a legacy character record), shows their
  place and items at the chosen moment, and offers `Record change here`
  limited to place and item changes; recording an item use for them records
  only the item, never stat or resource effects. Scene timeline edits and
  labels now find a character by World Bible id too. The World Bible
  Continuity overview shows where each character is and what they hold after
  the latest scene.

- The project's daily AI consultation budget is now one explained model rather
  than a hidden counter. It stays one budget per project (not per feature) but
  records which feature spent each unit; local (Ollama) requests do not spend it
  at all and stop only at a separate, much higher runaway guard; the day resets
  at the author's local midnight rather than a UTC one. Every action that spends
  a consultation now states the cost and what remains beside its own button
  before the request, and an over-budget author can add more for today in place
  instead of being sent to Settings — the persistent limit stays where they set
  it. Settings carries the limit, the reset time in the author's timezone, and
  today's per-feature breakdown. Storage moved from one `localStorage` key per
  project per day (never cleaned up) to a single `inspectorBudget:<projectId>`
  ledger, migrating today's legacy count forward and sweeping the stale keys.

### Optional Game/System Layers
- Standalone `rules-engine` package with stats, resources, formulas, effects, and dice.
- Each kind of scene state change (resource, stat, status, inventory,
  location, XP) lives in one engine module and one app module, with typed
  registries driving replay, validation, labels, the Character Sheets form, the
  Workspace composer, the AI observation enum, and the story dashboard.
  Consumable effects become commands only through these modules, and
  rules-engine `Effect`s on stats or resource values can be translated to
  commands (not yet used by any rule path). Checklist for adding a kind:
  `docs/domain-model.md` §3.
- XP and levels through the scene ledger (slice 3.34a). A scene can record
  **Gain XP** (amount and optional reason) from the Character Sheets form or
  the Workspace composer, and the scene scanner proposes one for prose like
  "Kael gained 250 XP" (it no longer reads that as picking up an item called
  XP). The sheet's level and XP are starting values. An optional **Levels**
  table in the ruleset editor (for example level 2 at 100 XP) raises the level
  as XP grows, never below the starting level; without one the level stays as
  set. Stat cards, peeks, pinned stats, the scene roster, and inserted stat
  blocks show the replayed level and XP for their point in the manuscript;
  Character Sheets history shows the level and XP after each XP change; the
  story dashboard counts XP under **Progression** and as an advancement axis.
  Project storage schema 9 and backup snapshot schema 11 (both additive).
  Inserted stat blocks still show the sheet's stats and resources, not
  replayed ones.
- Ruleset builder and runtime stat/resource evaluation.
- Settlement progression, synergy logic, and compendium systems.
- The Mechanics/Compendium route and its four extracted tab components now use
  a shared CSS module with zero remaining inline `style` attributes while
  preserving the existing presentation.
- Mechanics entries, recipes, milestones, and zone profiles now have local,
  case-insensitive name filters with clear no-match feedback; clearing a
  filter restores the full saved list without changing stored data.
- The Character Sheets route, sheet list, and scene-mutation form now use the
  existing shared route CSS module with zero remaining inline `style`
  attributes while preserving both build/edit and scene-history presentation.
- Character/runtime previews for effective stat and resource values.
- Current IA decision: keep these as optional, project-mode-gated systems attached to writing and canon workflows. Existing rules, mechanics, sheets/state, and settlement surfaces now group under optional systems navigation before any new mechanics depth is added.

---

## Current Architecture Status

### Stabilized
- Password-protected projects (slice 5.15b).
  - Projects page: protect, unlock, lock, change passphrase, and remove
    protection; the command palette can lock the open project. A locked
    project shows only its label. Locking reloads the page.
  - A protected project locks on restart and when another project opens,
    and is never saved as the last open project.
  - Its retrieval index, memories, and browser-storage text live in memory
    only and are rebuilt after unlock; enabling protection deletes the old
    derived databases. Any legacy unfinished-mechanics draft is moved from
    browser storage into primary project storage before sealing. Its backup
    defaults to encrypted.
  - Zone-affinity records use random ids (project schema 8).
- Project vault storage layer (slice 5.15a).
  - `openDb()` and the rulesets database return a wrapped connection.
    Records of a protected project are sealed on write and opened on read:
    AES-256-GCM with a per-project data key, bound to the database, store,
    project, and record id. Repositories are unchanged.
  - The passphrase is used through PBKDF2-SHA256 600k and wraps the data key.
    Only the stable id, the KDF settings, the wrapped key, and a label stay
    readable.
  - A locked project reads back as sealed records and a **Locked project**
    placeholder, and writes to it are refused. Every vault locks on reload.
  - Enable and disable rewrite the project in one verified transaction per
    database, with compensation for the separate rulesets database. Changing
    the passphrase re-wraps only the key.
- Editor toolbar, canvas, and stat-block chips now use existing theme tokens
  for their surfaces, shadows, and normal/warning/error colors in both themes.
  AI Settings and consultation notices use the defined secondary-text token
  for helper text. A unit check scans every application stylesheet and fails
  on undefined CSS variable references, including those with fallbacks.
- The rules wizard (`packages/rules-ui/src/styles/wizard.css`) uses the app's
  theme tokens, so it follows light and dark mode and the design system's
  sage primary buttons instead of fixed white panels and indigo. The token
  check also scans `packages/rules-ui/src` and fails on any hardcoded colour
  there. The Ruleset route, the memory panel, and the consumable effect editor
  take their layout from CSS modules rather than inline styles.
- Service layer reorganized into domain folders with barrel exports.
- `App.tsx` split into routing/layout composition and shared shell concerns.
- `rules-ui` consumes React and React DOM as React 18/19 peer dependencies;
  React 19 copies are development-only, so the web application owns the single
  runtime React instance.
- `rules-ui` owns its ESLint toolchain, and the root `pnpm test` command runs
  the web, rules-engine, and rules-ui test suites instead of a placeholder
  script.
- Internal rules packages use the product-aligned
  `@worldbuilding-desk/rules-engine` and `@worldbuilding-desk/rules-ui`
  namespace consistently across manifests, source imports, workspace scripts,
  Vite resolution, CI, and the lockfile.
- `rules-ui` has jsdom-backed hook and component coverage for its wizard state,
  ruleset mutations, stat/resource editors, and end-to-end world creation flow.
- Web tests now include provider-aware jsdom smoke coverage for all eight
  high-risk application routes plus Compendium tab switching.
- All four Compendium tab panels live in focused, explicitly typed components.
  Eight adjacent form hooks own entry/import, recipe/milestone, craft preview,
  zone/exposure, module, and settlement/base-stat drafts and submit handlers.
  They stay mounted with the route so tab switches preserve unfinished input;
  parsing and validation use tested, pure Compendium helpers. The route is
  951 lines, down from 1,540 before this extraction, with the rendered
  interface, save/reset behavior, and persistence services preserved.
- Web and rules-engine tests run on Vitest 4.1, and all workspaces use Zod
  3.25.76 while the breaking Zod 4 migration remains deliberately deferred.
- The web workspace now builds on Vite 8.2 and `@vitejs/plugin-react` 6 with
  Rolldown/Oxc, while Node types remain aligned at 24.x with the Node 22
  runtime. The migration reduced the full development audit from 36 findings
  to 30 by removing the prior Vite Rollup/PostCSS/esbuild and plugin Babel
  findings.
- Cypress end-to-end coverage now runs on Cypress 15.20 with 49 tests across
  nine specs. Legacy browser-side `Cypress.env()` access is disabled, and the
  assistant default-tools smoke opens its target through the public command
  palette instead of mutating persisted UI state. The migration reduced the
  full development audit from 30 findings to 29.
- All four workspaces now compile with the native TypeScript 7.0 toolchain.
  The three ESLint-owning workspaces keep Microsoft's TypeScript 6 compatibility
  API side-by-side for `typescript-eslint`, while `tsc` resolves to 7.0 for
  builds. Legacy `moduleResolution: node` settings have been replaced with
  Node16 resolution for Electron and bundler resolution for the rules packages;
  TypeScript 6 stable-ordering parity checks and unpacked desktop packaging pass.
- The 2026-08-07 code-fitness close-out is grade A. All five targeted
  architecture files are below 2,000 lines; full development and production
  dependency audits report zero known vulnerabilities after targeted
  development-tool overrides; lint remains at 0 errors and the 3 known web
  warnings; 306 unit tests and all 45 Cypress tests pass.
- All linted workspaces use ESLint 10.8-compatible tooling and quoted recursive
  source globs. Lint is clean apart from the existing three web
  `exhaustive-deps` warnings; 77 React Compiler findings remain explicitly
  deferred across `set-state-in-effect`, `purity`, and
  `preserve-manual-memoization` for behavior-aware follow-up refactors.
- React Router is on the patched 8.3 line, React/React DOM are on 19.2, CI uses
  the required Node 22.22 minimum, and the production dependency audit is clean.
- Workspace logic decomposed into focused hooks:
  - `useWorkspaceDrawers`
  - `useWorkspaceMemories`
  - `useWorkspaceStatBlocks`
  - `useWorkspaceConsistency`
  - `useWorkspaceDocuments`
  - `useWorkspaceProjectData`
  - `useWorkspaceLoreSnippets`
  - `useWorkspaceCommands`
  - `useWorkspaceSceneRoster`
  - `useWorkspaceDrawerFocus`
  - `useWorkspaceContextActions`
  - `useWorkspaceSystemHistory`
  - `useWorkspaceUi`
  - `useWorkspaceReviewRefresh`
- Scene-roster item capture and timeline actions now use pure planners under
  `services/workspace/`, with IDs and timestamps supplied by the hook. The
  hook retains author confirmation, validation, persistence, and React wiring;
  its return shape and workflows are unchanged. Roster cards and Lore Inspector
  records are service-owned types, removing service imports from components.
  Continuity-corpus tests pin write plans, actor bindings, replay ordering,
  stale-source rejection, reusable item links, and anchor/timeline behavior.
  The hook is 786 lines (previously 1,417), with each new service below 600.
  Since slice 3.66 a pickup and a use share one capture step: a character no
  longer in the project is reported as an error for both (a pickup used to do
  nothing), and the item's compendium entry is the resolver's exact match,
  else the entry linked to the item record, never one that belongs to a
  different item than the one the author chose. Since slice 3.65 an unlinked
  entry is linked to the item record only when the author saves the item as
  reusable, for a use as for a pickup (a use used to link it either way, even
  to a record matched only by name).
  Existing limitation preserved by characterization: timeline edit/expiration
  still look up sheet/legacy actor IDs, so canonical-only actor IDs may report
  that the character must be added to the roster despite already being present.
- World Bible orchestration is decomposed into focused hooks:
  - `useWorldBibleProjectData`
  - `useWorldBibleSelectedEntity`
  - `useWorldBibleAuthoringAssistant`
  - `useWorldBibleRecordResolution`
- World Bible route presentation now delegates category navigation, import
  preview/JSON workflows, record AI assistance, character health, and entity
  list cards to focused components without expanding `useWorldBibleImports`.
- Workspace drawer UI extracted into:
  - `WorkspaceSceneDrawer`
  - `WorkspaceContextDrawer`
  - `WorkspaceDrawerLayout` for shared desktop/mobile placement and responsive
    shell composition
  - focused corkboard, scratchpad, export, memory, and status-block modal
    components that preserve the route's existing workflows and styling
  - `WorkspaceDrawerPanel` for the shared mobile overlay, focus boundary,
    side-specific shell, header, and close behavior
- Workspace route split along its seams (slice 3.32, behavior unchanged):
  the route is 991 lines (was 1,841) and the context drawer 567 (was
  1,284). The drawer's Review tab is `WorkspaceReviewTab`, with
  `WorkspaceReviewIssueItem` and `WorkspaceStateChangeReview`; the drawer
  keeps the canon check and expanded/rejected state so they survive a tab
  switch. The editor column has `WorkspaceHeader`, `WorkspaceEditorFooter`,
  `WorkspaceEmptyState`, and `WorkspaceSceneStateDialogs`; modals own their
  own Escape and focus trap. New hooks: `useWorkspaceSceneCursor`,
  `useWorkspaceManualWorldCapture`, `useWorkspaceChapterCardLinks`,
  `useWorkspaceCharacterStatPeek`, `useWorkspaceSeriesCanon`,
  `useWorkspaceRuntimeModifiers`, `useWorkspaceResolverNotice`,
  `useWorkspaceRenderDiagnostics`, and `useWorkspaceDocumentReviewBridge`
  (the refs that let the documents hook call review without a cycle).
  Review wording and scene-drawer badge counts are pure, tested helpers in
  `services/workspace/`. Workspace styles live in modules beside their
  components (3.60): `WorkspaceRoute.module.css` keeps the route layout, the
  shared modal shell, and the drawer-top buttons; review lists and popovers
  share `WorkspaceReview.module.css`, the drawers share
  `WorkspaceDrawer.module.css`, and the three state capture dialogs share
  `SceneStateCapture.module.css`. No file is on the size baseline.
- Workspace review/canon status UI now includes focused `UnknownEntityPanel` and
  `CanonPanel` components while preserving the route-owned review and sync
  workflows.
- Zustand app store added to reduce `activeProject` prop drilling.
- Zustand workspace UI store added for project-scoped drawer preferences, selected scene restoration, transient workspace modal state, export/import UI state, and scene create/delete operation flags.
- Shared page chrome component added for Workspace, World Bible, Lore, and Canon Decisions so primary writing/canon surfaces now share title, eyebrow, description/meta, and action placement.
- Shared project scratchpad modal/button component added for non-workspace surfaces while reusing the existing project-scoped scratchpad persistence path.
- Shared context rails now exist on World Bible, Lore, and Corkboard, following the Workspace-side-rail pattern where it helps hide secondary lists/tools without losing access.
- World Bible import/help/template utilities moved out of the top header into the side rail; route headers should stay focused on page identity plus the shared Scratchpad action.
- Source Notes now expose one intake import action and one saved-note extraction
  action. Document context links are explicitly retrieval/proposal-targeting
  metadata rather than canon acceptance or World Bible relationships; only one
  primary subject is persisted, unsaved edits block re-extraction, and accepted
  review candidates are clearly distinguished from the source text itself.
- Workspace review can create and immediately select a World Bible type such as
  Factions without abandoning the open candidate. Article-equivalent identity
  matching prevents `Salt Door`/`the Salt Door` duplicates, while shared
  longest-match and word-boundary arbitration prevents a short alias such as
  `Bran` from decorating inside `Brannic Halloway`.
- Source Notes and Workspace review have focused Cypress coverage for manual
  document lifecycle, dossier import/extraction, World Bible linked-document
  round trips, and in-place review category creation.
- `WorkspaceRoute` now groups workspace store subscriptions by concern instead of scattering individual selectors through the route body.
- `useWorkspaceDocuments` now keeps persistence behavior local while using pure helpers for document selection initialization, editor-document assembly, change detection, and manual-save/autosave consistency mode selection.
- `useCharacterSheetMutationPreview` now owns scene-mutation form state, deterministic preview/replay derivation, and mutation-history orchestration; pure mutation command construction lives in the tested character ruleset service.
- Shared text matching contract added for smoke-critical lore/review matching paths.
- Current targeted architecture sizes are `WorkspaceRoute.tsx` 991 lines (3.32),
  `WorldBibleRoute.tsx` 2,044, `CharacterSheetsRoute.tsx` 249 (3.32),
  `CompendiumRoute.tsx` 1,551, and `useWorkspaceConsistency.ts` 2,072.
- Character Sheets (3.32): the route keeps view switching and layout. Hooks
  own loading (`useCharacterSheetsData`), the sheet form
  (`useCharacterSheetEditor`), requests from other screens to open a sheet
  (`useCharacterSheetOpenRequests`), recording scene changes
  (`useCharacterSheetSceneChanges`, on top of
  `useCharacterSheetMutationPreview`), and the ruleset memory summary.
  Sections render from `components/CharacterSheets/`
  (`CharacterSheetEditorForm`, `TrackedEntryEditor`, `SceneChangePanel`,
  `SceneChangeHistory`, `RulesetReferencePanel`).
- The desktop app keeps its route in the URL hash (`index.html#/workspace`)
  because it loads the renderer from disk; a path route there pointed at a
  file that does not exist, so a reload showed a blank page. The browser
  build keeps normal paths, and the renderer's origin (so its saved data) is
  unchanged (slice 5.3).
- Packaged-app validation (slice 5.3): `apps/desktop/e2e` drives the built or
  `electron-builder --dir` app with Playwright. It covers startup under the
  packaged CSP, reload and restart, the bridge surface, local model server
  Test connection and its unreachable message, an assistant reply streamed
  chunk by chunk from a fake loopback server through the main process, Stop
  aborting the main-process request, a failed reply, IPC refusal of
  renderer keys and remote addresses, the external-link and navigation
  guards, and a backup zip exported to disk and imported back. Runs block
  the embedding-model hosts, so they also show the assistant works offline.
  The `Desktop E2E` CI job runs it on Windows for every application change;
  macOS runs locally (5.21).

### Current Assessment
- The completed grade-A fitness plan reduced the five targeted files from
  17,564 to 9,441 lines, established tested extraction seams, landed the four
  planned toolchain-major groups, and cleared both production and development
  dependency audits. See
  `docs/archive/code-fitness-report-2026-08-07.md`.
- The remaining work is product shaping and incremental maintainability, not
  emergency architecture repair.

---

## Immediate Priorities

### Product / UX
- Active handoff: the August 22–23 A–G dogfood run is stopped and preserved in
  its fixture runbook after exposing release-blocking fact-target and temporal
  custody failures. The 1.2a–1.2d target, custody, Workspace-continuity, and
  lore-intake repairs are complete; finish 1.2e, then restart the contaminated A–F run
  on one stable post-fix build before claiming roadmap slice 5.1.
- Make the writing workspace the clearest default entry point.
- Reduce visible system complexity on first load through a calm-shell navigation pass before adding more route features.
- Keep `Workspace`, `World Bible`, and `Lore Documents` as the primary active-project mental model: write, structure canon, and keep longform source notes.
- Revisit panel defaults and route emphasis to match the writing-first UX docs.
- Keep the new shared page chrome as the active-project baseline; future route-specific UI should plug into shared title/meta/action placement before inventing local header patterns.
- Character-canon unification through roadmap 4.13 is implemented: character
  canon, dialogue-style assignment, and single-character transfer belong in
  World Bible; sheets/state are contextual optional mechanics; batch transfer
  is a utility; and no separate Character Tools destination remains.
- Character-canon annotation smoke is now covered after the shared annotation integration. Known `Garcia deTerra` prose, titled mentions such as `Detective Garcia deTerra`, and ordinary sentence-start prose stay out of stray review highlights.
- Product health is now the active priority: the Lore/RAG/Shodh health panel and the World Bible Character detail health panel are implemented, and Lore Documents can now quietly flag likely stale retrieval coverage and rebuild derived RAG/Shodh context from saved source data.
- Assistant prompt context now labels retrieved World Bible records, accepted canonical facts, linked/general Source Notes, scene drafts, and rules references by trust tier. Assistant answers also expose a collapsed `Sources used` list for the Shodh/RAG chunks sent with that answer. Pending and rejected Source Note proposals remain out of normal assistant context; include them only through an explicit future proposal-review flow.
- Accepted canonical facts now capture Shodh summaries when accepted or rebuilt; Source Notes remain RAG-only source material by default.
- The docs source-of-truth map now lives in `docs/README.md`; keep
  `PROJECT_STATUS.md` and `docs/road-to-market.md` as the current status and
  roadmap pair. The documentation set was consolidated again on 2026-08-01 to
  six active files under `docs/`, plus `PROJECT_STATUS.md` at the repository
  root.
- The active documentation set was consolidated on 2026-07-26: completed plans,
  branch handoffs, dated audits, and the prior roadmap/architecture action logs
  now live under `docs/archive/`; the active roadmap and architecture reference
  contain only open work and durable boundaries.
- AI-assisted item authoring is now captured as a product proposal:
  description-first manual creation comes first, model output remains
  evidence-backed and review-gated, and the shared proposal infrastructure
  should later support domain-specific ruleset adapters.
- Continue moving alias/review acceptance into a stronger World Bible workflow.
- Manually retest the new World Bible recommended-action filters and resolution paths against the review-completion smoke checklist.
- Extend the passive review-needed indicator into changed-word plus idle-pause background cadence.
- Finish review/count correctness where overlap between known-lore and unresolved-review highlights can still confuse authors.
- Manually retest alias highlighting for short aliases nested inside longer canon names, especially character full names plus nicknames and location short forms.
- Add a deliberate AI-to-Scratchpad capture action so planning thoughts from right-rail conversations are easy to retain.
- Define the next Scratchpad evolution: quick access is now broadly available, so the remaining question is lightweight organization rather than one flat note forever.
- Replace the interim World Bible AI helper apply bar with a proposal/action model: the assistant can suggest "add this section" or "apply this to field X", but every canon or schema mutation remains author-confirmed and editable before save.
- Finish the first search UX pass by manually retesting scene-result restore/jump behavior and deciding whether Compendium should join unified search results.

### Engineering

*Ordering is maintained in `docs/road-to-market.md`; durable boundaries are in
`docs/architecture-review.md`.*

- **Zustand store, slice by slice** — app shell and workspace UI slices are now in place. Continue with dedicated, behavior-preserving slices only; do not move editor `title`, `content`, `saveStatus`, or autosave ownership without a focused editor-state pass.
- Continue trimming `WorkspaceRoute` and `WorldBibleRoute` through cohesive
  orchestration or presentation
  boundaries; canon sync and larger editor-state orchestration remain candidates
  after the workspace UI shell settles.
- Add targeted smoke coverage for the newer World Bible rename / alias / ignore resolution paths after the recent extraction and workflow pass.
- Add targeted smoke coverage for the workspace import/review path after the recent extraction.
- Decide auto-update strategy (Squirrel / electron-updater / manual) before the first externally shared build; affects main-process structure and code signing.
- Re-enable suppressed React hook lint rules one at a time (`set-state-in-effect`, `purity`, `preserve-manual-memoization`); prefer targeted inline disables with a `// why:` comment over blanket config suppression.

### Documentation
- `docs/code-tour.md` (slice 3.33) maps where code lives: the layer diagram, folder map, four traced features, data locations, a troubleshooting table, and a glossary. `pnpm check:code-tour` checks every path and symbol it names and runs in CI's tooling job.
- Keep summary docs aligned with the writing-first UX direction.
- Treat older “functional IDE” language as implementation heritage, not the main pitch.
- Dual LLM review direction is captured in `docs/archive/dual-llm-review-architecture.md`: local World Engine for passive structured review, BYOK providers for explicit creative work.
- Near-term state-tracking direction is now grounded by persisted mutation-ledger scaffolding rather than docs alone: future accepted state deltas can be tied to `sceneId`, `sceneOrder`, `sourceRevision`, and `sourceHash`.
- The current review UX direction for deterministic state suggestions is passive-by-default: proposals stay out of the writing flow, do not affect replay until accepted, and can be hidden and later restored without rejecting them.
- AI assistance for World Bible canon should remain explicit and author-invoked. The direction is not a separate AI draft path per category; it is a floating helper that supports brainstorming and proposes confirmable actions against the current record/schema. Model output must not silently create records, fields, aliases, or canon facts.
- Project-specific AI adapter feedback is documented in `docs/architecture-review.md` and `docs/road-to-market.md`: keep Ollama/local providers first-class but capability-variable, normalize tool/action proposals above provider-specific tool calling, prefer named AI routes/profiles over fixed effort buckets, default hosted routes toward provider-side prompt caching for stable prefixes, use tagged read-only context extraction, and treat future game-engine or persona hooks as typed app-owned capabilities rather than freeform prompt buttons.
- A separate read-only craft-library provider now owns bundled coaching
  references. Its versioned package records content and embedding contracts,
  accepts only author-vetted records, labels every result as craft reference
  material, uses compatible shipped vectors when available, and falls back to
  lexical search when they are not. The project RAG boundary rejects `craft`
  documents, so normal assistant evidence, canon, context health, backup, and
  project deletion cannot consume or own the coaching corpus. Published
  content version `2.0.0-tranche-2` now contains the full 166-record
  author-vetted working corpus as 2,136 checked-in retrieval chunks,
  superseding the eight-record tranche-1 subset; application builds verify
  that the checked-in bundle matches the reviewed source. The bundle is
  generated as a `.json` data file loaded by a small stable TS loader rather
  than an inline object literal, because a literal at this size overflows
  TypeScript's structural checker (`TS2590`). The writing coach (Slice 4.20)
  is the corpus's first real consumer; `getCraftLibraryService` now loads the
  manifest via a dynamic import so it ships as its own on-demand chunk rather
  than bloating the main application bundle every page load downloads.

### Writing-coach craft library (draft content, parallel track)

A draft coaching corpus is being produced under
`content/craft-library/working/`, against the brief in
`docs/writing-coach-corpus-production-handoff.md`. **This is content, not
application truth** — the published subset app code depends on (Slice
4.20's coach) is the reviewed `content/craft-library/published/library.json`
tranche, never this working draft directly; it is not the Slice 4.17
runtime schema, and nothing here changes the roadmap's status board.

- **166 records** as of 2026-09-05 (54 `general`, 48 `system`, 46 `trope`,
  6 `comparison`, 12 `profile`) against a 180 target; 14 remain.
- **All 166 working records carry `author_vetted: true`.** On 2026-09-06 the
  product author explicitly approved the full working corpus after reviewing
  material across every folder and finding it accurate, well written,
  researched, and cited. All 166 are now published as content version
  `2.0.0-tranche-2` (Slice 4.18a).
- `working/README.md` holds the batch log and the resume protocol; `qa/`
  holds the coverage matrix, duplication report, citation audit, and open
  claims. `qa/build_catalog.py`, `qa/audit_corpus.py`, and `qa/relink.py` are
  draft tooling, not runtime code and not a dependency of anything in `apps/`.
- Standing items for the author's editorial pass: 59 records rest on a single
  source at `source_confidence: limited`, concentrated where the craft
  literature is genuinely thin; two records carry documented length waivers;
  the overused-trope cluster is the most sensitive record in the set and is
  flagged as a priority read.

---

## Verification Status

### Verified Recently
- Slice 5.15c project-vault verification and copy passed full main Web CI in
  [run 40317006961](https://github.com/BoDonkey/worldbuilding-desk/actions/runs/40317006961),
  including all three Cypress shards, `cypress-smoke`, and packaged Electron
  tests on macOS and Windows without retries. Coverage: 16 CI-policy tests,
  file-size gate, lint with the existing warning, 1310 web + 47 engine + 12 UI
  + 38 desktop unit tests, both builds, project-vault Cypress 3/3, and a local
  packaged macOS profile scan 1/1. The parallel PR run lost Cypress's Electron
  renderer late in `post-merge-smoke`; the identical main shard passed, and
  Cypress memory reclamation was then enabled and verified on the focused
  smoke at 18/18 instead of adding retries.
- Slice 5.15b project vault UX and derived data passed full remote Web CI,
  including `cypress-smoke` and `Desktop E2E` on macOS and Windows, in
  [run 40196961910](https://github.com/BoDonkey/worldbuilding-desk/actions/runs/40196961910)
  for [PR #81](https://github.com/BoDonkey/worldbuilding-desk/pull/81).
  Two Cypress failures on the first attempts were pre-existing flakes also
  seen on main (the `ai-scene-revision` AI tab, run 40120019885; a seed
  `cy.then()` timeout, run 40143329410) and passed on rerun. Coverage: 16
  CI-policy tests, file-size gate, lint with the existing warning, 1306 web
  (8 new) + 47 engine + 12 UI + 37 desktop unit tests, both builds, and
  Cypress 167/167 locally with retries disabled.
- Slice 5.15a project vault core passed full remote Web CI, including
  `cypress-smoke` and `Desktop E2E` on macOS and Windows, in
  [run 40194139403](https://github.com/BoDonkey/worldbuilding-desk/actions/runs/40194139403)
  for [PR #80](https://github.com/BoDonkey/worldbuilding-desk/pull/80).
  Coverage: 16 CI-policy tests, file-size gate, lint with the existing
  warning, 1298 web (14 new vault tests) + 47 engine + 12 UI + 37 desktop
  unit tests, both builds, and Cypress 164/164 with retries disabled. The
  packaged Electron suite passing on both platforms confirms the synchronous
  cipher and the wrapped database work in the installed app.
- Older runs (newest first, through 2026-10-31) are archived in
  [`docs/archive/verification-log-2026-10-31.md`](docs/archive/verification-log-2026-10-31.md).
  Add new entries at the top; move old ones to the archive when this list grows long.

### Current Verification Notes
- Older notes (World Canvas WC-1 to WC-6, dialog migration, early Cypress
  runs) are archived at the end of
  [`docs/archive/verification-log-2026-10-31.md`](docs/archive/verification-log-2026-10-31.md).
- The verification tiers and CI policy live in `docs/road-to-market.md`
  ("Verification policy").

### Still Worth Rechecking
- Workspace import/retry UX after the drawer extraction.
- Narrow viewport drawer/modal interactions.
- Any route-level assumptions introduced by the newer Zustand migration.
- Full manual review-completion smoke after the next review/workspace UX change, rather than continuing to iterate on the current interaction model.
- Recheck scratchpad backup export/import parity with a populated project.
- Recheck workspace route-return behavior:
  - open a later scene
  - visit World Bible
  - return to Workspace
  - confirm the same scene stays selected
- Recheck scene search targeting:
  - search for a term known to exist in scene text
  - open the scene result
  - confirm the editor lands on the first matching occurrence and scrolls it into view
- Manually retest the new state workflow in long scenes:
  - same-scene step ordering
  - stale badge visibility after scene edits
  - scene timeline readability
  - character hover-card usefulness during drafting
- Recheck passive review ergonomics for deterministic state suggestions:
  - hide a suggestion and confirm writing flow remains unaffected
  - confirm hidden-count summaries appear in Project Review
  - restore one scene's hidden suggestions
  - restore all hidden suggestions
- Decide whether unified search should expand from scene + World Bible into Compendium/canon-wide results.

---

## Run / Dev Notes

### Prerequisites
```bash
npm install -g pnpm
pnpm install
```

### Main Development Commands
```bash
pnpm dev:web
pnpm build:web
pnpm start:desktop:dev
```

### Desktop End-to-End Tests
```bash
pnpm package:desktop:dir                          # unsigned app in apps/desktop/release
E2E_APP=packaged pnpm --filter desktop e2e         # the packaged app
pnpm build:web && pnpm build:desktop && pnpm --filter desktop e2e   # the built dist instead
```
Unset `ELECTRON_RUN_AS_NODE` first if your terminal sets it. On macOS set
`CSC_IDENTITY_AUTO_DISCOVERY=false` to package without signing.

---

## Working Summary

The project is no longer best described as a systems-heavy LitRPG IDE that happens to contain an editor. The better description of the current direction is:

**a writing-first narrative workspace with optional structured context, consistency support, and deeper systems available when the author wants them.**
