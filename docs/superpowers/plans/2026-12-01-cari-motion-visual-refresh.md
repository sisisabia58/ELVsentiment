# Cari Motion + Visual Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Phase 1 of the hybrid visual refresh: warm design tokens, Instrument Sans/Funnel Display, the sonar wordmark, a final-only Cari loading experience, and restyled result cards without changing the final result structure.

**Architecture:** Replace the global token/font layer first, then add a pure readiness state machine and a client-side loading screen. `SearchDetail` gates the existing final tree behind readiness, so the final layout is unchanged and never receives partial results. `motion` handles the loading-to-final transition and the one-time card reveal; CSS handles micro-transitions. Phase 2 is out of scope.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind v4, Base UI, Lucide, Recharts, `motion` 14.14.0, Vitest/jsdom, Playwright, axe-core.

**Spec:** `docs/superpowers/specs/2026-12-01-cari-motion-visual-refresh-design.md`

## Global Constraints

- **The final Cari result structure is frozen.** Do not change result fields, ordering, filters, source tabs, summary placement, two-column layout, card anatomy, or copy unless a visual label requires it.
- Phase 1 scope: tokens, fonts, logo, shell, Cari landing/search/loading/final cards. Do not redesign dashboard/Pantau/auth/onboarding layouts beyond the global tokens and logo.
- Indonesian UI copy.
- `motion` 14.14.0, imported from `motion/react`.
- Fonts: Instrument Sans (UI/body), Funnel Display (display/wordmark), Geist Mono (time/data), via `next/font/google`.
- Palette: background `#F6F2EA`, surface `#FFFDF8`, surface-subtle `#F1ECE2`, foreground `#17181C`, muted `#6B665D`, border `#E7DFD2`, input border `#B8AE9E`, primary `#1D4ED8`, sidebar `#F2EDE4`, sidebar border `#E2D9CA`, positive `#18794E`, negative `#B42318`, neutral `#5F5A52`, warning `#9A5B13`.
- Cards: 18px radius, hairline border, no heavy rest shadow, hover lift only; result container 20px.
- Loading: final-only, minimum **800ms**, hard cap **90s from `search.startedAt`**, recheck window **30s**, settled-source progress, mobile waits for the AI summary.
- Failed searches bypass comments. Timeout is a terminal state, not a partial result layout.
- 44px targets, visible focus, text alternatives for colour, `prefers-reduced-motion`.
- No server changes except the client-side gate and an optional `enabled` flag on the existing poll hook.

## Review Focus

- A `failed` search with `commentStatus="pending"` must render the error, never wait 90 seconds.
- Opening an old running search past the cap must show the timeout immediately, not start a fresh 90-second wait.
- A mobile search with comments settled but summary still running must stay on the loader, or the summary card will push results down.
- A partial search must complete its loading bar using settled sources while the receipt keeps the answered count.
- Existing running-state tests must be rewritten: they currently expect receipt/results before completion.
- Reduced-motion users must still see every source/step state as text.

---

### Task 1: Foundation — motion, fonts, tokens, sonar wordmark

**Files:**
- Modify: `apps/web/package.json`
- Modify: `apps/web/package-lock.json`
- Modify: `apps/web/src/app/layout.tsx`
- Modify: `apps/web/src/app/globals.css`
- Modify: `apps/web/src/components/monitor/bits.tsx`
- Create: `apps/web/src/components/monitor/bits.test.tsx`
- Test: `apps/web/src/components/monitor/shell.test.tsx`

**Interfaces:**
- Produces: `Wordmark()` unchanged signature, rendering `data-sonar-mark` and the Funnel Display wordmark.
- Produces: `SonarMark({ size?: number; className?: string })` for the loading screen.
- Produces: CSS vars `--font-instrument`, `--font-funnel`, `--font-sans`, `--font-heading`, and the palette tokens above.

- [ ] **Step 1: Write the failing Wordmark test**

```tsx
// apps/web/src/components/monitor/bits.test.tsx
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Wordmark } from "./bits";

it("renders the sonar mark and the product wordmark", () => {
  const { container } = render(<Wordmark />);
  expect(screen.getByText("Sentiment Monitor")).toBeTruthy();
  expect(container.querySelector("[data-sonar-mark]")).toBeTruthy();
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd apps/web && npx vitest run src/components/monitor/bits.test.tsx`
Expected: FAIL because `data-sonar-mark` does not exist.

