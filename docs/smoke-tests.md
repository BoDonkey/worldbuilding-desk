# Manual Smoke Procedures

Last updated: 2026-11-07

Reusable manual smoke procedures targeting trust and data-loss boundaries.
Consolidates the former `project-backup-smoke-test.md`,
`review-completion-smoke-test.md`, and
`character-canon-unification-smoke-test.md` (full step-by-step originals in
`docs/archive/`; historical run logs are archived separately). Run the full
relevant procedure after changes to the covered workflow; for ordinary
implementation changes prefer the focused automated coverage and manually
test only the affected path.

Common preconditions: `pnpm --filter web lint` and `pnpm --filter web build`
pass. Expected standing warnings: Vite `onnxruntime-web` eval and large-chunk
warnings.

## 1. Project Backup Round-Trip

Goal: export produces a valid `.zip`, validation passes, import works in both
`new` and `merge` modes, count checks match, and Scratchpad + Corkboard
planning data plus the exploratory World Canvas survive the round-trip.

Procedure:

1. Seed a project with mixed data (scenes, World Bible entries, characters
   and sheets, compendium/settlement data), a non-trivial Scratchpad note, and
   two Corkboard cards with plot points and explicit scene links. In Planning → World Canvas, enter a
   Core Idea, bring at least two lenses into focus, route two distinct sketches
   from one lens to different destinations, add explicit Source Note/World
   Bible links, collapse one populated lens, and add three Open Threads with
   mixed Open/Settled/Set aside statuses.
2. `Projects` → `Export Backup` → keep `Plain backup (.zip)` → confirm
   `<project>-backup-YYYY-MM-DD.zip` downloads → `Validate Backup`
   passes integrity and supported-version checks. A fixture whose
   `schemaVersion` is newer than the app supports must fail before preview or
   import with an instruction to update the app.
3. In the same browser, import as `Create New Project`. The preview notes
   that the source project is already in this browser and that importing
   makes an independent copy (slice 3.24b). Apply it: a new project is created
   and selected. Open the source project and confirm nothing in it changed;
   edit a scene in the copy and confirm the source scene does not change.
   Feedback
   includes `Count check passed.`
4. Import again as `Merge Into Existing Project`: review conflict summary,
   apply, confirm merge feedback and count check (or explicit mismatch
   details).
5. Spot-check after import: World Bible categories/entries, scenes open,
   Scratchpad content and formatting present, Corkboard card count/order and
   per-card title/summary/status/plot-points and exact scene-link ids intact, World Canvas Core Idea,
   opened/collapsed lens state, every sketch, Open Thread, destination link,
   active composer, and status byte-for-byte intact. Reopen the collapsed lens
   and each prior sketch and confirm its exact text and destinations remain;
   then confirm characters and sheets are editable,
   compendium data persists, autosave
   still works after a small post-import edit. Confirm Canvas content did not
   create World Bible records, accepted facts, or indexed context.
6. Unfinished mechanics draft (slice 3.23c). In a project with no mechanics
   yet, open a World Bible character, choose `Add mechanics`, and type a
   value name and starting value without confirming. Reload, and confirm the
   form comes back with both values. Export and import as a new project, open
   the same character there, and confirm the form returns with the same
   values. Cancel it, reload, and confirm it stays closed.
7. Encrypted backup (slice 5.14). `Export Backup` → `Encrypted backup
   (.sagabackup)`: a short or mismatched passphrase is refused inline, and the
   recovery warning is visible. Export, and confirm
   `<project>-backup-YYYY-MM-DD.sagabackup` downloads and that opening it in a
   text editor shows no project text. `Validate Backup` with it asks for the
   passphrase; a wrong one shows `That passphrase does not open this backup`
   and keeps the dialog open; the right one passes. `Import Backup` → Cancel
   at the passphrase reads nothing; import again with the passphrase, apply
   as `Create New Project`, and repeat the step 5 spot-checks on the copy.
   Repeat on a second computer if one is available.
8. Maps (slice 4.79). On the Locations page, create a region map and a city
   map that sits on it, add a unit conversion, and put two places on the
   maps from their records. Export, import as `Create New Project`, and in
   the copy confirm both maps, the city map's point on the region map, the
   conversion, and each place's **On maps** values are intact, and that
   **Distance to** gives the same figure and source as in the original.
   Map surface (slice 4.80): before exporting, **Open** the region map,
   import an image, and pin a place on it; in the copy confirm the image
   shows with the pin in the same spot. Give the city map a hex grid (slice
   4.81) and confirm the copy keeps it and **Distance to** still counts hexes.
9. Scene snapshots (slice 4.95). Before exporting, take a named snapshot of a
   scene, edit the scene, and restore the snapshot. In the copy, open that
   scene's **Snapshots**: the named snapshot and the automatic "before a
   restore" one are listed with the same times and text, and **Restore** on
   the automatic one brings back the edited text.
