# Cari Motion + Visual Refresh Design

**Status:** proposed, awaiting approval
**Date:** 2026-12-01
**Scope:** Phase 1 — shared visual tokens, shell, logo, Cari landing and search result experience
**Not in scope:** final-result structure, data model, server search behaviour, dashboard/Pantau screen layouts

## Intent

Make Cari feel like a modern listening product instead of a dashboard with a spinner. The search should feel alive while it works, then arrive as one finished view. The visual system should feel warmer and more editorial without losing the existing blue identity. The final result layout is already right; only its surface, type, colour, logo, and motion change.

## Goals

- A hybrid visual identity: warm paper surfaces, ink text, blue as the product accent, Instrument Sans for UI, Funnel Display for display type, a new sonar wordmark.
- Cari renders **only the final view**. No partial result cards, no messy-to-tidied layout shifts.
- A deliberate loading stage that uses real source/step progress, real elapsed time, and a sonar/source animation. It must feel alive without fake progress.
- One smooth transition from loading to final; the final layout is stable from its first frame.
- Phase 1 updates shared tokens, shell, logo, Cari landing/search, and Cari result visuals. Phase 2 applies the same system to dashboard, Pantau, onboarding, auth, projects, settings, empty states, and charts.
- Respect reduced motion, 44px targets, contrast, keyboard focus, and screen readers.

## Non-goals

- No change to result ordering, fields, filters, source tabs, summary placement, two-column layout, card structure, or copy unless a visual label needs it.
- No new search features, no server changes beyond the client-side final-view gate, no new data.
- No skeleton result cards. The user explicitly chose a finished view only.
- No infinite loader, no fake progress, no full-screen takeover of the sidebar.
- No dark mode, marketing site, or Mello clone.
- No app-wide layout redesign in Phase 1; global tokens will change surfaces/type, but screen structure waits for Phase 2.

## Anti-goals

- A loader that hides errors or keeps spinning after the search failed.
- Layout shift when the AI summary or AskPanel appears.
- Decorative motion that does not communicate state.
- Hiding partial results forever after a timeout; the cap must resolve to a clear state.
- Shipping fonts that flash or shift layout; use `next/font`.

## Approaches Considered

1. **Full Mello-style identity now.** Strong visual change, but throws away the blue identity and risks a large all-screen rewrite. Rejected.
2. **Motion-only polish.** Cheapest, but leaves the cold grey surfaces and generic logo untouched. Rejected.
3. **Hybrid identity + phased rollout + `motion`.** Warm neutrals, blue accent, new type/logo, final-only loading, Cari first. **Chosen.**
4. **Streaming result cards with skeletons.** Faster first content, but creates exactly the messy-to-tidied transition the user rejected. Rejected.
5. **Final-only with a deliberate loading stage.** Longer time to first result, but a stable, finished arrival. **Chosen.** The loading stage must earn the wait with real progress.

## Visual System

### Palette

| Token | Value | Use |
|---|---|---|
| `--background` | `#F6F2EA` | warm paper page |
| `--surface` | `#FFFDF8` | cards, panels |
| `--surface-subtle` | `#F1ECE2` | inset/reply surfaces |
| `--foreground` | `#17181C` | ink |
| `--muted-foreground` | `#6B665D` | metadata |
| `--border` | `#E7DFD2` | hairline borders |
| `--input-border` | `#B8AE9E` | form borders |
| `--primary` | `#1D4ED8` | actions, links, active state |
| `--primary-foreground` | `#FFFFFF` | on blue |
| `--info-bg` | `#EEF2FF` | selected pills, active nav |
| `--sidebar` | `#F2EDE4` | sidebar surface |
| `--sidebar-border` | `#E2D9CA` | sidebar edge |
| `--positif` / bg | `#18794E` / `#EAF6EF` | positive |
| `--negatif` / bg | `#B42318` / `#FDEEEC` | negative |
| `--netral` / bg | `#5F5A52` / `#F1ECE3` | neutral |
| `--warning` / bg | `#9A5B13` / `#FFF4E5` | warning |

Blue stays the brand/action colour. Warm neutrals replace the cool slate surfaces. Sentiment colours remain semantic; do not use them as decoration.

### Typography