- [ ] **Step 3: Add the dependency and fonts**

`package.json`: add `"motion": "14.14.0"` to dependencies; install with `npm install --prefix apps/web`.

`layout.tsx`: replace Inter with:

```tsx
import { Funnel_Display, Geist_Mono, Instrument_Sans } from "next/font/google";
const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"], display: "swap" });
const funnel = Funnel_Display({ variable: "--font-funnel", subsets: ["latin"], display: "swap", weight: ["400", "500", "600"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });
```

Use all three variables on `<html>`.

- [ ] **Step 4: Replace the token layer**

In `globals.css`, set the palette values from Global Constraints; map `--font-sans: var(--font-instrument)`, `--font-heading: var(--font-funnel)`, `--color-sidebar`, `--color-border`, etc. Keep the existing Tailwind `@theme inline` structure. Set `--radius` so panels resolve to 18px and result containers use 20px explicitly.

- [ ] **Step 5: Implement `SonarMark` and the new Wordmark**

`bits.tsx`: export `SonarMark` as an inline SVG with a central dot and two concentric arcs, `stroke="currentColor"`, `strokeWidth={2}`, `aria-hidden="true"`, `data-sonar-mark`. `Wordmark` uses a 30px rounded tile with a 1px `--border`, warm surface, 3px outer blue ring at 12%, the sonar mark in blue, and the name in `font-heading` at 15px/600/`-0.02em`.

- [ ] **Step 6: Run the tests**