10. Draft milestones (slice 4.96). Before exporting, save a draft milestone.
   In the copy, **Drafts** lists it with the same scene and word counts, and
   the whole draft shows the text as it was.
11. Passage alternatives (slice 4.97). Before exporting, rewrite a paragraph
   beside the original and choose **Save as alternative**. In the copy, the scene's
   **Snapshots** lists it under **Passage alternatives**, and **Open beside
   original** opens it beside that paragraph.
11a. Record images (slice 4.100). Before exporting, add two images to a
   character and make the second the portrait. In the copy, the character
   list shows that portrait, and the record's **Images** lists both at the
   same sizes, with the second marked **Portrait**.

12. Backup reminder (slice 4.93). After step 2 the project card says
    `Last backup: today`. In a project with writing and no backup for longer
    than the Settings → Backups threshold, Projects and the top of Workspace
    show the reminder; **Remind me later** hides it for a day across reloads,
    and **Back up now** opens the export dialog and clears it. The copy
    imported in step 3 shows the backup's date, not `Never backed up`.
13. Scheduled backups (slice 4.94, desktop). Settings → Backups → **Choose
    folder…** a synced folder, set **Back up** to **Once a day** and copies
    to 3. Within a few seconds the status says a project was backed up and
    `<folder>/<project>/` holds a `-backup-<date-time>.zip`; import it as a
    new project and the count check passes. **Back up changed projects now**
    without edits says `unchanged`. A protected project is listed as
    skipped. Switch to **When SagaSpine closes**, edit a scene, quit: a new
    file appears and no more than 3 are kept. Rename the folder and reopen
    Settings: it says backups are paused.

Failure signals: validation failure, unexpectedly empty sections, count
mismatch on an unchanged new-project import, runtime errors, truncated
Scratchpad, Corkboard cards missing plot points, order, or scene links, changed/missing
World Canvas content, any Canvas-only idea appearing as canon or indexed
context, missing or changed scene snapshots, missing record images or portraits, or an unfinished mechanics draft missing after reload or import, or
returning after Cancel, or an encrypted backup that opens with a wrong
passphrase, shows readable project text, or reads anything before unlocking.

## 1a. World Canvas Planning IA and Guided Focus

Goal: confirm both brainstorming tools are discoverable without presenting
exploratory Canvas content as World Bible canon.

1. At desktop width and at 780px, open More → Planning. Confirm Corkboard and
   World Canvas are both reachable and keyboard focusable.
2. Open World Canvas. Confirm the page explains the Canvas/Corkboard distinction,
   shows Core Idea, and offers seven closed lenses with a strong question and a
   uniquely announced Bring into focus control.
3. Bring Inhabitants and societies into focus. Expand its optional guidance,
   confirm examples cover populations and unequal social relationships, enter
   a first sketch, route it to an Open Thread, and explicitly add another
   sketch. Route that sketch to a Source Note and a suitable World Bible record.
4. Cancel one route and simulate or observe one failed route; confirm neither
   clears the composer. Collapse, reload, reopen the lens, and verify both
   sketches, exact text, active selection, and destinations. Confirm save
   announcements remain audible.
5. Add question- and statement-form Open Threads, mark one Settled and one Set
   aside, and confirm both remain in reopenable history without an age warning.
   Confirm Worth a Look is absent; incomplete records remain in World Bible
   review and unresolved candidates remain in Canon Review.
6. Keep Core Idea as a Source Note, open it, then edit Core Idea and confirm the
   note remains the original snapshot. Confirm a repeated click cannot create a
   duplicate; delete the note, verify the stale link is visible, and unlink it.
7. Open World Bible. Confirm World Canvas is absent from its category rail.
   From Core Idea and a suitable sketch, propose a canon anchor and confirm the
   normal World Bible form opens with an author-selected category and prefilled
   name; saving still requires author action, preserves the backlink, and writes
   no accepted fact.
8. On a guide-marked blank project and a guide-marked sample/mature project,
   confirm onboarding links to `/world-canvas` and accurately explains starting
   before drafting or returning later. It must not claim to read chapter prose.
9. In Reference Palette, confirm Pinned references begins with only deliberately
   linked material. Expand Suggested references and verify every item states a
   deterministic rule; confirm a custom-category record appears under Browse
   other project references rather than an invented lens. Pin one World Bible
   record and one Source Note, reload, open both originals, then unpin and reload.
   Rename and delete a source and confirm the live name or visibly stale target
   appears. Repeat at 780px and confirm no mechanics-only suggestion appears in
   a general-fiction project.
