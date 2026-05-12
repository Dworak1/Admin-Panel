# TMN Admin Panel

> **Dual-platform content moderation and management dashboard for Today Media Network**
>
> Governs two independent news products — **TMN News** (English) and **Satara Today** (Marathi / Hindi / English) — through a single React application connected to a shared modular-monolith backend.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Folder Structure](#3-folder-structure)
4. [Directory Breakdown](#4-directory-breakdown)
5. [Core Workflows](#5-core-workflows)
6. [Environment Variables](#6-environment-variables)
7. [Running the Project](#7-running-the-project)

---

## 1. Project Overview

The Admin Panel is the internal operations portal for Today Media Network. It gives authorised staff full control over the article lifecycle, user safety, advertising, and content quality across both platforms.

### Dual-cluster model

All backend data carries a `cluster_id` field that ties every record to exactly one platform:

| Cluster constant        | Platform        | Default language |
|-------------------------|-----------------|-----------------|
| `tmn_cluster_id`        | TMN News        | English only    |
| `satara_cluster_id`     | Satara Today    | Marathi (+ EN / HI auto-translated) |

The Admin Panel enforces this isolation at every level:

- **JWT** — every token includes `cluster_id`; Moderator tokens are hard-scoped to one cluster.
- **Axios interceptor** — injects `X-Cluster-ID` header on every request automatically.
- **UI** — the Sidebar filters nav items, and the Navbar exposes a cluster-switcher **only** to Master Admins.

### Role hierarchy

```
Master Admin  (1, permanent)
  └── sees both clusters, manages ads, can create Moderators

Moderator  (many, per cluster)
  └── sees own cluster only, manages content & users
```

---

## 2. Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| UI Framework | **React 19** | Component model |
| Build tool | **Vite 8** | Dev server + production bundler |
| Language | **TypeScript 6** | End-to-end type safety |
| Styling | **Tailwind CSS v4** | Utility-first CSS; custom tokens in `@theme` |
| PostCSS plugin | **@tailwindcss/postcss** | Tailwind v4 PostCSS integration |
| Routing | **React Router DOM v7** | Client-side routing, nested layouts, auth guards |
| Server state | **TanStack Query v5** | Data fetching, caching, background refetch, mutations |
| HTTP client | **Axios** | API calls with request/response interceptors |
| Icons | **Lucide React** | Consistent icon set (stroke-based SVGs) |
| Fonts | **Inter** (Google Fonts) | UI typeface loaded via `<link>` in `index.html` |

---

## 3. Folder Structure

```
satara-admin-panel/
├── .env.local                      # Dev-only env vars (git-ignored via *.local)
├── .vscode/
│   └── settings.json               # Suppresses CSS lint warnings for Tailwind at-rules
├── index.html                      # Shell HTML — loads Inter font, mounts #root
├── postcss.config.js               # @tailwindcss/postcss + autoprefixer
├── tailwind.config.js              # Content paths + primary red colour scale
├── vite.config.ts
├── tsconfig.app.json
└── src/
    ├── App.tsx                     # Root: QueryClientProvider → AuthProvider → AppRoutes
    ├── main.tsx                    # ReactDOM.createRoot entry point
    ├── index.css                   # Tailwind @import, @theme tokens, @layer components
    │
    ├── api/
    │   └── axios.ts                # Configured Axios instance + interceptors
    │
    ├── types/
    │   └── index.ts                # All shared TypeScript interfaces and union types
    │
    ├── layouts/
    │   └── AdminLayout.tsx         # Shell: Sidebar + Navbar + <Outlet />
    │
    ├── components/
    │   ├── Sidebar.tsx             # Collapsible nav; role-filtered items
    │   └── Navbar.tsx              # Search, cluster switcher, notifications, user menu
    │
    ├── routes/
    │   └── index.tsx               # createBrowserRouter + RequireAuth + RequireMasterAdmin
    │
    └── features/
        ├── auth/
        │   ├── AuthContext.tsx     # JWT state, login (real + mock), logout, cluster switch
        │   └── LoginPage.tsx       # Email + password form
        │
        ├── dashboard/
        │   └── DashboardPage.tsx   # Stat cards + placeholder chart panels
        │
        ├── articles/
        │   ├── PendingQueue.tsx    # Moderation table: approve / reject / preview
        │   └── PublishedArticles.tsx  # Browse all articles; status filter + search
        │
        ├── ai-editor/
        │   └── AIEditor.tsx        # Input (text/file) → GPT-4 → editable preview → save
        │
        ├── categories/
        │   └── CategoriesPage.tsx  # CRUD for EN / MR / HI category names per cluster
        │
        ├── locations/
        │   └── LocationsPage.tsx   # CRUD + active/inactive toggle for location dropdown
        │
        ├── breaking-news/
        │   └── BreakingNewsPage.tsx  # Live breaking news; countdown timer; manual expiry
        │
        ├── users/
        │   └── UsersPage.tsx       # User list; shadow-ban toggle
        │
        ├── ads/
        │   └── AdsPage.tsx         # Ad CRUD (Master Admin only); live/paused toggle
        │
        └── reports/
            └── ReportsPage.tsx     # Report queue; reviewed / dismissed actions
```

---

## 4. Directory Breakdown

### `src/api/`

**One file. One exported instance. Never import Axios directly anywhere else.**

`axios.ts` creates a pre-configured Axios instance pointed at `VITE_API_URL`. Two interceptors run on every call:

- **Request interceptor** — reads `admin_token` and `admin_cluster_id` from `localStorage` and injects them as `Authorization: Bearer …` and `X-Cluster-ID` headers. If `cluster_id` is `'both'` (Master Admin viewing all clusters), the `X-Cluster-ID` header is omitted so the backend returns cross-cluster data.
- **Response interceptor** — normalises every error into the shared `ApiError` type (`{ message, code, status }`). A `401` response automatically clears `localStorage` and hard-navigates to `/login`.

> **Adding a new API call:** import `api` from `../../api/axios` and call `api.get(...)` / `api.post(...)`. Headers and cluster scoping are applied automatically — no manual setup needed.

---

### `src/types/`

**Single source of truth for all data shapes.** Every interface and union type used across the app lives here. Nothing is defined inline in component files.

Key types:

| Type | What it represents |
|------|--------------------|
| `ClusterId` | `'tmn_cluster_id' \| 'satara_cluster_id'` — the two permanent platforms |
| `AdminUser` | Admin Panel actor (Master Admin or Moderator). `cluster_id` can be `'both'` |
| `User` | A client-app reader/contributor registered on TMN or Satara |
| `Article` | Full article record, including the nested `translations` object |
| `ArticleTranslations` | `{ en: TranslationFields, mr?: TranslationFields, hi?: TranslationFields }` |
| `TranslationFields` | Per-language fields: `title`, `subtitle`, `brief` (≤300 chars), `body`, `reviewed` |
| `ArticleStatus` | `'pending' \| 'approved' \| 'rejected' \| 'shadow_banned'` |
| `CursorPage<T>` | Paginated API response — all list endpoints return this shape |
| `ApiError` | Normalised error shape produced by the Axios response interceptor |

> **Adding a new entity:** define its interface in `src/types/index.ts`, then import from `'../../types'` in any consuming file.

---

### `src/layouts/`

**`AdminLayout.tsx` is the persistent shell for every authenticated page.**

It holds the three-column full-height flex layout:

```
┌──────────────┬────────────────────────────────────────┐
│              │  Navbar  (h-16, sticky top)             │
│   Sidebar    ├────────────────────────────────────────┤
│  (collapsible│                                         │
│   240px /    │   <Outlet />  — page content            │
│   72px icon) │   max-w-7xl, p-6, scrollable vertically │
└──────────────┴────────────────────────────────────────┘
```

`sidebarCollapsed` boolean state lives here and is passed as props to `Sidebar`, so the layout controls the viewport geometry without coupling Sidebar to global state.

---

### `src/components/`

Shared **chrome** components — rendered on every authenticated page regardless of route.

| Component | Responsibility |
|-----------|---------------|
| `Sidebar.tsx` | Renders `NAV_ITEMS` array as `<NavLink>` elements with active highlighting. Filters out `masterOnly: true` items for Moderators. Collapses to 72 px icon-only mode. Reads `isMasterAdmin` from `useAuth()`. |
| `Navbar.tsx` | Top bar with global search input, cluster-switcher dropdown (Master Admin only), notification bell, user profile chip, and logout button. Reads user info and `setActiveCluster` from `useAuth()`. |

> **Rule:** only put a component here if it appears on multiple unrelated routes. Feature-specific sub-components (e.g. the rejection modal inside PendingQueue) stay inside their own feature folder.

---

### `src/features/`

**Vertical feature slices.** Each subfolder owns everything it needs to deliver one feature: the page component, any sub-components used only within that feature, and its data-fetching logic via `useQuery` / `useMutation`.

| Folder | Route | Accessible to |
|--------|-------|--------------|
| `auth/` | `/login` (public) | Everyone |
| `dashboard/` | `/` | All admins |
| `articles/` | `/pending`, `/published` | All admins |
| `ai-editor/` | `/ai-editor` | All admins |
| `categories/` | `/categories` | All admins |
| `locations/` | `/locations` | All admins |
| `breaking-news/` | `/breaking-news` | All admins |
| `users/` | `/users` | All admins |
| `ads/` | `/ads` | **Master Admin only** (route-guarded) |
| `reports/` | `/reports` | All admins |

> **Adding a new feature:** create `src/features/<name>/<Name>Page.tsx`, register the route in `src/routes/index.tsx`, and add a `NavItem` entry in the `NAV_ITEMS` array in `src/components/Sidebar.tsx`.

---

### `src/routes/`

`index.tsx` is the single place where the full route tree lives. Two inline guard components control access:

- **`RequireAuth`** — wraps all admin routes. During the initial mount it reads `isLoading` (localStorage hydration) and shows a centred spinner. Once resolved, unauthenticated users are redirected to `/login`.
- **`RequireMasterAdmin`** — nested inside `RequireAuth`. Reads `isMasterAdmin`; redirects Moderators to `/` if they try to reach a Master-Admin-only route (currently `/ads`).

---

## 5. Core Workflows

### 5.1 Mock API (frontend development without a backend)

**The problem:** The real backend runs on `localhost:3000`. During frontend development it may not be running, causing `ERR_CONNECTION_REFUSED` on login.

**The solution:** A boolean environment variable enables a client-side bypass inside `AuthContext.login()`.

```
VITE_MOCK_AUTH=true
  ↳ login() skips api.post() entirely
  ↳ Creates a hardcoded Master Admin session in localStorage:
      { role: 'master_admin', cluster_id: 'both' }
  ↳ Any email + password combination is accepted
  ↳ All downstream code (useAuth, Axios interceptor, route guards)
    behaves identically to a real login
```

```
VITE_MOCK_AUTH=false  (or variable unset)
  ↳ login() calls POST /auth/admin/login normally
  ↳ Real JWT is stored and used
```

The mock session is stored in `localStorage` in the exact same shape as a real session, so switching modes later requires no code changes — only the env variable.

> `.env.local` is git-ignored (`*.local` in `.gitignore`). Never commit it with `VITE_MOCK_AUTH=true`.

---

### 5.2 Pending Queue — data flow and moderation actions

The Pending Queue is the primary moderation surface. Here is the complete data flow:

**Step 1 — Mount and fetch**

```
PendingQueue mounts
  → useAuth()  reads activeCluster ('tmn_cluster_id' | 'satara_cluster_id' | 'both')
  → useQuery(['articles', 'pending', activeCluster])
      → api.get('/articles', { params: { status: 'pending', cluster_id? } })
          → request interceptor attaches Authorization + X-Cluster-ID
          → backend returns CursorPage<Article>
  → articles rendered as <ArticleRow> components in a table
```

The query key includes `activeCluster`. When a Master Admin switches cluster in the Navbar, the key changes and TanStack Query fetches the correct cluster's queue with no stale data leaking.

**Step 2 — Approve**

```
Moderator clicks ✓ on a row
  → approveMutation.mutate(article.id)
  → setApprovingId(article.id)        ← spinner appears on that row only
  → api.patch('/articles/:id/approve')
  → onSettled:
      setApprovingId(null)
      queryClient.invalidateQueries(['articles', 'pending'])
        → background refetch runs → approved article disappears from table
```

**Step 3 — Reject**

```
Moderator clicks ✗ on a row
  → setRejectTarget(article.id)         ← mounts <RejectModal> as a fixed overlay
  → Moderator types rejection reason    (required — Confirm button stays disabled if empty)
  → Clicks "Reject" in modal
  → rejectMutation.mutate({ id, reason })
  → api.patch('/articles/:id/reject', { rejection_reason })
  → onSettled:
      setRejectTarget(null)             ← unmounts modal
      queryClient.invalidateQueries(['articles', 'pending'])
```

**Step 4 — Inline translation preview**

```
Moderator clicks 👁 on a row
  → local expanded boolean toggles on the ArticleRow component
  → A second <tr> is injected immediately below, spanning all 6 columns
  → Renders title + brief for each language (EN / MR / HI) side-by-side
  → Each panel shows a green "reviewed" badge if translations.{lang}.reviewed === true
  → Click again (↑ ChevronUp icon) to collapse
```

---

## 6. Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:3000/api/v1` | Backend base URL. Override in `.env.local` for staging/production. |
| `VITE_MOCK_AUTH` | _(unset = false)_ | Set to `true` to bypass login API with a hardcoded Master Admin session. **Dev only.** |

Create `.env.local` in the project root (already git-ignored):

```bash
# .env.local
VITE_MOCK_AUTH=true
VITE_API_URL=http://localhost:3000/api/v1
```

---

## 7. Running the Project

```bash
# Install dependencies
npm install

# Start the dev server  →  http://localhost:5173
npm run dev

# Type-check only (no emit)
npx tsc --noEmit

# Production build (outputs to /dist)
npm run build

# Preview the production build locally
npm run preview
```

### First-time local setup (no backend)

1. `.env.local` is already present in the repo with `VITE_MOCK_AUTH=true`.
2. Run `npm run dev`.
3. Open `http://localhost:5173/login`.
4. Enter **any** email and **any** password — mock auth accepts everything.
5. You land on the Dashboard as a **Master Admin** with access to all clusters and all routes including Ads.

### Connecting to the real backend

1. Ensure the backend is running on `http://localhost:3000` (or update `VITE_API_URL`).
2. Remove `VITE_MOCK_AUTH=true` from `.env.local` (or set it to `false`).
3. Restart the dev server.
4. Log in with a real admin email and password — a real JWT will be issued and stored.

---

*Today Media Network — Internal tooling. Authorised personnel only.*
