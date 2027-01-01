/*
 * In-app help (Slice 5.8). Plain author-facing text, one entry per topic.
 * `**Label**` marks an on-screen name and renders bold; `code` marks a file
 * or folder name. Every statement here must match what the app does today;
 * when a workflow changes, update its topic in the same change.
 */

import {PORTABLE_FORMAT_TOPIC} from './portableFormatTopic';

export type HelpBlock =
  | {kind: 'paragraph'; text: string}
  | {kind: 'list'; items: string[]}
  | {kind: 'steps'; items: string[]};

export interface HelpTopic {
  id: string;
  title: string;
  /** One line shown in the topic list. */
  summary: string;
  /** Words that should find this topic in the help filter. */
  keywords: string[];
  blocks: HelpBlock[];
  /** Screens this topic is about. */
  links: Array<{label: string; to: string}>;
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    summary: 'Create a project and start writing.',
    keywords: ['new', 'project', 'sample', 'scene', 'palette', 'shortcut', 'start', 'focus', 'distraction', 'typewriter', 'scrolling', 'zoom', 'interface size', 'font size'],
    blocks: [
      {
        kind: 'steps',
        items: [
          'Open **Projects** and fill in **Create New Project**. Choose **General Fiction** for a story without game systems, or **LitRPG** for stat blocks and system notifications. You can change this later in **Settings → Project Mode**.',
          'Open the project. It goes straight to **Workspace**, where you write. Use **+ New Scene** in the scenes drawer to add scenes. Your writing saves automatically.',
          'Keep writing. SagaSpine notices names and places as you go and suggests them for your World Bible, without interrupting you.'
        ]
      },
      {
        kind: 'paragraph',
        text: 'To look around first, choose **Explore a sample project** on the Projects page. It is a complete small story you can change or delete.'
      },
      {
        kind: 'paragraph',
        text: 'Press **Cmd+K** (macOS) or **Ctrl+K** (Windows and Linux) anywhere to open the command palette and jump to any screen. Screens not shown in the side rail are under **More**.'
      },
      {
        kind: 'paragraph',
        text: 'In the desktop app, misspelled words are underlined as you write. Right-click one for suggestions, or **Add to dictionary** to keep the word for every project. Names in your World Bible are never underlined. **Settings → Reading & Editor** lists the words you added and has **Check spelling** to turn it off.'
      },
      {
        kind: 'paragraph',
        text: 'If everything in the desktop app looks too large or too small, set **Interface size** in **Settings → Reading & Editor**. **Zoom In**, **Zoom Out**, and **Actual Size** in the View menu change the same setting. **Font Size** changes only the manuscript and most reading text.'
      },
      {
        kind: 'paragraph',
        text: '**Focus mode** hides everything in Workspace but the scene and a word count. Use the **Focus mode** button under the editor, the command palette, or **Cmd/Ctrl+Shift+F**; press **Escape** or **Leave focus mode** to come back. Writing still saves and is still reviewed. **Settings → Reading & Editor** can start Workspace in focus mode, and turn on **Typewriter scrolling**, which keeps the line you are typing a third of the way down the editor.'
      }
    ],
    links: [
      {label: 'Projects', to: '/projects'},
      {label: 'Workspace', to: '/workspace'}
    ]
  },
  {
    id: 'canon-model',
    title: 'World Bible, Source Notes, and canon',
    summary: 'Where your story facts live, and what counts as canon.',
    keywords: ['world bible', 'source notes', 'lore', 'canon', 'facts', 'records', 'categories', 'alias', 'corkboard', 'outline', 'world canvas', 'places', 'locations', 'connections', 'inside', 'distance', 'where is everyone', 'path', 'movement', 'maps', 'scale', 'units', 'conversion'],
    blocks: [
      {
        kind: 'paragraph',
        text: 'SagaSpine keeps a clear line between what is true in your story (canon) and material you are still working from.'
      },
      {
        kind: 'list',
        items: [
          '**World Bible** is the home of canon: characters, places, items, factions, and any categories you add. Each record has fields, aliases (other names it goes by), and accepted facts. Use **Manage Categories** to add categories or fields.',
          '**Places** (Location records) have a **Place** section: choose the place it is **Inside** (a tavern inside a district inside a city, to any depth), and add **Connections** to other places with a kind such as road or river, one-way if needed, and an optional distance and travel times. A connection shows on both places.',
          '**Maps and distances** on the **Locations** page holds your maps. Each map has its own distance unit (miles, leagues, squares) and a scale, and can sit at a point on a larger map (a city map on the region map). **Open** a map to import its image (PNG, JPEG, WebP, or GIF up to 10 MB) and pin places on it: choose a place, then click the map, or use **Pin at centre** and move the selected pin with the arrow keys (Enter saves). Pick a scene to see who is where on the map, show a character\'s path, and **Export image** to save the pinned map as a PNG. You can also put a place on a map with numbers in the **On maps** part of its record; a place with no point uses the point of the place it is inside. **Distance to** in a place record shows how far another place is and where the figure comes from: a distance you wrote on a connection, a route adding up connections, or a straight line on a shared map. For dungeon and tactical maps, give a map a **Grid** of squares or hexes: distance on it is counted in cells (a diagonal step is one square), and the grid is drawn over the map image. Add **Unit conversions** (1 league = 3 miles) so routes can add up legs in different units; without one, figures in different units are shown side by side.',
          'The **Locations** category also shows **Where is everyone**: who is at which place at the end of a chosen scene, and a character\'s **Path** over a range of scenes. Project review warns when a character moves between places that no connection or route links with no travel in the prose, and when a recorded position names no place record.',
          '**Source Notes** hold reference material: research, outlines, old drafts, imported documents. A Source Note is never canon by itself. **Extract Candidates** pulls possible records and facts out of a saved note for you to review.',
          '**Corkboard** and **World Canvas** are for planning and brainstorming. Nothing there becomes canon unless you add it to the World Bible. On the Corkboard, **Import Outline** turns an outline you have already written into chapter cards and beats. **When** on a card or beat says when it happens in the story, in your own words. The board stays in the order you tell the story, so flashbacks are fine. Cards and beats can also link to World Bible records and carry your own tags, such as a subplot or a clue: use **Filter** above the chapter list to see only the cards with a character, a place, a viewpoint, or a tag. **Grid** shows every chapter against your characters, places, or tags, so you can see where each one runs through the story. **Story Days** groups chapters and beats by when they happen, in your order, beside the order you tell them; it can suggest days from each card\'s **When**. A card shows the words in its linked scenes, and you can give it a **Word target**.'
        ]
      },
      {
        kind: 'paragraph',
        text: 'A fact becomes canon only when you accept it. The assistant, imports, and extraction can suggest records and facts, but they wait for your decision.'
      }
    ],
    links: [
      {label: 'World Bible', to: '/world-bible'},
      {label: 'Source Notes', to: '/lore'}
    ]
  },
  {
    id: 'review',
    title: 'Reviewing suggestions',
    summary: 'Underlined names, the Review drawer, and Canon Review.',
    keywords: ['review', 'underline', 'highlight', 'ignore', 'always ignore', 'add to world', 'canon review', 'conflict', 'duplicate', 'extraction'],
    blocks: [
      {
        kind: 'paragraph',
        text: 'Suggestions never block writing. You can deal with them whenever you like, or not at all.'
      },
      {
        kind: 'list',
        items: [
          '**In the editor:** a name SagaSpine doesn’t know yet is underlined. Click it to add it to the World Bible (**Add to World**, or **Create record** in LitRPG projects), **Ignore** it for now, or **Always ignore** it in this project. Names already in your World Bible are highlighted too; click one to see its record.',
          '**Did you mean…?** When an unknown name is spelled almost like a World Bible name, review asks. **Change to** corrects every use in the open scene, and Undo puts it back; **Keep as an alias** saves the spelling on the record. If it really is a different name, add it or choose **Always ignore**.',
          '**From a selection:** select any text and choose **Add to World** to create a record or link the text to an existing one.',
          '**The Review drawer:** the review badge in the Workspace header opens a list of everything waiting, split into **Current document** and **Other documents**. Choosing an item jumps to it in the scene.',
          '**Source Note extraction:** after **Extract Candidates**, the **Extraction Review** lists possible records and facts. Accept the ones you want; nothing else changes.',
          '**Canon Review** (under **More**) collects likely duplicates and conflicting facts. For each one, choose **Accept New**, **Alias To Existing** (it’s another name for a record you have), **Keep Separate**, **Reject**, or **Defer**.'
        ]
      }
    ],
    links: [
      {label: 'Workspace', to: '/workspace'},
      {label: 'Canon Review', to: '/canon-decisions'}
    ]
  },
  {
    id: 'importing',
    title: 'Importing your writing',
    summary: 'Bring in scenes, World Bible documents, and notes.',
    keywords: ['import', 'docx', 'word', 'markdown', 'pages', 'obsidian', 'folder', 'strict', 'balanced', 'lenient', 'dossier'],
    blocks: [
      {
        kind: 'list',
        items: [
          '**Scenes:** in Workspace, open the scenes drawer and choose **Import**. Plain text, Markdown, HTML, and Word (.docx) files work, and Pages files usually do (if one doesn’t, export it from Pages as Word). Old Word .doc files don’t. Each file becomes a scene.',
          '**Import mode** sets how imported scenes are checked: **Strict** flags unknown names as issues, **Balanced** shows them as softer warnings, and **Lenient** skips the check. **Skip consistency suggestions for this import** does the same for one batch. Set the defaults in **Settings → Workspace Import Defaults**.',
          '**World Bible documents:** in World Bible, import a Markdown or Word document about a character or place. You choose where each heading goes before anything is saved, and drafts are saved only when you choose **Import selected**.',
          '**Source Notes:** use **Import File** or **Import Dossier** on the Source Notes screen.',
          '**A folder of Markdown notes** (from Obsidian, for example): use **Portable data → Import Markdown Folder**. You decide, file by file, what becomes a Source Note or a World Bible draft.'
        ]
      },
      {
        kind: 'paragraph',
        text: 'Imported scenes are saved first and reviewed afterwards, so review never holds up an import. **Retry failed files only** tries again just the files that didn’t import.'
      }
    ],
    links: [
      {label: 'Workspace', to: '/workspace'},
      {label: 'World Bible', to: '/world-bible'},
      {label: 'Portable data', to: '/portable-data'}
    ]
  },
  {
    id: 'backup-export',
    title: 'Backups and exports',
    summary: 'Keep a full copy of a project, or take your work elsewhere.',
    keywords: ['backup', 'export', 'restore', 'zip', 'sagabackup', 'docx', 'epub', 'markdown', 'csv', 'portable', 'encrypted', 'snapshot', 'version', 'history', 'automatic', 'schedule', 'folder', 'dropbox', 'icloud', 'onedrive'],
    blocks: [
      {
        kind: 'paragraph',
        text: 'Every project can leave SagaSpine in full, and in formats other tools can read.'
      },
      {
        kind: 'list',
        items: [
          '**Full backup:** on the Projects page, choose **Export Backup** on a project. A **Plain backup (.zip)** can be read by anyone who has the file. An **Encrypted backup (.sagabackup)** needs its passphrase to open; SagaSpine never stores that passphrase and cannot recover it. Each project card shows when it was last backed up, and a reminder with **Back up now** appears on Projects and in Workspace when a project with writing in it has gone a week without one. **Remind me later** hides it for a day; **Settings → Backups** changes the week or turns reminders off. In the desktop app, **Settings → Backups → Automatic backups** saves each changed project into a folder you choose (pick one iCloud Drive, Dropbox, or OneDrive syncs), once a day or when SagaSpine closes, keeping the newest copies you ask for. Projects protected with a passphrase are skipped; back those up by hand.',
          '**Restore:** open **Backup and import tools** on the Projects page. **Import Backup** shows a preview, then creates a new project or merges into an existing one. **Validate Backup** checks a file without importing it.',
          '**Your manuscript:** in Workspace, the scenes drawer has **Export MD**, **Export DOCX**, and **Export EPUB**.',
          '**Scene snapshots:** in Workspace, **Take snapshot** (or Cmd/Ctrl+Shift+S) saves a copy of the open scene, and **Snapshots** lists them to compare with the current text, restore, or copy. Restoring first saves the current text as a snapshot. Snapshots are also taken automatically before an AI revision is applied and on a scene’s first edit each day. **Rewrite beside original** (right-click a selection) opens an editable copy of a passage beside it: **Use rewrite** replaces it (Undo brings it back), and **Save as alternative** saves the rewrite under **Passage alternatives** in Snapshots and leaves the scene unchanged; **Use this version** there puts it in place of the passage later (Undo brings the original back). **Drafts** (scene drawer) saves a draft milestone of every scene at once, opens one to read or export the manuscript as it was, and lists deleted scenes so you can restore them. They go into full backups.',
          '**World Bible and Source Notes as plain files:** **Portable data → Export Markdown + CSV** makes a ZIP with one Markdown file per record and per Source Note, and one spreadsheet per category. It isn’t a backup and can’t restore a project.'
        ]
      },
      {
        kind: 'paragraph',
        text: 'Make a backup before big changes, and keep copies somewhere other than this computer.'
      }
    ],
    links: [
      {label: 'Projects', to: '/projects'},
      {label: 'Portable data', to: '/portable-data'}
    ]
  },
  {
    id: 'ai-setup',
    title: 'Setting up AI',
    summary: 'Connect a hosted provider or a model on your computer.',
    keywords: ['ai', 'assistant', 'api key', 'claude', 'anthropic', 'openai', 'gemini', 'ollama', 'lm studio', 'koboldcpp', 'llama.cpp', 'local', 'budget', 'consultations', 'test connection', 'ask', 'coaching', 'prose', 'switch', 'turn off ai', 'without ai', 'prompt tools', 'ai actions', 'tighten', 'right-click', 'tool pack'],
    blocks: [
      {
        kind: 'paragraph',
        text: 'AI is optional and off until you turn it on, separately for each project. Writing, the World Bible, review, and backups all work without it.'
      },
      {
        kind: 'list',
        items: [
          '**AI coaching** is AI that reads and responds and never puts text into your manuscript: the assistant chat and its prompt tools, the writing coach, Ask your project, canon checks and canon decision advice, continuity questions, World Canvas brainstorming and coaching, talking to a character, Character from a description, and AI actions that write a note.',
          '**AI prose** is model-written text for your manuscript: **Preview scene revision**, **Draft this scene**, **Character scene**, and AI actions that rewrite a selection. Every insert is previewed first and marked as AI text.',
          'The two switches are independent. Turn on coaching alone to get feedback with no AI-written prose, or prose alone to ask for revisions without the coaching tools. A switch that is off hides everything it covers, and the app refuses to send its requests.'
        ]
      },
      {
        kind: 'steps',
        items: [
          'Open **Settings → AI Settings** and turn on **AI coaching**, **AI prose**, or both, at the top.',
          'Choose a **Provider**: Anthropic (Claude), OpenAI, or Gemini with your own API key, or a model on your computer through **Ollama** or a local model server (LM Studio, KoboldCPP, llama.cpp).',
          'For a hosted provider, paste your API key and save it. Saved keys are encrypted by your operating system and never shown again.',
          'Choose **Test connection** to check that it works.'
        ]
      },
      {
        kind: 'list',
        items: [
          '**Daily budget:** hosted requests count against **Max consultations per day**, a per-project limit that stops runaway use. When you reach it, you can add more for today right where you are, or change the limit in Settings. Each button that uses AI shows the cost and what is left. Local models don’t use the budget.',
          '**The assistant in Workspace** can brainstorm with AI coaching and write revisions with AI prose. It never changes your scene by itself: replacing or adding text opens a preview of the current and proposed text, and nothing changes until you confirm. With coaching on, you can also save a reply as a Source Note.',
          '**Ask your project** (under **More**) answers questions about your story. When it recognizes a factual question, it answers from your saved records and scenes, or says it can’t confirm the answer, instead of letting a model guess.'
        ]
      },
      {
        kind: 'paragraph',
        text: 'Settings has two kinds of custom AI tools. **Prompt Tools** are standing instructions for the AI chat, such as a voice or role. Tick them in the AI panel; they apply to every message. **AI actions** are one-click tasks for selected text. Right-click a selection to run one. Rewrites wait for your confirmation.'
      },
      {
        kind: 'list',
        items: [
          '**A prompt tool:** **Blunt Beta Reader**, “Respond as a beta reader who reads a lot of LitRPG. Be direct. Point out confusion and slow spots before praising anything.” Ticked in the AI panel, it shapes every chat answer until you untick it.',
          '**A rewrite action:** **Tighten**, “Cut filler words and redundant phrases. Keep the meaning, voice and tense. Don’t add anything new.” Select some text, right-click, and choose **Tighten**: a preview shows the tighter text, and the scene changes only when you choose **Confirm**.',
          '**A note action:** **Check against canon**, “List anything in this passage that contradicts accepted facts, citing each fact.” Select, right-click, and choose **Check against canon**: you get a short report, and the text is unchanged.',
          '**A grammar check:** **Check grammar** lists clear errors in the selected text, each with a correction and the reason. You make the changes yourself. It can miss errors or flag something you meant.',
          'Each action sends the selected text, and, if you tick them, the current scene and the World Bible records the selection names. The examples come installed but switched off; turn them on, edit them, or delete them under **AI actions**, and **Install Presets** brings back any you deleted. Rewrite actions need **AI prose** and note actions need **AI coaching**. **Export Tool Pack** saves your prompt tools and AI actions in one file.'
        ]
      }
    ],
    links: [
      {label: 'Settings', to: '/settings'},
      {label: 'Ask your project', to: '/ask'}
    ]
  },
  {
    id: 'privacy',
    title: 'Where your data goes',
    summary: 'What stays on this computer, and exactly when anything leaves it.',
    keywords: ['privacy', 'data', 'local', 'telemetry', 'training', 'passphrase', 'protect', 'lock', 'encrypt', 'network', 'offline', 'updates', 'ollama cloud', 'search model'],
    blocks: [
      {
        kind: 'list',
        items: [
          '**Your projects are stored on this computer.** SagaSpine has no account and no server of its own, so it never receives your writing and never uses it to train anything.',
          '**No telemetry.** SagaSpine doesn’t report usage or send crash reports. **Settings → Diagnostics** keeps a short local error log that you can copy if you want to report a problem; it leaves out your text and keys.',
          '**Protect with Passphrase** on the Projects page encrypts a project’s data on this computer and asks for the passphrase after a restart or **Lock project**. It doesn’t hide a project while it is unlocked, doesn’t encrypt plain exports, and can’t erase copies written before you protected it.'
        ]
      },
      {
        kind: 'paragraph',
        text: 'Text leaves this computer only in these cases:'
      },
      {
        kind: 'list',
        items: [
          '**Nothing, while AI is off.** Each project starts with **AI coaching** and **AI prose** off (**Settings → AI Settings**). With both off, no text is sent to any model.',
          '**Hosted AI, when you ask.** When you use the assistant or another AI action with Anthropic, OpenAI, or Gemini, the text that request needs is sent to that provider under its own terms. This happens only when you start the request, never in the background.',
          '**Local AI stays here.** Ollama or a local model server at an address on this computer keeps everything on this computer. Ollama cloud models and remote addresses are blocked, and the app tells you when a route isn’t verified as local.',
          '**Files you export.** Backups and exports go where you save them.'
        ]
      },
      {
        kind: 'paragraph',
        text: 'The only other network contact is the update check, and it carries no project text. The app asks once whether to check for updates automatically, and never checks before you answer. A check asks GitHub whether a newer version exists. Change this in **Settings → Updates**.'
      },
      {
        kind: 'paragraph',
        text: 'The search model SagaSpine uses to find related passages ships with the app and runs on this computer, so it never needs a download.'
      }
    ],
    links: [
      {label: 'Projects', to: '/projects'},
      {label: 'Settings', to: '/settings'}
    ]
  },
  PORTABLE_FORMAT_TOPIC
];