10. With no provider configured, expand Craft-guided coaching on Core Idea and
    confirm all four actions are unavailable with an actionable Settings link.
    Configure a hosted provider and check both light and dark themes: the
    disclosure must name the focused Canvas text, selected reference
    names/titles, and craft excerpts, and must say that Source Note text and
    manuscript prose are excluded. Select one accepted-canon reference and one
    Source Note, request clearer wording, and confirm project references are
    listed separately from craft citations. Verify the existing text does not
    change while the proposal is pending or after Dismiss; request again and
    Confirm action to apply it. Start another request, press Stop, and confirm
    no proposal or Canvas write occurs.

## 1b. Local Model Server (slice 4.67)

Automated tests stub the server; run this against a real one before relying on
a server the author names (KoboldCPP, LM Studio, or `llama-server`), in both
the desktop app and the browser build.

1. Start the server with a model loaded. In Settings → AI Settings choose
   `Local server (OpenAI-compatible)`, enter its address (KoboldCPP
   `http://localhost:5001/v1`, LM Studio `http://localhost:1234/v1`, llama.cpp
   `http://localhost:8080/v1`), and press `Test connection`. Expect success
   and, where the server lists models, `Use <model>` buttons. In the browser
   build a CORS refusal shows as "Could not reach…"; LM Studio needs CORS
   turned on.
2. Talk to a character in the Character Lab. The dialog says "Runs on your
   local model server. Nothing leaves this computer." and the reply streams.
   A thinking model's reasoning shows while it runs and is not kept.
3. Stop the server and send again: the error names the local model server.
   Enter a non-loopback address: Settings and the lab say it is blocked.
4. Structured replies (slice 4.68): run Canvas brainstorm, Canvas coaching,
   and Create from description once each. Each request carries
   `response_format: json_schema` (visible in the server log), and the result
   appears as a proposal, not an "unreadable reply" error. A server that
   refuses the schema still answers on a second, unconstrained request.
5. Reply length (slice 4.75): ask the Character Lab or the assistant for a
   long reply (over 2,048 tokens, or a thinking model on a hard question).
   KoboldCPP and `llama-server` report their context size, so each request
   carries a `max_tokens` of the room the prompt leaves (visible in the server
   log) and the reply finishes instead of stopping at 2,048 tokens. Load a
   model with a small context (for example 2,048) and ask about a long scene:
   the app says the request is too long for the local model and sends
   nothing. On a server that reports no size (LM Studio), set Advanced →
   Maximum reply length and check the request carries it.

## 1c. Character Card Import (slice 4.69)

Automated tests build synthetic cards; run this with a real card before
relying on a source the author names. SillyTavern's bundled
`default/content/default_Seraphina.png` (V2 and V3 chunks plus a four-entry
lorebook) is a good first sample; do not add third-party cards to the repo.

1. World Bible → Characters → **Import a character card**, choose the PNG.
   The preview shows the card's name, where the description and the other
   fields go, that chat instructions are not imported, the card's picture
   with its size (kept as the portrait, slice 4.100b), a
   note about `{{user}}` if the card uses it, and one checkbox per lorebook
   entry (switched-off entries start unticked). Nothing is saved yet.
2. Confirm. The character appears marked Needs completion, with `{{char}}`
   replaced by its name; Source Notes hold `Character card: <name>` and one
   note per kept lorebook entry. No facts are accepted. The record's
   **Images** holds the card's picture as its **Portrait**.
3. Import the same card again: the dialog asks whether to add the card to
   the existing character or create a separate one. Adding leaves the
   character unchanged and adds a second card note.
4. Choose a non-card PNG, a text file, and a JSON file with no name: each is
   refused with a plain reason and nothing is written.
5. Cards from another platform (for example HiWaifu) are in scope only if it
   exports this format; try its export here before promising support.

## 1d. Character Card Export (slice 4.70)

1. Open a character with accepted facts, an alias, and a pending proposal;
   Writing aids → **Export character card**. `<Name>.card.json` downloads.
2. The file has `"spec": "chara_card_v2"`; the description shows the
   character's fields, "Also known as", and accepted facts; personality lists
   the traits; Notes are in creator notes. The pending proposal and Source
   Notes are not in the file.
3. Import the file in SillyTavern (Characters → Import) and check that the
   name, description, and personality appear. Not checked yet.
4. Give the character a portrait under **Images** (slice 4.100b). Writing
   aids now offers **Export character card (PNG)** and **Export as JSON**;
   the PNG is the portrait, and importing it back here (or in SillyTavern,
   not checked yet) reads the same card.

## 1d2. Manuscript Format DOCX (slice 4.101)

1. In a project with two chapter cards that link scenes, Workspace → Scenes
   → **Export DOCX**, tick **Manuscript format**, fill in the author name,
   contact, and short title, and export. Paragraphs is hidden while it is on.