Run: `cd apps/web && npx vitest run src/components/monitor/bits.test.tsx src/components/monitor/shell.test.tsx`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add apps/web/package.json apps/web/package-lock.json apps/web/src/app/layout.tsx apps/web/src/app/globals.css apps/web/src/components/monitor/bits.tsx apps/web/src/components/monitor/bits.test.tsx
git commit -m "feat(ui): add warm tokens, editorial fonts, and sonar wordmark"
```

---

### Task 2: Shared shell visual pass

**Files:**
- Modify: `apps/web/src/components/monitor/shell.tsx`
- Test: `apps/web/src/components/monitor/shell.test.tsx`

**Interfaces:**
- Consumes: `Wordmark`/`SonarMark` from Task 1.
- Produces: no structural navigation changes; same links, drawer, focus behaviour, 44px targets.

- [ ] **Step 1: Add a regression test for the new shell surface and logo**

Extend the existing shell test: render with `searchEnabled`, assert `container.querySelector("[data-sonar-mark]")` exists and the desktop sidebar has the `bg-sidebar` class.

- [ ] **Step 2: Run it to verify it fails**

Run: `cd apps/web && npx vitest run src/components/monitor/shell.test.tsx`
Expected: FAIL on the missing mark/class.

- [ ] **Step 3: Apply the visual classes**

Use `bg-sidebar`, `border-sidebar-border`, warm active pills (`bg-info-bg text-primary`), `rounded-[14px]` project/credit cards, and the new `shadow-card`. Do not change link order, labels, counts, drawer structure, or focus restoration.

- [ ] **Step 4: Run the shell tests**

Run: `cd apps/web && npx vitest run src/components/monitor/shell.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/monitor/shell.tsx apps/web/src/components/monitor/shell.test.tsx
git commit -m "feat(ui): restyle the workspace shell"
```

---

### Task 3: Pure Cari readiness state machine

**Files:**
- Create: `apps/web/src/monitor/search/readiness.ts`
- Create: `apps/web/src/monitor/search/readiness.test.ts`

**Interfaces:**
- Produces:

```ts
export const CARI_MIN_LOADER_MS = 800;
export const CARI_CAP_MS = 90_000;
export const CARI_RECHECK_MS = 30_000;
export type CariPhase = "loading" | "final" | "timeout";
export type CariReadinessInput = {
  status: string;
  commentStatus?: string | null;
  summaryStatus?: string | null;
  legacyEvidence?: boolean;
  aiEnabled: boolean;
  isMobile: boolean;
  initialFinal: boolean;
  startedAt: string | null;
  mountedAt: number;
  now: number;
  sources: readonly { state: string }[];
  recheckUntil?: number | null;
  minLoaderMs?: number;
  capMs?: number;
};
export type CariReadiness = { phase: CariPhase; settled: number; total: number; elapsedMs: number };
export function settledSourceCount(sources: readonly { state: string }[]): number;
export function cariReadiness(input: CariReadinessInput): CariReadiness;
```

- [ ] **Step 1: Write the failing tests**

Cover exactly:

```ts
it("treats failed as terminal even when comments are still pending", () => {
  expect(cariReadiness({ ...base, status: "failed", commentStatus: "pending" }).phase).toBe("final");
});
it("waits for comments on a successful search", () => {
  expect(cariReadiness({ ...base, status: "succeeded", commentStatus: "running" }).phase).toBe("loading");
});
it("opens desktop final while the summary is still running", () => {
  expect(cariReadiness({ ...base, status: "succeeded", commentStatus: "done", summaryStatus: "running", isMobile: false }).phase).toBe("final");
});
it("waits for the summary on mobile", () => {
  expect(cariReadiness({ ...base, status: "succeeded", commentStatus: "done", summaryStatus: "running", isMobile: true }).phase).toBe("loading");
});
it("times out an old running search from startedAt", () => {
  expect(cariReadiness({ ...base, startedAt: new Date(0).toISOString(), now: 90_001 }).phase).toBe("timeout");
});
it("lets Periksa lagi re-arm a 30s window", () => {
  expect(cariReadiness({ ...base, startedAt: new Date(0).toISOString(), now: 90_001, recheckUntil: 120_000 }).phase).toBe("loading");
});
it("keeps a fresh final search on the loader for 800ms", () => {
  expect(cariReadiness({ ...base, status: "succeeded", commentStatus: "done", mountedAt: 0, now: 200 }).phase).toBe("loading");
});
it("counts settled sources, not only answered ones", () => {
  expect(settledSourceCount([{ state: "answered" }, { state: "failed" }, { state: "unavailable" }, { state: "searching" }])).toBe(3);
});
it("renders an already-final initial search immediately", () => {
  expect(cariReadiness({ ...base, status: "succeeded", commentStatus: "done", initialFinal: true, mountedAt: 100, now: 150 }).phase).toBe("final");
});
it("renders legacy evidence immediately", () => {
  expect(cariReadiness({ ...base, legacyEvidence: true, status: "running", commentStatus: "pending" }).phase).toBe("final");
});
```

`base` uses `status:"running"`, `aiEnabled:true`, `isMobile:false`, `initialFinal:false`, `startedAt` near `now`, `mountedAt` older than 800ms.

- [ ] **Step 2: Run to verify failure**

Run: `cd apps/web && npx vitest run src/monitor/search/readiness.test.ts`
Expected: FAIL (module missing).

- [ ] **Step 3: Implement the state machine**

- `commentsSettled = !["pending","running"].includes(commentStatus ?? "skipped")`.
- `summarySettled = ["done","failed","skipped","insufficient"].includes(summaryStatus ?? "skipped")`.
- `searchSettled = ["succeeded","partial","failed"].includes(status)`.
- `final = legacyEvidence || (searchSettled && (status === "failed" || commentsSettled) && (!isMobile || !aiEnabled || summarySettled))`.
- `deadline = recheckUntil ?? (startedAt ? Date.parse(startedAt) + capMs : mountedAt + capMs)`.
- `timeout` when `!final && now > deadline`.
- `final` with `!initialFinal && now - mountedAt < minLoaderMs` becomes `loading`.
- `settled` = settledSourceCount(sources); `total` = sources.length; `elapsedMs` = now - startedAt (or 0).

- [ ] **Step 4: Run the tests**

Run: `cd apps/web && npx vitest run src/monitor/search/readiness.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/monitor/search/readiness.ts apps/web/src/monitor/search/readiness.test.ts
git commit -m "feat(cari): add final-view readiness state machine"
```

---

### Task 4: Loading screen component

**Files:**
- Create: `apps/web/src/components/monitor/cari/search-loading.tsx`
- Create: `apps/web/src/components/monitor/cari/search-loading.test.tsx`
- Modify: `apps/web/src/components/monitor/cari/search-screen.tsx` only to export/reuse `platformName` if needed (no gating yet).

**Interfaces:**
- Consumes: `SearchSnapshot`, `SonarMark`, `PlatformTile`, `platformName`, `elapsedSeconds`.
- Produces: `SearchLoading({ snapshot, now, isMobile }: { snapshot: SearchSnapshot; now: Date; isMobile: boolean })`.
- Renders `role="status"`, `aria-live="polite"`, and `aria-label="Mencari percakapan"`.

- [ ] **Step 1: Write the failing tests**

```tsx
it("shows the live loading copy and no result cards", () => {
  render(<SearchLoading snapshot={runningSnapshot} now={now} isMobile={false} />);
  expect(screen.getByText("Mendengarkan percakapan…")).toBeTruthy();
  expect(screen.getByText(/barayam/)).toBeTruthy();
  expect(screen.getByText("Mencari sumber")).toBeTruthy();
  expect(screen.getByText("Membaca balasan")).toBeTruthy();
  expect(screen.queryByText(runningSnapshot.results[0].text)).toBeNull();
});
it("uses settled sources for the progress bar", () => {
  render(<SearchLoading snapshot={partialSnapshot} now={now} isMobile={false} />);
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("6");
  expect(screen.getByRole("progressbar").getAttribute("aria-valuemax")).toBe("8");
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd apps/web && npx vitest run src/components/monitor/cari/search-loading.test.tsx`
Expected: FAIL (component missing).

- [ ] **Step 3: Implement the loading screen**

- Warm paper panel inside the content area, subtle radial dot texture via CSS.
- Funnel Display headline “Mendengarkan percakapan…”, query pill, `Search` icon.
- Large `SonarMark` with 3 `motion.span` rings (2.4s loop, `useReducedMotion` disables).
- Source tiles in a ring on desktop and a 4×2 grid on mobile; use real `snapshot.sources` state; failed tiles warning text.
- Step rail: “Mencari sumber”, “Membaca balasan”, “Menyusun ringkasan”; live copy from existing `ProgressPanel` status rules.
- Progress bar: `settledSourceCount / sources.length`, `aria-valuenow`, `aria-valuemax`, label “sumber selesai”.
- Elapsed seconds from `elapsedSeconds`; no fabricated progress.
- Text alternatives for all state; `aria-hidden` on decorative rings/tiles.

- [ ] **Step 4: Run the tests**

Run: `cd apps/web && npx vitest run src/components/monitor/cari/search-loading.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/monitor/cari/search-loading.tsx apps/web/src/components/monitor/cari/search-loading.test.tsx
git commit -m "feat(cari): add the sonar loading screen"
```

---

### Task 5: Final-only gate and timeout state

**Files:**
- Modify: `apps/web/src/components/monitor/cari/use-search-poll.ts`
- Modify: `apps/web/src/components/monitor/cari/search-screen.tsx`
- Create: `apps/web/src/components/monitor/cari/search-timeout.tsx`
- Modify: `apps/web/src/components/monitor/cari/search-screen.test.tsx`
- Test: `apps/web/src/components/monitor/cari/use-search-poll.test.ts` if absent; otherwise add to the existing search-screen tests.

**Interfaces:**
- `useSearchPoll(..., options: { intervalMs?: number; enabled?: boolean })`.
- `SearchTimeout({ query, sources, now, onRecheck, onRerun, rerunning })`.
- `SearchDetail` computes `isMobile` via a new `useIsMobile()` hook (`matchMedia("(max-width: 1023px)")`, server snapshot `true`).

- [ ] **Step 1: Write the failing gate tests**

Add to `search-screen.test.tsx`:

```tsx
it("shows the loading screen instead of partial results", () => {
  render(<SearchDetail initialSnapshot={snapshot()} />);
  expect(screen.getByText("Mendengarkan percakapan…")).toBeTruthy();
  expect(screen.queryByText("antrean barayam ciledug tadi malem")).toBeNull();
});
it("shows the final result once the search and comments settle", () => {
  render(<SearchDetail initialSnapshot={finishedSnapshot()} />);
  expect(screen.getByRole("heading", { level: 1, name: /cari "barayam"/ })).toBeTruthy();
  expect(screen.getByText("antrean barayam ciledug tadi malem")).toBeTruthy();
});
it("shows the error for a failed search with comments pending", () => {
  const failed = { ...finishedSnapshot(), search: { ...finishedSnapshot().search, status: "failed", commentStatus: "pending", errorCode: "deadline" } };
  render(<SearchDetail initialSnapshot={failed} />);
  expect(screen.getByText(/Waktu pencarian habis/)).toBeTruthy();
  expect(screen.queryByText("Mendengarkan percakapan…")).toBeNull();
});
it("shows the timeout state for an old running search", () => {
  const old = snapshot(); old.search.startedAt = new Date(0).toISOString();
  render(<SearchDetail initialSnapshot={old} now={new Date(90_001).toISOString()} />);
  expect(screen.getByText("Pencarian terlalu lama")).toBeTruthy();
});
```

Add a `useSearchPoll` test: `enabled:false` does not call `fetch`.

- [ ] **Step 2: Run to verify failures**

Run: `cd apps/web && npx vitest run src/components/monitor/cari/search-screen.test.tsx`
Expected: FAIL on loading/timeout.

- [ ] **Step 3: Implement the gate**

- Add `enabled` to `useSearchPoll`; when false, skip the interval and refresh tick.
- In `SearchDetail`, compute `mountedAt`, `recheckUntil`, `isMobile`, `initialFinal` from `props.initialSnapshot`, and `readiness = cariReadiness(...)`.
- `phase === "loading"`: return `<SearchLoading .../>`; keep the detail ref for scroll.
- `phase === "timeout"`: return `<SearchTimeout ... onRecheck={() => { setRecheckUntil(Date.now() + CARI_RECHECK_MS); refresh(); }} onRerun={() => start({ query, filters })} />`.
- `phase === "final"`: render the existing tree unchanged.
- `enabled={readiness.phase !== "timeout"}`.
- On recheck, clear the timeout state and re-arm the loader; do not start a new search.
- `Cari ulang` uses the existing `start` and copy notes the credit use.

- [ ] **Step 4: Run the tests**

Run: `cd apps/web && npx vitest run src/components/monitor/cari/search-screen.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/monitor/cari/use-search-poll.ts apps/web/src/components/monitor/cari/search-screen.tsx apps/web/src/components/monitor/cari/search-timeout.tsx apps/web/src/components/monitor/cari/search-screen.test.tsx
git commit -m "feat(cari): gate results behind final readiness"
```

---

### Task 6: Loading-to-final transition and focus

**Files:**
- Modify: `apps/web/src/components/monitor/cari/search-screen.tsx`
- Modify: `apps/web/src/components/monitor/cari/results-list.tsx`
- Modify: `apps/web/src/components/monitor/cari/search-screen.test.tsx`
- Modify: `apps/web/src/components/monitor/cari/results-list.test.tsx`

**Interfaces:**
- `SearchDetail` uses `AnimatePresence mode="wait" initial={false}`; loader exits 220ms, final enters 360ms with `opacity` + 8px `y`.
- `ResultsList` accepts `reveal?: boolean`; only the first final render passes true.

- [ ] **Step 1: Write the failing focus test**

```tsx
it("moves focus to the result heading once the final view opens", async () => {
  render(<SearchDetail initialSnapshot={finishedSnapshot()} />);
  await waitFor(() => expect(document.activeElement?.textContent).toContain('cari "barayam"'));
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd apps/web && npx vitest run src/components/monitor/cari/search-screen.test.tsx`
Expected: FAIL (focus stays on body).

- [ ] **Step 3: Implement the transition**

- Wrap the final tree in `motion.div` keyed by phase; use `useReducedMotion` to zero durations.
- Add `tabIndex={-1}` and a ref to the final `<h1>`; focus it once when entering final, not on poll updates.
- `ResultsList` wraps each `article` in `motion.article` with a 24ms stagger only when `reveal` is true; existing `article` id/tabIndex/focus styles remain.
- No re-stagger when the summary or questions update.

- [ ] **Step 4: Run the tests**

Run: `cd apps/web && npx vitest run src/components/monitor/cari/search-screen.test.tsx src/components/monitor/cari/results-list.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/monitor/cari/search-screen.tsx apps/web/src/components/monitor/cari/results-list.tsx apps/web/src/components/monitor/cari/search-screen.test.tsx apps/web/src/components/monitor/cari/results-list.test.tsx
git commit -m "feat(cari): animate the final view and focus results"
```

---

### Task 7: Cari visual pass — cards, panels, landing

**Files:**
- Modify: `apps/web/src/components/monitor/cari/results-list.tsx`
- Modify: `apps/web/src/components/monitor/cari/ai-summary.tsx`
- Modify: `apps/web/src/components/monitor/cari/ask-panel.tsx`
- Modify: `apps/web/src/components/monitor/cari/progress-panel.tsx`
- Modify: `apps/web/src/components/monitor/cari/search-form.tsx`
- Modify: `apps/web/src/components/monitor/cari/search-screen.tsx` (landing/search receipt)
- Test: existing Cari tests; add class assertions only where structure matters.

**Interfaces:**
- No prop/API changes. Final result anatomy is unchanged.

- [ ] **Step 1: Apply the card/panel treatment**

- Result container: `rounded-[20px] border border-border bg-surface`, 1px hairline; rows keep dividers.
- Result title: `font-heading text-[16px] font-medium leading-snug`; body `text-[15px] leading-6`; metadata 12px.
- Thumbnail: `rounded-[14px] border border-border`; reply blocks `rounded-[12px] bg-surface-subtle`.
- Chips/pills: warm surface, 10px radius, active blue tint; 44px targets unchanged.
- Summary/Ask/Progress panels: 18px radius, warm surface, new shadow tokens.
- Landing: Funnel Display hero, warm example cards, new search input/button treatment; no structural changes.

- [ ] **Step 2: Run the Cari suite**

Run: `cd apps/web && npx vitest run src/components/monitor/cari`
Expected: PASS; update only tests that assert old class names.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/monitor/cari
git commit -m "feat(cari): apply the warm card and landing visuals"
```

---

### Task 8: Verification

**Files:**
- Test: `apps/web/src/components/monitor/cari/search-loading.test.tsx` (reduced motion)
- Test: `apps/web/src/components/monitor/cari/search-screen.test.tsx` (mobile summary gate)
- Playwright script under `/tmp` (not committed) for screenshots and axe.

- [ ] **Step 1: Add the mobile summary gate test**

Stub `matchMedia` to mobile; render a finished search with `summaryStatus:"running"` and comments done; assert loading, not final. Then set summary done and rerender; assert final.

- [ ] **Step 2: Add the reduced-motion test**

Mock `useReducedMotion` to `true`; render `SearchLoading`; assert the text/steps remain and no animation-only state is required. (The rings may render statically.)

- [ ] **Step 3: Run the full web suite**

Run: `cd apps/web && npx vitest run --maxWorkers=2`
Expected: 0 failures.

- [ ] **Step 4: Typecheck, lint, build**

Run: `cd /data/ELVsentiment && npm run typecheck --prefix apps/web && npm run lint --prefix apps/web && npm run build --prefix apps/web`
Expected: typecheck pass, lint 0 errors (pre-existing seed warning allowed), build exit 0.

- [ ] **Step 5: Playwright/axe at 320/390/768/1280**

Verify:
- loading screen visible for a running search; no result text;
- final view appears once; no layout shift on desktop summary update;
- mobile waits for summary;
- timeout screen for an old search; retry/back;
- reduced-motion emulation still shows all text;
- axe 0 violations on loading, final, and timeout;
- no horizontal scroll.

- [ ] **Step 6: Commit any test-only follow-ups**

```bash
git add apps/web/src/components/monitor/cari
git commit -m "test(cari): cover mobile readiness and reduced motion"
```

---

## Self-Review Notes

- **Spec coverage:** tokens/fonts/logo (Task 1), shell (2), readiness (3), loading (4), gate/timeout (5), transition/focus (6), cards/landing (7), verification (8).
- **Frozen result structure:** Tasks 6–7 change wrappers/classes only; no field/order/layout changes.
- **Mobile summary:** readiness task tests it; Task 8 verifies in the browser.
- **Failed/old-running/timeout:** Task 3 and Task 5 tests pin the edge cases.
- **Settled progress:** Task 3 helper and Task 4 aria test pin it.
- **Phase 2:** intentionally absent; follow the same token system later.
