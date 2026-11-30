# UI/UX Audit Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix every defect confirmed in the 2026-11-30 UI/UX audit without changing product policy.

**Architecture:** Small, test-first changes in the existing Cari, Pantau, onboarding, shell, auth, and chart components. Server behavior stays as-is except where the audit confirmed a user-visible dead end; UI state and copy are corrected.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind v4, Vitest/jsdom, axe-core, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-26-elvsentiment-ux-refresh-design.md` plus the 2026-11-30 audit findings in the session transcript.

## Global Constraints

- Interface copy is Indonesian.
- Interactive targets in redesigned areas are at least 44×44 px.
- Do not rely on colour alone to convey state.
- Do not expose demo/off AI features when `CARI_AI_PROVIDER` is `demo` or `off`.
- The 44 px input/checkbox/radio rules in `globals.css` stay.
- `pnpm`/`npm` test command: `npx vitest run <file>`; full web suite with `--maxWorkers=2`.
- Production build must keep passing (`npm run build`).

## Review Focus

- A search with results but `summaryStatus = "skipped"` must not reserve an empty summary column.
- A dashboard with `searchEnabled` must show the same CARI navigation as every other frame.
- A customer with an active project must not be sent through project onboarding again from Cari.
- A short viewport (720×600) must keep Profil and Keluar reachable.
- A failed sign-in must retain the email address.

---

### Task 1: Cari AI gating, empty summary column, and page H1

**Files:**
- Modify: `apps/web/src/monitor/search/feature.ts`
- Modify: `apps/web/src/components/monitor/cari/search-screen.tsx`
- Test: `apps/web/src/monitor/search/feature.test.ts`
- Test: `apps/web/src/components/monitor/cari/search-screen.test.tsx`

**Interfaces:**
- Produces: `cariAiUiEnabled(env)` returns false for `demo`, unset, and `off`.
- Produces: `SearchDetail` renders an `<h1>` for the query.
- Produces: `SearchBody` shows the summary aside and AskPanel only when `aiEnabled && !running && summaryStatus !== "skipped"`.

- [ ] **Step 1: Write the failing tests**
  - `feature.test.ts`: `expect(cariAiUiEnabled({ CARI_AI_PROVIDER: "off" })).toBe(false);` and `off` is case/space tolerant.
  - `search-screen.test.tsx`: finished snapshot with results, `summaryStatus = "skipped"`, `aiEnabled` → `screen.queryByText("Tanya hasil ini")` is null, `screen.queryByRole("complementary")` is null, result text is present.
  - Add `expect(screen.getByRole("heading", { level: 1, name: /cari "barayam"/ })).toBeTruthy()` to the receipt test.
- [ ] **Step 2: Run tests to verify they fail** (`npx vitest run src/monitor/search/feature.test.ts src/components/monitor/cari/search-screen.test.tsx`)
- [ ] **Step 3: Implement**
  - `cariAiUiEnabled`: exclude `"demo"` and `"off"` after trim/lowercase.
  - `showSummary` in `SearchBody` adds `snapshot.search.summaryStatus !== "skipped"`.
  - Change the receipt `<h2>` to `<h1>` keeping the classes.
- [ ] **Step 4: Run tests to verify they pass** (same command)
- [ ] **Step 5: Commit** `fix(cari): hide skipped AI summary layout and add result h1`

### Task 2: Dashboard CARI navigation and source filter

**Files:**
- Modify: `apps/web/src/components/dashboard-screen.tsx`
- Modify: `apps/web/src/app/dasbor/page.tsx`
- Test: `apps/web/src/components/dashboard-screen.test.tsx`

**Interfaces:**
- Consumes: `Workspace.cariEnabled`, `Workspace.cariAiEnabled`, `Workspace.isAdmin`.
- Produces: `DashboardScreen` props `cariEnabled?: boolean`, `cariAiEnabled?: boolean`, `isAdmin?: boolean`, `sources?: SourceId[]`.
- Produces: `WorkspaceShell` receives all four values.
- Produces: source links `X (Twitter)`, `Threads`, etc. with `?sumber=`.

- [ ] **Step 1: Write the failing tests**
  - Render with `cariEnabled` → link “Cari sekarang” and “Kredit pencarian” exist; without → absent.
  - Render with `sources={["x","threads"]}` → links “X (Twitter)” and “Threads” with `sumber=x`/`sumber=threads`.
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Implement** the props, pass from `page.tsx` (`workspace.cariEnabled`, `workspace.cariAiEnabled`, `workspace.isAdmin`, unique `workspace.mentions.map(m => m.source)`), and render source chips beside “Semua sumber”.
- [ ] **Step 4: Run tests to verify they pass**
- [ ] **Step 5: Commit** `fix(dashboard): keep Cari navigation and real source filters`

### Task 3: Existing-project CTA and review guidance

**Files:**
- Modify: `apps/web/src/components/monitor/cari/search-screen.tsx`
- Modify: `apps/web/src/app/cari/[id]/page.tsx`
- Modify: `apps/web/src/components/monitor/cari/result-review-dialog.tsx`
- Test: `apps/web/src/components/monitor/cari/search-screen.test.tsx`
- Test: `apps/web/src/components/monitor/cari/result-review-dialog.test.tsx`

**Interfaces:**
- Produces: `SearchDetail` prop `activeProjectId?: string | null`.
- Produces: with an active project, the receipt action is a link “Buka proyek” to `/dasbor?proyek=<id>`; without, the existing “Pantau sebagai proyek” button.
- Produces: review errors `disabled`/`ineligible` render the existing explanation plus a “Periksa pengaturan proyek” link to `/proyek/<id>/pengaturan`.

- [ ] **Step 1: Write failing tests**
  - `SearchDetail activeProjectId="p1"` → link “Buka proyek” href contains `proyek=p1`; no “Pantau sebagai proyek”.
  - Dialog read error `ineligible` → link “Periksa pengaturan proyek” href `/proyek/project/pengaturan`.
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Implement** the prop, conditional link, and dialog link. Keep `monitorAsProjectForCustomer` unchanged.
- [ ] **Step 4: Run tests to verify they pass**
- [ ] **Step 5: Commit** `fix(cari): reuse the active project and explain review blockers`

### Task 4: Sidebar footer pinning and button focus ring

**Files:**
- Modify: `apps/web/src/components/monitor/shell.tsx`
- Modify: `apps/web/src/components/ui/button.tsx`
- Test: `apps/web/src/components/monitor/shell.test.tsx`
- Test: `apps/web/src/components/ui/button.test.tsx` (new)

**Interfaces:**
- Produces: sidebar content scrolls; the account footer (Profil/Keluar) is a sibling after the scroll region.
- Produces: `buttonVariants` no longer includes `outline-none`; `:focus-visible` global outline applies.

- [ ] **Step 1: Write failing tests**
  - `shell.test.tsx`: Keluar’s `closest(".overflow-y-auto")` is null.
  - `button.test.tsx`: rendered `<Button>Keluar</Button>` className does not contain `outline-none`.
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Implement** the `sidebarContent`/`sidebarFooter` split and remove `outline-none`.
- [ ] **Step 4: Run tests to verify they pass**
- [ ] **Step 5: Commit** `fix(shell): pin account footer and restore button focus outline`

### Task 5: Pantau label clarity and job detail heading

**Files:**
- Modify: `apps/web/src/monitor/relevance.ts`
- Modify: `apps/web/src/components/monitor/mentions-view.tsx`
- Modify: `apps/web/src/components/monitor/collection-view.tsx`
- Modify: `apps/web/src/app/pengumpulan/[id]/page.tsx`
- Test: `apps/web/src/monitor/relevance.test.ts` if present, otherwise a new test.
- Test: `apps/web/src/components/monitor/mentions-view.test.tsx` if present; otherwise source/HTML assertions in a new test.

**Interfaces:**
- Produces: `TEXT_MATCH_LABEL.legacy_unassessed = "Cocok teks belum dinilai"`.
- Produces: attention badge text “Perlu perhatian” for automatic negatives (no duplicate “Sentimen negatif”).
- Produces: history line `Terjadwal · Gagal` (kind then status); job detail `<h1>Detail pengumpulan</h1>` with labelled “Status:” and “Jenis:”.

- [ ] **Step 1: Write failing tests** for the label and attention badge.
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run tests to verify they pass**
- [ ] **Step 5: Commit** `fix(pantau): clarify legacy text and job report labels`

### Task 6: Onboarding no-source state and stale copy

**Files:**
- Modify: `apps/web/src/components/monitor/source-choices.tsx`
- Modify: `apps/web/src/components/monitor/onboarding-wizard.tsx`
- Modify: `apps/web/src/components/monitor/auth-screen.tsx`
- Test: `apps/web/src/components/monitor/onboarding-wizard.test.tsx`
- Test: `apps/web/src/components/monitor/auth-screen.test.tsx`

**Interfaces:**
- Produces: step 3 note “Belum ada sumber yang bisa dipilih saat ini…” when `availableSources.length === 0`.
- Produces: step 5 summary `Belum ada sumber` when `sources.length === 0`.
- Produces: auth benefit copy naming X, Threads, Instagram, and TikTok; onboarding step 1 the same.

- [ ] **Step 1: Write failing tests** for the note and summary fallback, and the updated benefit text.
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Implement** (stack the source label/description vertically).
- [ ] **Step 4: Run tests to verify they pass**
- [ ] **Step 5: Commit** `fix(onboarding): handle no available sources and refresh source copy`

### Task 7: Preserve the email after a failed sign-in

**Files:**
- Modify: `apps/web/src/components/monitor/auth-screen.tsx`
- Test: `apps/web/src/components/monitor/auth-screen.test.tsx`

**Interfaces:**
- Produces: email input is controlled by `useState`; password stays uncontrolled and clears.

- [ ] **Step 1: Write the failing test** (action returns an error; email value remains, password clears).
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement** the controlled email on `Field`.
- [ ] **Step 4: Run test to verify it passes**
- [ ] **Step 5: Commit** `fix(auth): keep the email after a failed sign-in`

### Task 8: Target sizes, disabled contrast, and mobile copy/layout

**Files:**
- Modify: `apps/web/src/components/monitor/cari/ask-panel.tsx`
- Modify: `apps/web/src/components/monitor/cari/provider-settings-form.tsx`
- Modify: `apps/web/src/components/monitor/run-button.tsx`
- Modify: `apps/web/src/components/monitor/mentions-view.tsx`
- Modify: `apps/web/src/components/monitor/shell.tsx`
- Modify: `apps/web/src/components/monitor/cari/search-screen.tsx`
- Test: source/class assertions in the owning test files.

**Interfaces:**
- Produces: suggestion chips and retry buttons `min-h-11 min-w-11`; provider select/save `h-11`; “Detail” and “Tinjau penilaian” links `min-w-11`.
- Produces: disabled RunButton `disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100`.
- Produces: Sebutan search input no longer `basis-full`; X filter label “X (Twitter)”.
- Produces: header credit pill “1 kredit”; “Cari hingga 8 sumber”; example titles `min-h-10 line-clamp-2`.

- [ ] **Step 1: Write failing class/source tests** where a test file owns the component.
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run tests to verify they pass**
- [ ] **Step 5: Commit** `fix(ui): meet target sizes and tighten mobile copy`

### Task 9: Chart accessibility and legend

**Files:**
- Modify: `apps/web/src/components/monitor/charts.tsx`
- Test: `apps/web/src/components/monitor/charts.test.tsx` (new)

**Interfaces:**
- Produces: visible legend `Positif`, `Netral`, `Negatif` under the trend chart.
- Produces: donut inner chart wrapper `aria-hidden="true"` while the labelled `role="img"` wrapper stays.

- [ ] **Step 1: Write the failing tests** (legend text renders; donut chart wrapper has `aria-hidden`).
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run tests to verify they pass**
- [ ] **Step 5: Commit** `fix(charts): add trend legend and hide decorative donut internals`

### Task 10: Seed current-relevance Cari searches

**Files:**
- Modify: `apps/web/scripts/seed-cari-screenshots.mts`
- Test: manual seed run + Playwright page check.

**Interfaces:**
- Produces: `instant_searches.relevance_version = SEARCH_RELEVANCE_VERSION` on every seeded search.

- [ ] **Step 1: Add the import and column**
- [ ] **Step 2: Run the seed**, then verify `/cari/<completed>` is not legacy and shows Tinjau.
- [ ] **Step 3: Commit** `fix(seed): mark Cari screenshot searches as current relevance`

### Task 11: Whole-branch verification

- [ ] Run `npx vitest run --maxWorkers=2` (web)
- [ ] Run `npm run typecheck` and `npm run lint`
- [ ] Run worker pytest and eval pytest
- [ ] Run `npm run build`
- [ ] Re-run the Playwright audit at 320/390/1024/1280; confirm no horizontal scroll, no empty summary column, sidebar footer visible, Cari nav on /dasbor, axe-only findings gone.
- [ ] Commit any test-only follow-ups; do not commit `eval/__pycache__`.