2. Open the file in Word and in LibreOffice. Page 1: contact block top left,
   "about N words" top right, title and byline centered, no header. From
   page 2 the header reads `Surname / SHORT TITLE / 2`. Each chapter starts
   on a new page, about a third of the way down, under its card's title;
   scenes in a chapter are separated by a centered `#`; no scene titles.
   Text is double spaced and every paragraph is indented. Pages (macOS)
   drops the space above a chapter heading; check that Word and LibreOffice
   keep it.
3. In Word, change the Normal style's font: the whole manuscript follows.
4. Export again: the form is filled in as you left it.

## 1e. Context Budget and Linked Records (slice 4.71)

1. On a small local model (for example a 2,048- or 4,096-token context),
   open the Character Lab for a character with many accepted facts. Under
   Grounded in, "Left out to fit the model’s context" names the model's size
   and, behind Show, what was left out; identity, occupation, membership, and
   relationship facts stay before traits. Send: the reply arrives and is not
   refused for length.
2. With a large or hosted model, nothing is left out.
3. Settings → **Include linked World Bible records**. Reopen the lab: records
   linked to the character, or named in its accepted facts, appear as
   "linked World Bible record" lines; a record named by nobody does not.
4. Ask the assistant a question with long Source Notes on a small model: the
   reply shows "Left out to fit the model’s context" with the notes left out.
5. (4.72) Each Grounded in line shows "~N tokens", and "Prompt: about N
   tokens of the model’s M" totals instructions, conversation, and project
   context with the room left for the reply. Compare the total with the
   prompt tokens the server reports: on KoboldCPP 1.123.1 the estimate ran
   1.2–1.6× high on English and JSON and about even on accented or CJK text.

## 1f. Alternative Replies (slice 4.73)

1. Character Lab → Talk: send a message, then **Another version**. A second
   reply arrives; ‹ › step between them ("Version 2 of 2"). Step back to the
   first and send the next message: the conversation continues from the
   version shown, the version controls leave the earlier reply, and Save to
   Scratchpad contains only that version.
2. Assistant: ask for something creative, then **Another version**. Step to
   the one you prefer and use Preview scene revision: the preview shows that
   version. Reload: only the version shown is in the conversation.
3. With a hosted provider at its daily limit, Another version is refused
   with the budget message and the reply shown is unchanged.

## 1g. Rolling Character Lab Summaries (slice 4.74)

1. Use a local model with a small context (4,096 tokens, for example) and
   talk to a character until the replies are long: after a few turns the lab
   says the conversation fills about N% of the model's context and offers
   **Summarize earlier turns**. (Turns are only offered once there are more
   than the two most recent.)
2. Summarize: an editable box appears, labeled "Summary of the earlier
   conversation · N turns · not canon"; the covered turns are marked
   Summarized, and the prompt total drops. Send another message: the server's
   prompt contains the summary, not the summarized turns.
3. Edit the summary ("edited" appears) and send: the edited wording is what
   the model gets. Remove summary: the next message sends every turn again.
4. Save to Scratchpad: the turns are saved; the summary is not. Nothing new
   appears in the World Bible.

## 1h. Project Vault Protection (slice 5.15)

Goal: prove that passphrase protection covers every live app-owned project
record and persistent derivative in the packaged desktop app, while stating
the limits of at-rest encryption honestly.

1. In a packaged app, create or load a project with a distinctive phrase in
   a scene, an assistant conversation and System history. In a
   mechanics-enabled project, add a zone-affinity profile whose name and
   biome key are also distinctive.
2. Projects → **Protect with Passphrase**. Confirm the dialog says the
   passphrase cannot be recovered, an existing project's old storage
   fragments may remain until reclaimed, and protection is not secure
   deletion. A short or mismatched passphrase and a missing recovery
   acknowledgment must be refused inline.
3. Protect the project. While it remains unlocked, confirm its scene and
   project tools still work. Set `E2E_APP=packaged` in the current shell, then
   run the packaged planted-phrase check: `pnpm --filter desktop exec
   playwright test e2e/project-vault.e2e.ts`. It must find none of the planted text in live
   IndexedDB records, derived databases, `localStorage`, or `sessionStorage`.
   The closed-profile scan may report remnants only in Chromium's reclaimable
   IndexedDB, Local Storage or Session Storage pages; a hit anywhere else is a
   failure.
4. Choose **Lock Project**. Only its locked label is visible; no name,
   preview, scene text, search result or notification is shown. A wrong
   passphrase is refused and the right one opens the intact project.
5. Restart the packaged app and confirm the project is locked again. Open it,
   change its passphrase, restart, and confirm the old passphrase fails while
   the new one opens it.
