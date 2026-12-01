// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SearchSnapshot } from "@/monitor/search/load";
import { useSearchPoll } from "./use-search-poll";

const snapshot = {
  search: {
    id: "s1", query: "barayam", intent: "phrase",
    filters: { dateWindow: "all", sort: "relevance", language: "all" },
    status: "running", summaryStatus: "pending", overallStance: null, errorCode: null,
    createdAt: "2026-12-01T00:00:00.000Z", startedAt: "2026-12-01T00:00:00.000Z", finishedAt: null,
  },
  sources: [],
  totals: { sources: 0, done: 0, results: 0 },
  results: [],
  comments: [],
  ai: null,
  questions: [],
} as unknown as SearchSnapshot;

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useSearchPoll", () => {
  it("does not poll while disabled", () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderHook(() => useSearchPoll("s1", snapshot, { enabled: false, intervalMs: 10 }));
    act(() => vi.advanceTimersByTime(100));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
