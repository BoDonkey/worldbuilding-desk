# Building and Running SagaSpine

SagaSpine ships as a desktop app. `apps/desktop` is the Electron shell (main
process, preload bridge, key vault, updater, scheduled backups). The screens
and everything else the author uses live in `apps/web`; the desktop build
packs `apps/web/dist` in as its renderer. Running `apps/web` in a plain
browser is a development and test harness, not a supported product (see
"Supported targets" in `docs/architecture-review.md`).

## Setup

Node (via nvm) and pnpm 10 (`corepack enable`), then from the repo root:

```bash
pnpm install
```

In a VS Code terminal, run `unset ELECTRON_RUN_AS_NODE` first, or Electron
starts as plain Node and exits.

## Run the desktop app

```bash
pnpm build:web          # apps/web/dist
pnpm build:desktop      # apps/desktop/dist (TypeScript only)
pnpm start:desktop      # opens Electron on the built renderer
```

## Develop with hot reload

Two terminals:

```bash
pnpm dev:web                                   # Vite on http://localhost:5173
pnpm build:desktop && pnpm start:desktop:dev   # Electron loads :5173
```

Renderer edits reload in place. Changes under `apps/desktop/src` need
`pnpm build:desktop` (or `pnpm --filter desktop dev` for watch mode) and an
app restart.

## Build installers

```bash
pnpm package:desktop:dir   # unpacked app only; fastest check
pnpm package:desktop       # installers for this OS
```

Output is in `apps/desktop/release/`: dmg and zip on macOS, nsis on Windows,
AppImage on Linux. Builds are unsigned for now; publishing a release is in
`docs/release-process.md`.

## Tests

```bash
pnpm test                          # all unit tests
pnpm lint
pnpm --filter web e2e:run          # Cypress, needs `pnpm dev:web` running
pnpm --filter desktop e2e          # Playwright; build web and desktop first
```

Which tests a change needs is set by the verification policy in
`docs/road-to-market.md`.