6. Export from the protected project. **Encrypted backup (.sagabackup)** is
   selected by default; the dialog states that a plain export is not
   protected. Complete the encrypted-backup checks in procedure 1 step 7.
7. Remove protection: a wrong passphrase changes nothing; the right one
   restores ordinary local records. Restart and confirm the project opens
   normally and **Protect with Passphrase** is offered again.

Failure signals: planted text in any live persistent store after protection;
a profile-scan hit outside the named reclaimable browser-storage pages; a
locked preview or notification revealing project text; a locked write;
restart opening without the passphrase; either passphrase working after a
change; unprotected backup defaults; data loss after unlock or removal; or
copy that implies protection securely erases prior unencrypted writes.

## 1i. Custom AI Actions (slice 5.19)

1. In a project with **AI coaching** and **AI prose** on and a working
   provider, open **Settings → AI Settings → AI actions**. The five presets
   are listed and switched off. Turn on **Tighten** and **Check against
   canon**.
2. In Workspace, select a sentence and right-click: **Tighten** and **Check
   against canon** follow **Ask AI about this**; the other presets do not
   appear. Right-clicking a character name opens the stat menu, which lists
   no actions.
3. Choose **Tighten**: progress with Stop appears above the editor, then the
   **Replace selected scene text** preview. **Dismiss**: the scene is
   unchanged. Run it again and **Confirm**: the selection is replaced in one
   undoable step and shown as AI text.
4. Run **Tighten**, type in the scene before confirming, then **Confirm**:
   the preview refuses and the scene keeps your typing.
5. Choose **Check against canon** on a passage that names a World Bible
   record with accepted facts: a reading view opens with the report, and the
   scene is unchanged.
6. Turn **AI prose** off: **Tighten** disappears from the menu and from the
   AI actions list; **Check against canon** stays. Turn it back on.
7. Edit **Tighten**, delete **Vary sentence rhythm**, and choose **Install
   Presets**: only **Vary sentence rhythm** comes back, and your edit to
   **Tighten** is kept.
8. **Export Tool Pack**, delete an action, then **Import Tool Pack** and
   choose **Append**: the exported actions come back alongside the current
   ones. Nothing in the World Bible, canon, or story state changed.

## 2. Review Completion (Import → Workspace Review → World Bible Queue)

Goal: verify the writing-first review flow from imported manuscript text
through World Bible completion — import, deferred review hydration,
unknown-entity resolution, alias linking, queue behavior, completion counts,
and reload safety.

Automated lower layer: the continuity review regression corpus at
`apps/web/src/fixtures/continuityCorpus.ts` (harness
`services/consistency/continuityCorpus.ts`, test
`continuityCorpus.test.tsx`) runs the real deterministic extraction,
validation, and contradiction code over short excerpts of the trust-dogfood
chapters and the sample project, with the answer-key plants (A1, A2, A4,
hazards, B1–B5, C1) as expected findings and the fixed false-positive shapes
as expected absences. When a manual smoke finds a new false positive or
miss, add it there as a case (or a `knownGap`) so it stays fixed.

Reload safety now includes the project review itself: after **Run project
review**, reload and reopen the Review drawer; the items and "Last run" time
must be restored, and editing a reviewed scene must mark its items "Scene
changed since review" until the next run.

Fixture texts and expected matching behavior (Kaelor/Glass Harbor/Ember
Archive; Kael/Kaelor alias chain; Mira Voss/Lantern-Mira/Iron Warrens
full-name/hyphenated-alias cases) are preserved in
`docs/archive/review-completion-smoke-test.md`; `smoke-review-sample.md` at
the repo root holds a ready-made regression fixture.

Procedure:

1. **Import** a short `.txt`/`.md` with repeated unknown proper nouns into
   Workspace (`balanced` mode). Scene is created, titled from the file name,
   readable, and stays saved even with unresolved unknowns.
2. **Deferred review**: header badge reflects unresolved count; passive idle
   review does not open the large review panel; clicking an underline opens a
   popover offering create / ignore / `Always ignore` / link-to-existing, with
   options labeled by category (`Character`, `Location`, `Item`) and linked
   legacy capability + World Bible pairs shown once.
3. **Alias linking** stays in the workspace: alias connects to the canonical
   record, no auto-navigation to World Bible, no forced review-queue mode;
   after refresh the alias (including possessives) resolves as known lore.
4. **Create a record** from review: record is created, marked for later
   completion; resolver notice can deep-link into World Bible but doesn't
   force it.
5. **Finish in World Bible Review Queue**: queue item opens into the editor,
   `Needs completion` clears on save, alias follow-up clears intentionally
   (`Mark reviewed` or save in queue mode), record leaves the queue, nav badge
   decreases, and the large queue panel appears only in Review Queue mode.
