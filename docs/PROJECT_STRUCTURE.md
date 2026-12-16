# Project structure

This document describes how the code is organised and why. The application follows a **feature-based
(vertical-slice) architecture** with four layers. Each layer may depend only on the layers below it.

```
pages  →  app  →  features  →  shared
                      ↓
                    mocks (development / test infrastructure only)
```

## 1. Layers

### `src/app/`: composition root
The only place that knows about every feature.

| File | Responsibility |
|---|---|
| `router/routes.tsx` | Route table; protected area wrapped in `RequireAuth`; pages loaded with `React.lazy` |
| `layout/AppShell.tsx` | Sidebar, top bar and outlet; places the header widgets exported by features (`NotificationBell`, `UserMenu`, `ToastViewport`) |
| `store/store.ts` | `configureStore`: combines feature reducers, registers feature listeners, adds RTK Query middleware, and **injects the token provider** into the shared HTTP client |
| `store/hooks.ts` | Typed `useAppDispatch` / `useAppSelector`: the only `app/` import allowed in features |
| `providers/AppProviders.tsx` | Global providers; accepts an external store, which tests use |

### `src/pages/`: route-level composition
Pages are thin. They set the document title, render a `PageHeader` and mount one container from a feature.
They contain no state and no data fetching. Each page is a separate bundle chunk.

### `src/features/`: functional modules
Each feature is a vertical slice with the same internal layout:

```
features/<name>/
  api/      RTK Query endpoints injected into the shared baseApi   → data access
  model/    Redux slice, selectors, listener effects               → state and side effects
  lib/      pure functions (no React, no Redux)                    → business rules
  hooks/    feature hooks used by containers (facades)             → UI-facing logic
  ui/       Container components (connected) + Presenters (pure)   → view
  index.ts  public API
```

| Feature | Public API (`index.ts`) | Notes |
|---|---|---|
| `auth` | `authReducer`, `registerAuthListeners`, `useAuth`, `LoginContainer`, `RequireAuth`, `UserMenu`, `ProfileContainer`, selectors | Persists the session; clears the RTK Query cache on sign-out; listens to `sessionExpired` |
| `calls` | `reviewReducer`, `CallsListContainer`, `CallDetailContainer` | Core workflow. `reviewFlag` mutation: optimistic patch → server upsert → `flagReviewed` event → tag invalidation |
| `dashboard` | `DashboardContainer` | Server-calculated stats → `lib/kpi.ts` view models → Recharts presenters |
| `notifications` | `toastsReducer`, `NotificationBell`, `NotificationsContainer`, `ToastViewport` | Polling query shared by the bell and the inbox; optimistic "mark as read"; toasts triggered by domain events |
| `settings` | `settingsReducer`, `registerSettingsListeners`, `SettingsContainer`, selectors | Debounced persistence to `localStorage`; mock-API latency and failure controls |

### `src/shared/`: feature-agnostic base

| Folder | Contents |
|---|---|
| `api/` | `baseApi.ts` (the single RTK Query `createApi`, 401 handling), `contracts.ts` (typed REST contract), `authToken.ts` (token provider registration, i.e. dependency injection), `errors.ts` |
| `model/events.ts` | Domain events (`flagReviewed`, `sessionExpired`, `toastRequested`) that features use to talk to each other |
| `ui/` | UI kit: `Button`, `Card`, `Badge`, `Input`, `Select`, `Toggle`, `Pagination`, `Skeleton`, `ErrorState`, `EmptyState`, **`QueryState`** (one renderer for loading, error, empty and success) |
| `hooks/` | `useDebouncedValue`, `useSearchParamsState` (URL-synchronised state), `useHotkeys`, `useOnClickOutside`, `useDocumentTitle` |
| `lib/` | `format.ts` (dates, durations, labels), `storage.ts` (safe `localStorage` service) |
| `config/` | Environment variables, mock-API defaults |

### `src/mocks/`: mock backend
`handlers.ts` implements the REST contract with MSW. `db.ts` is an in-memory "server": it holds the data and
applies the business rules a real backend would own (risk scoring, aggregation, notifications).
`data/scenarios.ts` holds synthetic Kazakh-Russian bank dialogues and realistic meaning-changing ASR errors.
`data/generate.ts` builds 64 calls from a fixed seed, so the data is the same on every start.
The same handlers run in the browser (`browser.ts`) and in Node for tests (`tests/server.ts`).

## 2. Separation of concerns: example

The review of one detector flag passes through every layer:

| Concern | Where | What happens |
|---|---|---|
| View | `ui/FlagReviewPanel.tsx` (presenter) | Renders the hypothesis and suggestion, shows buttons, binds shortcuts, calls `onConfirm(correction)` |
| UI logic | `hooks/useFlagReview.ts` | Chooses the active flag, handles auto-advance, sends the decision, rolls back the selection and shows a toast on failure |
| Business rules | `lib/transcript.ts` | `orderFlags`, `nextPendingFlagId`, `markSegmentWords`: pure functions with unit tests |
| Client state | `model/reviewSlice.ts` | `activeFlagId`, session counters |
| Data access | `api/callsApi.ts` | `reviewFlag` mutation, optimistic cache patch, tag invalidation, `flagReviewed` event |
| Other features | `notifications/model/toastsSlice.ts` | Reacts to `flagReviewed` without importing `calls` |

## 3. State management

| Kind of state | Tool | Examples |
|---|---|---|
| Server state | RTK Query cache (`api` slice) | calls, call details, stats, notifications, profile |
| Global client state | Redux slices | session, settings, toasts, active flag |
| URL state | `useSearchParamsState` | calls list filters and page |
| Local UI state | `useState` | form inputs, dropdown open/closed |

Cache tags: `Call(id)`, `CallList`, `Stats`, `Notifications`, `Me`. A review decision invalidates
`CallList`, `Stats` and `Notifications`, so the list, dashboard and bell refetch on their own.

## 4. Tests

| File | Covers |
|---|---|
| `tests/unit/transcript.test.ts` | Word marking, flag ordering and navigation, language statistics |
| `tests/unit/slices.test.ts` | Reducers, value clamping, immutability, cross-feature events |
| `tests/unit/mockBackend.test.ts` | Deterministic data, filters, risk recalculation, KPI builder |
| `tests/integration/app.test.tsx` | Full app: login with an error, API failure and retry, end-to-end review flow with cache and event effects |
