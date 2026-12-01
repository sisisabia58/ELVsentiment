// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SearchSnapshot } from "@/monitor/search/load";
import { SearchLoading } from "./search-loading";

let reducedMotion = false;

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return { ...actual, useReducedMotion: () => reducedMotion };
});

afterEach(() => {
  reducedMotion = false;
  cleanup();
});

const now = new Date("2026-12-01T00:00:10.000Z");

const snapshot = {
  search: {
    id: "s1",
    query: "barayam",
    intent: "phrase",
    filters: { dateWindow: "all", sort: "relevance", language: "all" },
    status: "running",
    summaryStatus: "pending",
    overallStance: null,
    errorCode: null,
    commentStatus: "running",
    createdAt: "2026-12-01T00:00:00.000Z",
    startedAt: "2026-12-01T00:00:00.000Z",
    finishedAt: null,
  },
  sources: [
    { platform: "threads", state: "answered", resultCount: 2, latencyMs: 1000, safeDetail: "ok", updatedAt: "2026-12-01T00:00:02.000Z" },
    { platform: "tiktok", state: "failed", resultCount: 0, latencyMs: null, safeDetail: "deadline", updatedAt: "2026-12-01T00:00:03.000Z" },
    { platform: "instagram", state: "searching", resultCount: 0, latencyMs: null, safeDetail: "", updatedAt: "2026-12-01T00:00:03.000Z" },
  ],
  totals: { sources: 3, done: 1, results: 2 },
  results: [{ id: "r1", text: "result text", platform: "threads" }],
  comments: [],
  ai: null,
  questions: [],
} as unknown as SearchSnapshot;

describe("search loading", () => {
  it("shows live steps and never shows result cards", () => {
    render(<SearchLoading snapshot={snapshot} now={now} isMobile={false} />);
    expect(screen.getByText("Mendengarkan percakapan…")).toBeTruthy();
    expect(screen.getByText(/barayam/)).toBeTruthy();
    expect(screen.getByText("Mencari sumber")).toBeTruthy();
    expect(screen.getByText("Membaca balasan")).toBeTruthy();
    expect(screen.getByText("Menyusun ringkasan")).toBeTruthy();
    expect(screen.queryByText("result text")).toBeNull();
  });

  it("uses settled sources for the progress bar", () => {
    render(<SearchLoading snapshot={snapshot} now={now} isMobile={false} />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("2");
    expect(bar.getAttribute("aria-valuemax")).toBe("3");
  });

  it("keeps every source state as text", () => {
    render(<SearchLoading snapshot={snapshot} now={now} isMobile />);
    expect(screen.getByText(/Threads/)).toBeTruthy();
    expect(screen.getAllByText(/Gagal/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Mencari/).length).toBeGreaterThan(0);
  });
});

describe("search loading announcements", () => {
  it("keeps the timer out of the live region", () => {
    render(<SearchLoading snapshot={snapshot} now={now} isMobile={false} />);
    const statuses = screen.getAllByRole("status");
    expect(statuses).toHaveLength(1);
    expect(statuses[0].className).toContain("sr-only");
    expect(statuses[0].textContent).not.toContain("dtk");
    expect(statuses[0].textContent).toContain("2 dari 3");
  });

  it("shows the reconnecting line when polling fails", () => {
    render(<SearchLoading snapshot={snapshot} now={now} isMobile={false} stale />);
    expect(screen.getByText("Koneksi terputus. Mencoba lagi…")).toBeTruthy();
  });

  it("keeps all eight source tiles off the sonar centre", () => {
    const platforms = ["threads", "instagram", "tiktok", "x", "youtube", "facebook", "reddit", "linkedin"];
    const many = {
      ...snapshot,
      sources: platforms.map((platform, index) => ({
        platform,
        state: index === 0 ? "answered" : index === 1 ? "failed" : "searching",
        resultCount: index === 0 ? 2 : 0,
        latencyMs: null,
        safeDetail: "",
        updatedAt: "2026-12-01T00:00:03.000Z",
      })),
      totals: { sources: 8, done: 1, results: 2 },
    } as unknown as SearchSnapshot;
    const { container } = render(<SearchLoading snapshot={many} now={now} isMobile={false} />);
    const tiles = [...container.querySelectorAll<HTMLElement>("[data-ring-slot]")];
    expect(tiles).toHaveLength(8);
    for (const tile of tiles) {
      expect(tile.style.left === "50%" && tile.style.top === "50%").toBe(false);
    }
  });
});

describe("search loading with reduced motion", () => {
  it("keeps every step readable without the ring animation", () => {
    reducedMotion = true;
    render(<SearchLoading snapshot={snapshot} now={now} isMobile={false} />);
    expect(screen.getByText("Mendengarkan percakapan…")).toBeTruthy();
    expect(screen.getByText("Mencari sumber")).toBeTruthy();
    expect(screen.getByText("Membaca balasan")).toBeTruthy();
    expect(screen.getByText("Menyusun ringkasan")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("2");
  });
});