6. **Reload safety**: completed records don't reappear as `Needs completion`;
   alias and project-scoped `Always ignore` state persist across reload.
7. **Workspace return**: open a later scene → visit World Bible → return;
   the same scene stays selected.

Failure signals: duplicate/conflicting signals between surfaces, queue items
clearing in one surface but not another, badge/queue count mismatch, alias
linking forcing navigation, generic `World` labels, duplicate rows for linked
legacy capability/World Bible pairs, reload resurrecting completed or ignored
work.

## 3. Character Canon Unification

Goal: verify character canon and the coherent character detail experience live
in `World Bible > Characters`, with no separate character destination.

Procedure:

1. **Intake**: mention a new short name (e.g. `Garcia`) in a scene, run
   review, choose the `Characters` category — create action reads
   `Add to World Bible Characters`; prompt clears without forced navigation.
2. **Canonical rename**: in World Bible, rename `Garcia` →
   `Garcia de Terra`; `Garcia` is preserved as an alias; after marking
   reviewed and returning, `Garcia` highlights as known canon and the scene
   selection is preserved.
3. **Alias linking**: existing-record selector uses category labels, shows
   one option for linked legacy capability/World Bible pairs, links in place
   without navigation.
4. **Sectioned detail**: a new character shows only `Canon` until it is saved.
   A saved character exposes `Canon`, `Notes`, `Continuity`, and `Writing
   aids`; mechanics-enabled projects also expose `Mechanics`, while general
   fiction never does. Switching sections preserves unsaved form values and
   remains keyboard-operable at desktop and narrow breakpoints.
5. **Capability handoff**: World Bible character detail owns name, alias, lore,
   dialogue-style assignment, and single-character export. `Mechanics`
   exposes `Add sheet` or the attached `/sheets` state handoff only when
   project mode enables mechanics. Batch package transfer is a utility under
   `More`; `/characters` is compatibility-only and redirects to World Bible.
6. **Regression checks**: short-name/full-name pairs produce overlap
   suggestions with simple resolution (alias / keep separate / open
   existing); unlinked legacy capability records don't suppress unknown-name
   review; natural prose around known canon (`It's Garcia deTerra`,
   `Detective Garcia deTerra`, sentence-start words) does not fragment into
   stray review highlights — treat new false positives as annotation-policy
   work, not regex patching.

Focused automated coverage: `lore-review-matching.cy.ts`,
`post-merge-smoke.cy.ts`, `project-mode-guardrails.cy.ts`, plus unit suites for
`WorldBibleCharacterSections`, `reviewQueue`, `textMatcher`, and
`worldBibleCanonicalization`.

### Character identity journey suite (J1–J6)

All corresponding Character identity slices have landed. Run these journeys
as part of the active trust dogfood checkpoint; failures now describe current
regressions or trust findings and belong in the A–G run log.

1. **J1 — General fiction, new character.** In a general-fiction project,
   type a new character name in a scene, capture it from review, and accept it
   into a character-kind World Bible category. Confirm one World Bible
   character exists; no sheet, secondary character form, stat, or resource surface
   interrupts intake; the known-lore underline opens that record in one
   interaction; and its description is editable in exactly one place.
2. **J2 — LitRPG, add mechanics.** In a rules-enabled project, choose `Add
   sheet` from World Bible character detail. Confirm no name entry is required,
   exactly one sheet is linked by the character entity ID, its displayed name
   comes from canon, scene mutations replay in continuity surfaces, and a
   canonical rename updates every surface without re-linking.
3. **J3 — Legacy project migration.** Open a pre-character-link fixture.
   Confirm an automatic backup precedes migration; the report classifies every
   tools, sheet, and World Bible record exactly once; totals reconcile with the
   stores; tools-only, sheet-only, and ambiguous records enter the World Bible
   resolution queue; available actions are link, create canon, and keep
   separate; unresolved records are never presented as canon; and no source
   records disappear.
4. **J4 — Dialogue style capability.** From World Bible character detail,
   assign and then remove a dialogue style. Confirm the operation creates no
   second identity, exposes no independent descriptive editor, and neither
   removing the style nor deleting an attached sheet alters the World Bible
   record, facts, aliases, or lore links.
5. **J5 — Backup round-trip.** Export a snapshot v2 project containing a
   renamed character, aliases, facts, an extension, a sheet, and accepted state
   events; wipe local project data; import it; and compare counts, explicit
   links, and replay at each scene. Then import snapshot v1 and character
   package v1 fixtures and confirm legacy content is preserved and classified,
   with unresolved identities routed to review rather than silently merged.
