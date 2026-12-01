import { describe, expect, it } from "vitest";
import { CARI_CAP_MS, cariReadiness, settledSourceCount, type CariReadinessInput } from "./readiness";

const now = 1_000_000;
const base: CariReadinessInput = {
  status: "running",
  commentStatus: "pending",
  summaryStatus: "pending",
  aiEnabled: true,
  isMobile: false,
  initialFinal: false,
  startedAt: new Date(now - 5_000).toISOString(),
  mountedAt: now - 5_000,
  now,
  sources: [
    { state: "answered" },
    { state: "searching" },
    { state: "queued" },
  ],
};

describe("cari readiness", () => {
  it("treats failed as terminal even when comments are still pending", () => {
    expect(cariReadiness({ ...base, status: "failed", commentStatus: "pending" }).phase).toBe("final");
  });

  it("treats a failed search as terminal on mobile before the summary settles", () => {
    expect(cariReadiness({
      ...base,
      status: "failed",
      commentStatus: "pending",
      summaryStatus: "pending",
      isMobile: true,
    }).phase).toBe("final");
  });

  it("waits for comments on a successful search", () => {
    expect(cariReadiness({ ...base, status: "succeeded", commentStatus: "running" }).phase).toBe("loading");
  });

  it("opens desktop final while the summary is still running", () => {
    expect(cariReadiness({
      ...base,
      status: "succeeded",
      commentStatus: "done",
      summaryStatus: "running",
      isMobile: false,
    }).phase).toBe("final");
  });

  it("waits for the summary on mobile", () => {
    expect(cariReadiness({
      ...base,
      status: "succeeded",
      commentStatus: "done",
      summaryStatus: "running",
      isMobile: true,
    }).phase).toBe("loading");
  });

  it("opens mobile final once the summary settles", () => {
    expect(cariReadiness({
      ...base,
      status: "succeeded",
      commentStatus: "done",
      summaryStatus: "failed",
      isMobile: true,
    }).phase).toBe("final");
  });

  it("times out an old running search from startedAt", () => {
    expect(cariReadiness({
      ...base,
      startedAt: new Date(0).toISOString(),
      now: CARI_CAP_MS + 1,
    }).phase).toBe("timeout");
  });

  it("lets Periksa lagi re-arm a 30s window", () => {
    expect(cariReadiness({
      ...base,
      startedAt: new Date(0).toISOString(),
      now: CARI_CAP_MS + 1,
      recheckUntil: CARI_CAP_MS + 30_000,
    }).phase).toBe("loading");
  });

  it("keeps a fresh final search on the loader for 800ms", () => {
    expect(cariReadiness({
      ...base,
      status: "succeeded",
      commentStatus: "done",
      mountedAt: now - 200,
      now,
    }).phase).toBe("loading");
  });

  it("renders an already-final initial search immediately", () => {
    expect(cariReadiness({
      ...base,
      status: "succeeded",
      commentStatus: "done",
      initialFinal: true,
      mountedAt: now - 100,
      now,
    }).phase).toBe("final");
  });

  it("renders legacy evidence immediately", () => {
    expect(cariReadiness({
      ...base,
      legacyEvidence: true,
      status: "running",
      commentStatus: "pending",
    }).phase).toBe("final");
  });

  it("counts settled sources, not only answered ones", () => {
    expect(settledSourceCount([
      { state: "answered" },
      { state: "failed" },
      { state: "unavailable" },
      { state: "searching" },
    ])).toBe(3);
  });

  it("reports settled and total counts", () => {
    expect(cariReadiness(base)).toMatchObject({ settled: 1, total: 3 });
  });
});