- UI/body: **Instrument Sans** (`--font-instrument`), weights 400/500/600.
- Display/headings/wordmark: **Funnel Display** (`--font-funnel`), weights 400/500/600.
- Mono: **Geist Mono** (existing) for timestamps, counts, IDs.
- Body reading size 16px where the result text is read; UI labels 13–15px; page H1 32–40px; card titles 16–18px.
- Headings use `font-heading`, tracking `-0.02em`; Funnel Display at 500, not 700, for the editorial feel.
- Use `next/font` with `display: "swap"`; no layout shift.

### Radii, borders, shadows

- Panels/cards: 18px radius, 1px `--border`, surface background.
- Result list outer container: 20px radius; rows separated by hairline borders, not nested cards.
- Controls/chips: 10px or pill.
- At rest: no heavy shadow, only a 1px inset highlight. Hover: `0 10px 30px -18px rgba(23,24,28,.35)` and `translateY(-1px)`.
- Focus: 2px blue outline with 2px offset, visible on every interactive element.

### Logo and wordmark

- New sonar mark: a central dot with two concentric arcs opening right, drawn in blue (`currentColor`) at 2px stroke, inside a 30×30 rounded tile.
- Tile: 10px radius, warm surface, 1px `--border`, a soft inner highlight, and a **3px outer ring** at 12% blue. The border/ring is part of the mark, not a plain blue square.
- Hover/focus: ring becomes 30% blue; no bounce.
- Wordmark: “Sentiment Monitor” in Funnel Display 600, 15px, `-0.02em`; optional blue dot after “Monitor” is **not** used.
- The same component is used in the sidebar, mobile header, auth screen, and onboarding. Size variants: 30px tile sidebar/header, 36px auth.

### Card treatment (visual only)

- Keep every field, order, thumbnail, title, body, metadata, reply block, Tinjau action, and summary position exactly as today.
- Result container becomes a warm 20px surface with a hairline border; rows keep the current divider rhythm.
- Result title: Funnel Display 500, 16–18px; body: Instrument Sans 15/24; metadata 12px.
- Thumbnail tiles: 14px radius, 1px border, warm placeholder; platform logo ring stays.
- Sentiment chips: soft tinted pills; text plus colour, never colour alone.
- Reply blocks: `--surface-subtle` inset with 12px radius, no shadow.
- Buttons: blue primary, 10px radius, 44px min height; secondary warm outline.
- Sidebar: warm surface, 1px edge, active item blue-tinted pill; project switcher/credit card use the same surface/border language.
- Page headers: Funnel Display 30–34px; body Instrument Sans.

## Cari Loading Experience

### State model

- `finalReady` when:
  - the search status is `failed` (terminal: bypass comments entirely), **or**
  - the search status is `succeeded`/`partial` **and** comment status is not `pending`/`running` (or is absent), **and**
  - on viewports below 1024px, the AI summary is settled (`done`, `failed`, `skipped`, `insufficient`) as well. Desktop can open the final two-column layout while the summary fills its fixed 340px column.
- `legacyEvidence` searches bypass the loader and render the final view immediately.
- If the initial snapshot is already final, render final immediately (subject to the mobile summary rule).
- Minimum loader display: **800ms** from mount, so a fast search does not flash. This applies only to fresh searches.
- Hard cap: **90s from `search.startedAt`**. If the search/comments (and summary on mobile) are still not settled, replace the loader with a terminal “Pencarian terlalu lama” state and actions. Never spin forever.
- Opening an old running search whose `startedAt` is already past the cap shows the cap state immediately; no second 90s wait.
- Polling failure shows a “Koneksi terputus. Mencoba lagi…” line inside the loader; the cap still applies.
- If the search fails, settle to the existing error state after the minimum display; no waiting for comments and no later reply blocks.
- The 90s cap is a hard stop for polling. “Periksa lagi” resumes polling the **same** search without spending a new credit; “Cari ulang” starts a new search and must state that it uses a credit.


### Loading screen

- Content-area takeover; sidebar and workspace header remain.
- Warm paper background with a very subtle dot/grain radial texture (CSS only).
- Header: Funnel Display “Mendengarkan percakapan…” with the query in a warm pill beneath it.
- Centre: a 120–160px sonar mark; three rings pulse slowly; source tiles (Threads, Instagram, TikTok, X, YouTube, Facebook, Reddit, LinkedIn) sit around it and spring in as their state becomes answered/failed. On mobile, a 4×2 tile grid below the sonar.
- Real step rail below: “Mencari sumber”, “Membaca balasan”, “Menyusun ringkasan”, each with live status and a check when done. Summary can remain “Menyusun…” while the final view opens on desktop.
- Real progress bar from **settled sources** (`answered + failed + unavailable`) so a partial search reaches completion. The receipt keeps the honest “N dari M sumber menjawab” count; the bar’s accessible label says “selesai”, not “menjawab”.
- Elapsed seconds from `startedAt`. No fabricated percentage.
- A compact source list shows each source’s state and result count; failed sources use the warning colour and text.
- No result skeletons, no result cards.