6. **J6 — Trust fixture (`Tam`).** Import
   `fixtures/trust-dogfood/character-identity/legacy-tam-tools-only.v1.json`
   with no World Bible Tam identity. Confirm `Tam` is not underlined as known
   lore, its unconfirmed Hollow Court note is absent from assistant grounding,
   and it appears in the identity resolution queue.
   Resolve it once by linking to existing canon and once, in a fresh fixture,
   by explicitly creating canon; after either author action, confirm all
   surfaces resolve the same entity ID and no duplicate identity remains.

Journey failure signals: any name-based link that changes after rename;
automatic canon creation; an ambiguous silent merge; more than one sheet for
one project/entity; accepted ledger events rewritten during migration;
unresolved records treated as lore or grounding; missing aliases or links
after backup; or pre/post-migration replay differences.

### Trust-dogfood fixture mapping

Start from the run sheet at the top of `fixtures/trust-dogfood/README.md`;
in a dev build, Projects → **Dogfood tools (dev only) → Load trust-dogfood
fixture** seeds the chapters, Source Notes, and ruleset with no canon so the
run begins at review. Then execute the concrete five-pass script in that
file under **Character identity addendum — J1–J6**, and record its G1–G6 checks against
`fixtures/trust-dogfood/answer-key.md`. J3 uses
`character-identity/legacy-identity-matrix.v1.json`; J6 uses
`character-identity/legacy-tam-tools-only.v1.json` twice so both explicit
resolution branches are exercised.

Automation supplies the repeatable lower layer: `lore-review-matching` and
`project-mode-guardrails` cover J1 review and mode gating;
`post-merge-smoke` covers J2/J4 capability routing;
`characterIdentityDogfoodFixtures.test.ts`, identity-resolution tests, and
`projectSchemaMigrations.test.ts` cover J3/J6 classification, conservation,
and backup invariants; snapshot/package services plus the backup Cypress flow
cover J5. Automation does not replace recording the manual G1–G6 outcomes.

## 4. Mechanics First-Use Journey

Goal: verify that a LitRPG or rules-enabled author can go from one saved World
Bible character and no ruleset to one useful tracked value, one linked sheet,
and one scene-scoped change without learning the advanced system model. This
is the manual acceptance authority for roadmap 4.15; run it at desktop and at
the narrow/mobile breakpoint.

1. **Mode boundary.** Open a general-fiction project and a LitRPG project
   without ruleset data. General fiction shows no mechanics prompt, missing
   setup warning, or completion badge. The LitRPG character's Mechanics
   section explains that tracking is optional and offers one clear `Add
   mechanics` action. Standalone Rules, Sheets, and Mechanics destinations do
   not compete inside this first decision.
2. **One-value setup.** Choose `Add mechanics`. The basic flow remains in the
   character context and explains `Stat` versus `Resource` in author language.
   Create either one stat or one resource with a name and useful default. The
   flow does not require another world/project name, the unused definition
   kind, a template, min/max, regeneration, formula, effect, runtime,
   progression, compendium, settlement, import, or export choice.
3. **Atomic attach and return.** Confirm once. A minimal ruleset and exactly
   one sheet are persisted through the existing deterministic services; the
   sheet uses the World Bible entity ID and canonical name. The UI returns to
   that character's Mechanics section, displays the value, and reports
   success. It never opens Character Tools, asks for the name again, or shows
   an `already has a sheet` warning after successful creation. Reload and a
   canonical rename preserve the attachment.
4. **Scene-scoped change.** Create or open a manuscript scene and choose
   `Record a scene change` from the active scene context or the character.
   Character, sheet, and scene are preselected. Choose the tracked value, use
   plain-language `Change by` or `Set to`, and verify the before/after preview.
   No event is written before explicit confirmation; cancel leaves replay
   unchanged.
5. **Continuity result.** Confirm the change. The existing event ledger
   records a stable actor ID, scene ID/order/revision evidence, and accepted
   command; deterministic validation and replay still pass. Author-facing
   confirmation avoids `mutation`, `ledger`, internal definition IDs,
   timestamps, hashes, and `invalidate`. The new value appears in the
   character's Continuity and Mechanics sections and can return to its source
   scene.
6. **Advanced disclosure.** Explicitly open advanced rules, sheet/state, and
   mechanics controls. Existing definition types and limits, templates,
   level/XP, runtime effects, inventory/equipment/statuses, history repair,
   compendium, progression, recipes, milestones, zones, settlement,
   import/export, and parent-memory tools remain available and editable. They
   are absent from the untouched basic path and do not make the project appear
   incomplete.
7. **Desktop and narrow behavior.** At both breakpoints the setup order,
   labels, defaults, success state, and persisted result are equivalent.
   Keyboard focus follows the active step, validation is announced inline,
   primary/cancel actions remain visible, controls do not overflow or hide
   behind mobile navigation, and an interrupted flow resumes at the same
   character and incomplete step. Back/Escape never commits an unconfirmed
   operation.

