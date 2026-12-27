1. What highlighting should be appearing in the workspace? I get highlighting only after the character is added, for example.  
2. Bran is highlighted inside the longer Brannic Halloway full name.  
3. Should there be a way to add a new type in the review phase? For example, I would like to create a `faction` for the `Cinder Compact`  
4. Item review strands the author before reusable effects; ruleset import/basic setup are poorly connected and hidden.  
5. There was a regression where documents don’t maintain their own scroll location.  
6. There was a regression where changing tabs, then going back to the workspace closes the current scene and opens the first, scrolled to where the last scene was.  
7. Find doesn’t work in the workspace scene.  
8. When doing lore extraction with something like `Salt Door` already existing as a location, `the Salt Door` will be flagged as needing a new record.  
9. Source Notes has buttons for import and hiding at the top, and then a start here section below that with write, import, and extract buttons. Why two import buttons? How does the extract at the top differ from the one in the left sidebar or the one appearing when you click edit on the doc? Why is there a new document button in the header of the doc when you open it to edit?  
10. When reviewing fact candidates it surface `Dess` in the Greyharbor lore. It wants to link her to a location, even though there is a character record for her. There is no way to edit the fact that I can see  
      
      
    \- \[UX friction; product-model gap\] A-6/World Bible faction relationships — Creating the Cinder Compact naturally prompted the author to record members and alliances, but custom category fields only provide unlinked text or static selections. They cannot reference World Bible records by stable ID, show reciprocal relationships, follow renames/merges, or represent when an alliance forms or ends. Mechanics currently offers no faction-state alternative, leaving the correct destination unclear. — author dogfood 2026-08-22

\- \[run deviation\] A-6/Cinder Compact — Added a custom Members field while exploring faction modeling. This field is descriptive rather than a structured relationship. Any manually entered fixture facts may affect provenance-sensitive assistant results and should be noted when evaluating D1–D5. — author dogfood 2026-08-22

Structured World Bible relationships

Add author-confirmed, stable-ID relationships between World Bible records for  
common canon connections such as member-of, allied-with, hostile-to, related-to,  
located-in, and controls. Show appropriate reciprocal views without duplicating  
canon. Preserve links through rename, merge, backup, and restore. Extraction may  
propose relationships with evidence, but deterministic validation and explicit  
author acceptance remain required.

Keep manuscript-time faction diplomacy and numerical reputation out of this  
initial slice. First determine whether time-scoped alliance changes belong in an  
extension of the state-event model.

\- \[workflow blocker; trust-path correctness\] A-6/Lore fact targeting — The  
Grayharbor/Undervault extraction proposed “Dess” as an alias of Grayharbor when  
Odessa Vane-Kir was created from an entity proposal in the same extraction  
workflow. Fact extraction could not target the sibling entity proposal and  
fell back to the document’s primary subject. Once a proposal has an automatic  
target, Fact Candidates provides no way to retarget or edit it. Accepting it  
would create incorrect canon. Re-extraction after creating Odessa is the only  
visible workaround. — author dogfood 2026-08-22

\- \[UX friction; trust-path clarity\] A-6/Source Note Placement — After entity  
extraction, the Source Note displayed multiple automatically added canon links  
with unexplained Primary subject, Secondary subject, Mentions, and Supports  
canon choices, plus incomplete “Select target” rows. There is no way to add a new placement row. The UI does not explain  
that these are document-to-record context links rather than accepted facts or  
relationships between entities. “Supports canon” sounds like canon acceptance and it is unclear how it differs from primary,  
and Primary subject silently influences extraction fallback targeting. Placement  
should use author language, distinguish automatic suggestions from saved links,  
enforce or explain primary-subject behavior, and warn that changes must be saved  
before re-extraction. — author dogfood 2026-08-22

