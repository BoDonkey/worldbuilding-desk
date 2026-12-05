# apps/web

The SagaSpine authoring UI: React, TypeScript, and Vite. The desktop app
(`apps/desktop`) loads this package's build as its renderer, so this is where
nearly all app code lives. The plain-browser build is for development and
tests only.

How to build and run the app: [`BUILDING.md`](../../BUILDING.md).
Where code lives: [`docs/code-tour.md`](../../docs/code-tour.md).

## Cypress tests

1. From the repo root: `pnpm install`
2. Start the dev server: `pnpm --filter web dev` (Cypress expects
   `http://localhost:5173`)
3. In another terminal:
   - `pnpm --filter web e2e:open` (interactive)
   - `pnpm --filter web e2e:run` (headless)

Specs live in `cypress/e2e/`. Which ones a change must run is set by the
verification policy in `docs/road-to-market.md`.
