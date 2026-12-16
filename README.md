# Speech Analytics Console

A modular **React + TypeScript** single-page application for a bank contact centre's speech-analytics team.
Analysts use it to review **automatic speech recognition (ASR) errors that change the meaning** of
Kazakh-Russian (code-switched, "shala-kazakh") customer calls. A typical case is a lost negation:
*"маған кредит керек емес"* ("I don't need a loan") is recognised as *"маған кредит керек"* ("I need a loan").

> Course: *Assignment 1. Design and implementation of a modular frontend application architecture.*
> The domain comes from the author's master's thesis topic: detecting meaning-distorting ASR errors in Kazakh-Russian dialogues.
> **All data is synthetic.** No real customer recordings or transcripts are used.

![Architecture](docs/architecture.png)

## Features

| Module | What it does |
|---|---|
| **Authentication & profile** | Sign-in, route guard, session persistence, session expiry on HTTP 401, profile editing |
| **Dashboard & analytics** | KPI tiles, daily trend, error types, affected topics, effect of Kazakh speech share, effect on analytics (7/14-day range) |
| **Calls (task management)** | Filterable, paginated call list (filters kept in the URL), transcript with language and confidence highlighting, review workflow with optimistic updates and keyboard shortcuts |
| **Data visualisation** | Recharts line and bar charts, language-mix bars, before/after analytics impact |
| **Notifications & settings** | Polling notification bell, inbox, toasts driven by domain events; persisted user preferences; mock-API controls for latency and failures |

## Tech stack

- **React 18**, **TypeScript** (strict mode), **Vite 5**
- **Redux Toolkit**: slices for client state, **RTK Query** for server state (caching, tags, polling, optimistic updates), listener middleware for side effects
- **React Router 6**: lazy-loaded routes
- **Mock Service Worker (MSW 2)**: a mock REST API that runs in the browser and in tests
- **Recharts** for charts, **CSS Modules** for component-scoped styles
- **Vitest** + **Testing Library**: unit and integration tests
- **ESLint 9**: architectural import boundaries enforced as lint errors

## Getting started

Requirements: **Node.js 18+** (20 or 22 recommended) and npm.

```bash
git clone https://github.com/<your-account>/speech-analytics-console.git
cd speech-analytics-console
npm install
npm run dev
```

Open <http://localhost:5173> and sign in with one of the demo accounts:

| Email | Password | Role |
|---|---|---|
| `analyst@example.com` | `demo` | Analyst |
| `supervisor@example.com` | `demo` | Supervisor |

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server with the mock API |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run unit and integration tests once |
| `npm run lint` | Lint, including architecture boundary rules |
| `npm run typecheck` | TypeScript check only |

### Configuration

Copy `.env.example` to `.env` to change:

| Variable | Default | Meaning |
|---|---|---|
| `VITE_USE_MOCK_API` | `true` | `true` uses the built-in mock backend; `false` calls a real server |
| `VITE_API_BASE_URL` | `/api` | Base URL of the REST API |

## Demo script (for the defence)

1. **Login.** Enter a wrong password to show the error state, then sign in.
2. **Dashboard.** Walk through the KPIs and charts, then switch between 7 and 14 days.
3. **Calls.** Filter by *Risk: High* and note the URL update. Search for a word such as `кредит`.
4. **Call review.** Open a call. Kazakh and Russian words are coloured differently, and flagged words are outlined in red.
   Press **C** to confirm an error or **R** to reject a flag. A toast appears, the risk badge changes, the bell counter
   increases, and the dashboard numbers update on their own. These features communicate only through events and the cache.
5. **Settings → Developer.** Set the failure rate to 100% and open *Calls* to show the error state and **Try again**.
   Increase the latency to show skeleton loaders.

## Project structure

```
src/
  app/        composition root: router, layout, store, providers
  pages/      thin route-level pages (lazy-loaded)
  features/   auth · calls · dashboard · notifications · settings
    <feature>/
      api/    RTK Query endpoints (data access)
      model/  slices, selectors, listeners (business state)
      lib/    pure business logic
      hooks/  feature hooks (facades for the UI)
      ui/     containers (connected) and presenters (pure UI)
      index.ts  public API: the only entry point for other modules
  shared/     api client, contracts, domain events, UI kit, hooks, utilities
  mocks/      MSW handlers, in-memory backend, synthetic dialogue generator
tests/        unit and integration tests (Vitest + Testing Library + MSW)
docs/         architecture diagram, screenshots, structure description
```

The full description is in **[docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md)**.

### Architectural rules (enforced by `npm run lint`)

1. Features import other features **only through `features/<name>/index.ts`**.
2. `shared/` must not import `features/`, `pages/` or `app/`.
3. Features may import from `app/` only the typed hooks in `app/store/hooks.ts`.
4. Cross-feature reactions go through **domain events** in `shared/model/events.ts`, not direct imports.

## Screenshots

| Dashboard | Call review |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Call review](docs/screenshots/call-review.png) |
| **Calls** | **Error state** |
| ![Calls](docs/screenshots/calls.png) | ![Error state](docs/screenshots/error-state.png) |

## Licence

Educational project, MIT licence.