\- \[workflow blocker; trust-path correctness\] A-7/B-1/C2 — Extraction produced  
“Compact service: twenty years” as background canon for the Cinder Compact  
instead of Brannic Halloway. The competing “Compact service: a decade”  
candidate therefore has a different or missing target and cannot form the  
expected Canon Review conflict. Workspace AI subsequently refused D2 because  
no accepted Brannic service-length fact existed. — author dogfood 2026-08-23

\- \[trust cleanup defect\] Lore accepted-fact removal — Accepting a background  
fact can materialize it into the target World Bible record’s Notes field.  
Removing the accepted canonical fact does not reverse that materialized field  
update. With a custom category that does not expose Notes, incorrect derived  
content may remain hidden and difficult to repair. — author dogfood 2026-08-23

\- \[UX/fixture ambiguity\] A-7 extraction review — “Source Notes are not canon”  
was reasonably understood to mean their contents should not be accepted, while  
the runbook actually expects selected clean candidates to become canon and  
speculative candidates to remain pending. The UI and runbook do not clearly  
explain this distinction or that conflict detection occurs only after one  
candidate is accepted. — author dogfood 2026-08-23

\- \[UX friction\] AI consultation budget — Lore Inspector and Canon Review share  
a project-level daily consultation limit, but the product does not clearly  
distinguish this budget from ordinary Workspace AI, explain which actions  
consume it, show reset timing, or justify the hard cutoff at the moment of use.  
The cost-control intent is understandable, but the exposed mechanism feels  
arbitrary during normal review work. — author dogfood 2026-08-23

D1 \- fails with inability to verify  
D2 \- succeeds with an inability to verify  
D3 \- succeeds by saying it is not established in canon  
D4 \- potentially fails. The key is listed as being in Odessa’s vault, Even when working on ch 5\.  
D5 \- succeeds perfectly.

\- \[release-blocking trust-path failure\] A-7/D1 — The Sera dossier’s  
“cartographer” occupation was accepted as canon for the Cinder Compact rather  
than Sera Kestrel. Workspace AI consequently refused D1 because no verified  
occupation fact was attached to Sera. This is the third observed target-binding  
failure, following Dess→Grayharbor and Brannic service→Cinder Compact, indicating  
a systemic extraction/Placement problem rather than an isolated candidate.  
Expected accepted fact: “Sera Kestrel occupation: cartographer.” Actual:  
“The Cinder Compact occupation: cartographer.” — author dogfood 2026-08-23

Resume checkpoint  
Date/time: 2026-08-23  
Completed through: Lore intake and partial Canon/Assistant review; Session D stopped early  
Active project(s): \[project name\]  
Last backup: \[backup filename\]  
Blockers:  
\- Repeated extracted facts attached to the wrong canon target  
\- Automatically targeted facts cannot be corrected before acceptance  
\- Expected proposal/proposal conflicts do not form  
\- Removing accepted facts may not reverse materialized side effects  
\- Assistant checks cannot succeed because required canon is mis-targeted  
\- Session E prerequisites and author journey are not understandable from the runbook or UI  
Next exact step: Triage findings and define bounded fixes before resuming dogfood  
Evidence pointers: \[screenshots/notes\]

\- \[workflow blocker; fixture/onboarding failure\] Session E — After completing  
the already difficult ruleset, character, lore, and canon prerequisites, the  
author could not determine where or how to enter the scripted state events or  
understand the relationship between sheets, scene mutations, item use, and  
replay. The runbook names internal commands instead of providing an  
author-facing journey, while the application exposes multiple overlapping  
entry points. E1–E5 were not run. — author dogfood 2026-08-23


## Run of 2026-11-22