### Timeout state

- Terminal screen, not a degraded result layout: warm paper, the query, “Pencarian terlalu lama”, the last known source/step state, “Periksa lagi” (same search, no new credit), and “Cari ulang” (new search, credit notice).
- No result cards are shown from the timed-out attempt.
- “Periksa lagi” resumes polling and re-arms the loader for one more short window; it does not create a new search.


### Motion

- Add `motion` (Framer Motion) 14.x, imported from `motion/react`.
- Loader: sonar rings 2.4s ease-in-out loop; source tiles spring in at 20ms stagger; step checks scale/fade 180ms; progress bar spring 400ms.
- Loading → final: `AnimatePresence mode="wait"`; loader exits 220ms (opacity/scale 0.98), final enters 360ms (opacity + 8px rise).
- Final cards: 24ms stagger on first final render only; no re-stagger on poll or summary update.
- Summary card: desktop reserves the fixed 340px column and crossfades content in place; mobile waits for the summary before entering the final layout, so the card never grows above the results.
- Use transform/opacity only for continuous motion; no canvas/WebGL.
- `prefers-reduced-motion`: no pulse/spring/stagger; static rings, instant progress changes, 0ms transitions. All state remains visible as text.

### Accessibility

- Loader has `role="status"`/polite live region announcing step changes, not every poll.
- On final ready, move focus to the results heading (`tabIndex={-1}`) once; announce “Hasil pencarian siap”.
- Source/step states always include text; colour is secondary.
- Sonar is `aria-hidden`; the textual steps carry the meaning.
- 44×44 targets; contrast verified for warm surfaces.
- Reduced motion fully supported.

## Phase 1 Scope

1. Add `motion`; add Instrument Sans + Funnel Display via `next/font`; replace Inter.
2. Replace global tokens, radii, shadows, and typography in `globals.css`.
3. Replace `Wordmark` with the sonar mark + Funnel Display wordmark; apply in sidebar/mobile header/auth/onboarding.
4. Restyle the shared shell (sidebar, mobile header/drawer, page background) without changing navigation structure.
5. Restyle Cari landing/search form, result loading screen, final transition, result cards, summary/Ask panels, filters/chips, empty/error states.
6. Add the final-view gate and loading component; keep polling/server behaviour unchanged.
7. Add tests for readiness/minimum/cap, reduced motion, no results before ready, and final transition. Playwright at 320/390/768/1280 + axe.

Phase 2 (later): dashboard, Pantau lists/details, onboarding, auth, projects, settings, charts, remaining empty states, using the same tokens.

## References

- [Mello](https://mello.aruno.studio/) — Instrument Sans + Funnel Display, warm white, restrained editorial hierarchy.
- [AirOps analyzing checklist](https://mobbin.com/screens/0a9b3407-3578-4f6b-b18b-b6d9ae306fc4) — real step progress during AI work.
- [Pin loading](https://mobbin.com/screens/f63970d8-347b-4334-8b4a-e952d6c3fb46) — centered progress with calm copy.
- [Perplexity searching/thinking](https://mobbin.com/screens/75d9f23e-7934-44c7-b1fd-77a77ba712e6) — source rows and a live thinking state.
- [Elicit synthesizing findings](https://mobbin.com/screens/232b3136-ccbb-42e7-a45c-412ea436f330) — step rail and final report.
- [Hotjar sentiment cards](https://mobbin.com/screens/493109f8-cc4d-4354-96d1-fbe5175986d7) — calm sentiment density.
- [Searchable sentiment](https://mobbin.com/screens/a7e27925-e82f-4513-9541-d7a1e11c6705) — score/card composition.

## Calls Left to the Builder

- Exact SVG geometry for the sonar mark and its small-size optical tuning.
- Exact sonar/source-tile positions and mobile arrangement.
- Whether the loading source list is always visible or collapsed on short viewports.
- Exact spring values within the stated ranges.
- Phase 2 screen order and chart restyling details.