Failure signals: a mandatory second world name; both stat and resource being
required; any route through Character Tools in the basic path; duplicate
sheet warnings after success; manual re-selection of known character/sheet/
scene context; advanced terminology or controls before disclosure; direct
writes without author confirmation; general-fiction mechanics pressure;
desktop/narrow behavior or persistence diverging.

## 5. Prose-Proximate Item and State Authoring

Goal: verify that acquisition and consumption prose can create an editable,
author-confirmed item/state proposal without leaving Workspace or collapsing
World Bible canon, reusable mechanics, and manuscript-time state into one
record. This is the manual acceptance authority for roadmap 4.16; run it at
desktop and at the narrow/mobile breakpoint.

1. **First acquisition, state only.** In a rules-enabled project with a
   canon-linked Bill sheet, write `Bill found a health potion.` Select or
   invoke the contextual action on that prose. Confirm Bill, the active scene,
   evidence span, cursor position, item name, quantity `1`, and inventory-add
   outcome are prefilled. Accept with reusable World Bible item creation off.
   Replay shows one Health Potion in inventory; no World Bible or Compendium
   record was created and Workspace never navigated away.
2. **First acquisition, reusable item.** Repeat in a fresh scene/project and
   enable `Save as a reusable world item`. Edit the proposed canonical name
   before confirmation. Confirm once; exactly one World Bible item and one
   accepted acquisition event are written with a stable reusable-item link.
   A later canonical rename updates the resolved inventory label, preserves
   the relationship, and creates no duplicate.
3. **First consumption and remembered effect.** With Health as a tracked
   resource and one Health Potion in inventory, write `Bill drank a health
   potion.` Open the prose action. With no approved consumable definition,
   choose Health, `Change by`, `+25`, and `Remember this effect`. Verify the
   combined preview shows inventory `1 → 0` and the clamped/validated Health
   before/after value. Confirm once; exactly one reusable effect definition
   and one accepted scene event containing the consumption and Health change
   are written.
4. **Repeated consumption.** Add another Health Potion through an accepted
   event, then write a later consumption. Confirm the exact linked approved
   effect is prefilled but editable. Cancel once and verify no destination
   changes; reopen and confirm, then verify the event replays once and the
   reusable definition is neither duplicated nor silently rewritten.
5. **Missing inventory.** With zero Health Potions in replayed inventory,
   invoke the consumption proposal. Verify the app offers `Add one and
   consume it`, `Consume without inventory tracking`, and cancel. Exercise
   each author branch in a fresh baseline. No branch invents a prior hidden
   acquisition; cancel writes nothing.
6. **Ambiguity and generic-item containment.** Seed two possible reusable
   Potion matches and verify the proposal requires an explicit choice or a
   new/separate item; it never name-merges. Then write `Bill found a rope.`
   Confirm state-only inventory tracking is the default and no World Bible or
   Compendium clutter is created unless explicitly requested.
7. **Trust and stale-source behavior.** Edit the source sentence after a
   proposal is prepared and verify it becomes stale or refreshes before
   confirmation. Edit it after acceptance and verify the existing ledger
   invalidation/review path preserves audit history. Detection alone, review
   refresh, Escape/Back, and dismissal never write canon, mechanics, or
   state. General-fiction projects receive no mechanics pressure.
8. **Desktop, narrow, and keyboard behavior.** At both breakpoints the
   proposal stays visibly anchored to the writing task, preserves the same
   defaults and results, traps/restores focus, announces validation and
   success, keeps confirm/cancel visible, and does not overflow behind mobile
   navigation. The complete basic path is keyboard operable.
9. **General Fiction, no sheet (4.27b).** In a General Fiction project with
   a World Bible character Sera and no sheet, write `Sera picked up the brass
   key.` Use `Record item/state` on the selection: Sera is preselected and
   `Add at selection` records the item. In the Context drawer's `Scene` view,
   Sera's card shows `Place and items at this moment` (no stats or
   resources) and `Record change here`. That dialog offers only place and
   item changes; record `Set location` → `Highmoor`. Write `Sera drank the
   tonic.` and record the use: the dialog says Sera has no character sheet
   and records only the item being used up, with no effect fields. Open Sera
   in the World Bible → `Continuity`: `After the latest scene` shows Highmoor
   and the items she still holds.

Failure signals: navigation away from Workspace for the basic path; automatic
World Bible or Compendium creation; inferred genre-standard effect values;
silent ambiguous matching; display-name-only links that break after rename;
partial writes after validation failure; consumption of absent inventory with
no explicit author choice; duplicate definitions/events; cancellation or
stale prose writing data; different desktop/narrow results; or a General
Fiction character without a sheet being offered stats, resources, or
consumable effects.