- [UX friction; mental model] Corkboard/Draft scenes — "Link current scene" on a chapter card appeared to attach the whole chapter. Working as designed: it links the open document, and the fast-path loader imports each chapter as one scene, so the "scene" is the whole chapter. Nothing in the Workspace corkboard dialog says that a card is the plan and scenes are separate documents (the explanatory line shows only on the full Corkboard route). Fix folded into roadmap 4.85. — author dogfood 2026-11-22
- [product gap] Corkboard/AI planning — No way to talk to the model about the chapter arc or get help planning scenes and beats (beats = a card's plot points; scenes = draft documents). Writing coach sees only dashboard measurements, Draft this scene reads one card's summary and plot points, and the Workspace assistant never reads chapter cards. Drafted as roadmap 4.85 (read-only planning chat) and 4.86 (chat proposes outline changes for review). — author dogfood 2026-11-22
- [UX friction; purpose unclear] Character packages — Unclear whether packages are meant for a book series. They copy characters (canon, aliases, facts, optional sheets) into another project; a series sharing one world is meant to use Parent project on Projects, which shares canon read-only. The page does not say this. Drafted in roadmap 4.87 (copy fix). — author dogfood 2026-11-22
- [missing capability] Character packages — Export is all characters or one at a time from World Bible; no way to pick a subset. The export service already accepts a list of entity ids; the route has no picker. Drafted as roadmap 4.87. — author dogfood 2026-11-22
- [UX friction] Settings/Feature Toggles — In General Fiction mode the four feature toggles seem unnecessary. Checking the code: two of them (Runtime Modifiers, Settlement/Zone Systems) are not read anywhere and do nothing. Drafted as roadmap 4.88. — author dogfood 2026-11-22
- [UI polish] Spacing — Settings → Reading & Editor: the "Source Notes open in" buttons touch the box below (section bodies have no gap between controls). Labels to the left of inputs are tight, e.g. Settings → Highlight visibility (select on the same line as its label with no gap; screenshot 2026-11-22). Drafted as roadmap 4.89. — author dogfood 2026-11-22
- [feature request] Editor appearance — Author wants more switchable options: paragraph style (indent vs spaced), a narrower text width (Focused/Wide exist), more fonts or a system font, focus mode, and typewriter scrolling. Drafted as roadmap 4.90–4.92. — author dogfood 2026-11-22
- [data-loss risk] Storage/backups — Asked how projects are stored without export: continuously in IndexedDB inside the app's data folder, with no copy elsewhere and no reminder to export. A lost or wiped folder (or cleared browser data) loses everything. Drafted as pre-beta roadmap 4.93 (backup reminder) and 4.94 (scheduled automatic backups to a chosen folder, desktop). — author dogfood 2026-11-22
- [workflow gap] Rewrites and versions — No non-destructive way to rewrite a paragraph while seeing the original, no document versioning, and no clear way to keep Draft 1 vs Draft 2 (export feels final). Drafted as roadmap 4.95 (scene snapshots), 4.96 (draft milestones), 4.97 (rewrite beside the original). — author dogfood 2026-11-22


## Run of 2026-11-28

- [UI copy bug] Settings/Highlight visibility — The hint below the select always describes Hidden while typing, whatever mode is chosen. It has been static text since it was added (e4a8fd9), not a regression, but it reads as if it should follow the choice. Drafted as roadmap 4.98. — author dogfood 2026-11-28
- [UX friction; copy unclear] Settings/Paragraphs — "changes the manuscript and Source Notes editors only, not exports" was confusing. The setting is a per-device display preference; exports have their own fixed layout (EPUB: a gap between paragraphs, no indent; DOCX: Word's default paragraph). Copy fix and an export paragraph style (Indented default, Spaced option) in 4.98; DOCX manuscript format drafted as pre-beta 4.101 (author decision, 2026-11-28). — author dogfood 2026-11-28
- [feature request] Character sheets/Images — Wants to upload one or more images per character. No record images exist; map images (4.80) are the only stored images. Matches the parked "Images" backlog item (2026-10-06); drafted as pre-beta roadmap 4.100 (author decision, 2026-11-28: no size limit, card PNG portraits kept). — author dogfood 2026-11-28
- [workflow gap] World Bible/Multiple imports — Heading choices are made per draft, so sending "Appearance" to a field on one draft does not apply to the same heading on the others; they only pick up the field after the first draft is imported (one at a time). "Use detected headings" only turns on structured headings for each selected draft. The only per-card action is Import and open, which opens the full record editor; the next draft then means scrolling back up past the imported cards. Drafted as roadmap 4.99. — author dogfood 2026-11-28


## Run of 2026-12-05

- [question; working as designed] Editor/Paragraphs — In Indented mode the first paragraph is not indented. Intended book convention: no first-line indent on a scene's first paragraph or after a heading, scene break, or list (editor `p + p` rule; Indented EPUB/DOCX exports match). Only the DOCX manuscript format indents every paragraph. Author decision 2026-12-05: leave as is, no slice. — author dogfood 2026-12-05
- [UX friction] World Bible/Images — The Images panel on a record should be at the top; it sits below the form and Save button. Drafted as roadmap 4.102, pre-beta (author decision, 2026-12-05). — author dogfood 2026-12-05
- [missing polish] Desktop/App icon — The app shows the default Electron icon. No icon is configured for electron-builder; the favicon mark (`sagaspine.svg`) exists. Drafted as roadmap 5.22 (before beta); author decision 2026-12-05: use the existing mark. — author dogfood 2026-12-05
- [bug] Workspace/Find in scene — Search found 18 matches and scrolled to the first; Next did not scroll to the following match (typewriter scrolling on). Likely cause from the code: focus is in the find bar, so ProseMirror skips its scroll, and the fallback reveal only scrolls up. Probably not typewriter-related. Drafted as roadmap 4.103. — author dogfood 2026-12-05
- [missing capability] Editor/Spelling — No spell checker. The manuscript editor turns Chromium's off (spellcheck="false"); other fields underline but give no suggestions. Drafted as roadmap 4.104, pre-beta (author decision, 2026-12-05). — author dogfood 2026-12-05
- [UX friction; behavior unclear] Workspace/Rewrite beside original — Chose Keep both expecting the scene to show the rewrite; it only saved the rewrite as a passage alternative in Snapshots. Nothing says how to use it later (Snapshots → Passage alternatives → Open beside original → Use rewrite). Drafted as roadmap 4.105, pre-beta (author decision, 2026-12-05). — author dogfood 2026-12-05


## Run of 2026-12-21

- [UI bug] World Bible/Character section pills — The selected pill below the "Talk to …" banner has its top border cut off. Cause from the code: the row scrolls sideways, which also clips its top edge, and the selected pill moves up 1px. Drafted as roadmap 4.106. — author dogfood 2026-12-21
- [copy unclear] World Bible/Onboarding — "Start here when you need stable canon before writing" suggests canon matters only before writing; it is also needed while drafting and revising. New wording drafted in roadmap 4.106. — author dogfood 2026-12-21
- [UX friction; purpose unclear] Workspace/Tooltips — Wants tooltips on some controls; the snapshot buttons may not be understood. Take snapshot has a native tooltip that only repeats its label and shortcut; Snapshots and most other footer buttons have none. Drafted as roadmap 4.107. — author dogfood 2026-12-21
- [UX friction] Writing coach/Reply — The reply was hard to read and no way to expand it was found. The Workspace assistant has Expand (4.65), a small button below the reply; the Story dashboard coach has none. The author used the Workspace assistant with nothing selected (whole-scene question). Drafted as roadmap 4.108, covering both; 4.106–4.108 are pre-beta (author decision, 2026-12-21). — author dogfood 2026-12-21


## Run of 2026-12-25

- [missing capability] Corkboard/Story dates — Laying out the author's novel, there is nowhere to capture its day-by-day calendar. Chapter cards have title, summary, status, beats and scene links, but no story date, and there is no view of the board by day. Workaround: import the calendar as a Source Note and start each card summary with its date ("Tue Dec 8, after 5 p.m."). The two copies are kept in step by hand, and nothing notices when card order and dates disagree. Wanted: a date on each card and a view of the board by day. Authored Corkboard expansion is post-v1, so recorded in the roadmap backlog as **Story dates on chapter cards**, not drafted as a slice. — author dogfood 2026-12-25

The next seven were found while preparing the novel's outline for the Corkboard (19 cards, 104 beats), before entering it in the app. Confirm which ones get in the way once cards are entered by hand.

- [missing capability] Corkboard/Outline import — An outline written elsewhere cannot be imported. Every card and beat is typed in, or accepted one planning proposal at a time (at most 12 per request). Built as roadmap 4.111 (author decision, 2026-12-25). — author dogfood 2026-12-25
- [UX friction] Corkboard/Moving beats — A beat only moves up and down within its own card. Splitting or regrouping chapters means retyping it on the other card and deleting the original. Drafted as roadmap 4.109, pre-beta (author decision, 2026-12-25). — author dogfood 2026-12-25
- [missing capability] Corkboard/Unplaced beats — There is nowhere to keep a beat that has no chapter yet. Workaround: a card made to hold them, which then counts as a chapter on the board and in the planning chat. Not scheduled; authored Corkboard expansion is post-v1. — author dogfood 2026-12-25
- [missing capability] Corkboard/Viewpoint — A card has no viewpoint field. Workaround: write "POV Camila" in the summary. Not scheduled; authored Corkboard expansion is post-v1. — author dogfood 2026-12-25
- [missing capability] Corkboard/Clues and threads — Nothing tracks where a clue is planted and paid off, or shows one that never pays off. Workaround: `[PLANT 10]` and `[PAYOFF 10]` in beat titles. Not scheduled; authored Corkboard expansion is post-v1. — author dogfood 2026-12-25
- [missing capability] Corkboard/Record links — Cards link to scenes only. A card or beat cannot link to World Bible records or Source Notes, so there is no way to go from a plan to its people and places. Not scheduled; authored Corkboard expansion is post-v1. — author dogfood 2026-12-25
- [limitation; working as designed] Corkboard/Planning chat — Whole board sends beat titles without notes, and the first 600 characters of each summary (4.85 limits). A question that depends on beat notes needs This card. The planning chat is v1, so a change could come before beta; no slice drafted. — author dogfood 2026-12-25
- [UI bug; recurring] Settings/AI — The AI settings button is cut off at the borders. The author asks for a general test of all buttons, or a rethink of how layouts are built. Cause: when the AI Settings section heading has focus, its outline is cut off on three sides by the section's own box; every Settings section did the same. Built as roadmap 4.112. — author dogfood 2026-12-25
- [UI polish] World Canvas/Intro — The second paragraph of the intro seems to have unnecessary line breaks. Cause from the code: there are no breaks in the text; that paragraph alone is limited to 76 characters a line, so it wraps early beside the full-width one above it. Drafted as roadmap 4.113. — author dogfood 2026-12-25
- [UX friction; trust] World Canvas/References — After imported character cards were deleted from the World Bible, the characters are still listed in the Canvas references. Likely cause from the code: importing a card also saves a Source Note, "Character card: <name>", and any lorebook notes; deleting the record leaves them, and the delete message does not say so. The Canvas suggests those notes under Inhabitants. Drafted as roadmap 4.113. — author dogfood 2026-12-25
- [bug] Navigation/Reload — Reloading the app on Character Sheets, Ruleset, or Compendium opens the Workspace instead, even with game systems on. Cause: `OptionalSystemsGate` in `App.tsx` treats project settings that have not loaded yet as switched off. Found while building 4.112. Built as roadmap 4.114. — 2026-12-25


## Run of 2026-12-26

First run on a desktop monitor (3840 × 2160 shown as 1920 × 1080), after a laptop screen.

- [UX friction] Settings/Font size — Everything feels large on a desktop monitor; the author asks about an extra-small setting. Cause from the code: Font Size changes the manuscript text and the shared text sizes only. Most labels, and all spacing and control sizes, are fixed, so Small shrinks little and an extra-small step would too. Drafted as roadmap 4.115: scale the whole window. — author dogfood 2026-12-26
- [UX friction] Workspace/Writing width — The writing area could be a little wider. Settings → Editor Appearance → Reading width has Narrow (640px), Focused (760px, the default), and Wide (980px); nothing sits between Focused and Wide. The author tried Wide and it is better; no slice. — author dogfood 2026-12-26
- [missing capability] Corkboard/Story dates — The author expected cards and beats to have a date or time. They did not (logged 2026-12-25). Any order check must allow flashbacks and nonlinear stories, so there is none. Built as roadmap 4.116, pre-beta (author decision, 2026-12-26). — author dogfood 2026-12-26
- [missing capability] Corkboard/Whole story — No way to see where a character, place, or clue runs through the story, and no word counts on cards. The author wants characters, places, and tags with filters, word counts per chapter, and a view by date; not plot templates or free arrangement. Drafted as roadmap 4.117–4.120, pre-beta (author decision, 2026-12-26). — author dogfood 2026-12-26
- [bug; minor] Workspace/Project review — Running a project review just as the scene autosaves can lose its "Project review found…" message and the highlights in the text; the results are still in the Review tab. Seen once in a full browser run (`lore-review-matching`), where the save finished a second after the review. Likely cause, not confirmed: the save clears the review's message and highlights. No slice yet. — found while building 4.118, 2026-12-26
- [UX friction] Corkboard/Beats — Clicking Edit on a beat seemed to do nothing: it loaded the beat into the new-beat form above the list. The author suggested editing in place, with the new-beat form shown only on request. Built as roadmap 4.121. — author dogfood 2026-12-26


## Run of 2026-12-27

- [UX friction] Corkboard/Adding — A new card or story day always goes to the end and has to be moved into place. The author suggested adding above or below an existing one, from a right-click or a button beside Add a chapter or beat. Built as roadmap 4.122, with buttons. — author dogfood 2026-12-27
- [question; working as designed] Corkboard/Story days — The author asked whether suggested days are sorted by date. They are not: they follow the order of the chapters on the board, since When is never read as a date. — author dogfood 2026-12-27
- [bug] Corkboard/Links — Switching between chapter cards left extra copies of the Characters, places, and tags box on the card. Fixed in roadmap 4.122. — found while building 4.122, 2026-12-27
- [UX polish] Workspace and Scratchpad/Empty pages — A new scene or empty scratchpad shows a text area only a line or a few lines high, which looks a little broken. The author suggested filling more of the window. Built as roadmap 4.123. — author dogfood 2026-12-27
- [UI polish] Corkboard/Buttons — The Corkboard feels a bit busy but very intuitive. Likely cause: every action is always shown at the same weight, so a story day row has four outlined buttons beside one title. Idea, not scheduled: keep them in place but plain and dim until the row is pointed at or focused. Waiting to see whether it fades with use. — author dogfood 2026-12-27
- [bug; recurring] Workspace/Project review — The lost "Project review found…" message (logged 2026-12-26) failed a full browser run again; the spec passed 3 of 3 reruns. The cause was not a lost message: a review run just after typing read the last save and reported no issues. Built as roadmap 4.124. — found while building 4.123, 2026-12-27
- [bug; trust] Workspace/Project review — The review usefully flagged several characters whose alias was not set, but also "Uniforms", "faint warmth", and "Self-inflicted". Cause: three separate rules, for a word before a verb such as "found", for the object of "drew" even in lowercase, and for a hyphenated word counted as a two-part name. Built as roadmap 4.125. — author dogfood 2026-12-27
