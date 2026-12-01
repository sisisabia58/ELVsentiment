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

export type CariReadiness = {
  phase: CariPhase;
  settled: number;
  total: number;
  elapsedMs: number;
};

const FINISHED_SEARCH = new Set(["succeeded", "partial", "failed"]);
const SETTLED_SUMMARY = new Set(["done", "failed", "skipped", "insufficient"]);
const UNFINISHED_SOURCE = new Set(["queued", "searching"]);

export function settledSourceCount(sources: readonly { state: string }[]): number {
  return sources.filter((source) => !UNFINISHED_SOURCE.has(source.state)).length;
}

export function cariDeadline(input: {
  startedAt: string | null;
  mountedAt: number;
  recheckUntil?: number | null;
  capMs?: number;
}): number {
  const capMs = input.capMs ?? CARI_CAP_MS;
  const started = input.startedAt ? Date.parse(input.startedAt) : Number.NaN;
  return input.recheckUntil
    ?? (Number.isFinite(started) ? started + capMs : input.mountedAt + capMs);
}

export function cariTimedOut(input: {
  startedAt: string | null;
  mountedAt: number;
  now: number;
  recheckUntil?: number | null;
  capMs?: number;
}): boolean {
  return input.now > cariDeadline(input);
}

export function isCariFinal(input: Pick<CariReadinessInput, "status" | "commentStatus" | "summaryStatus" | "legacyEvidence" | "aiEnabled" | "isMobile">): boolean {
  if (input.legacyEvidence) return true;
  // Failed is terminal: never wait for comments or the summary, especially on mobile.
  if (input.status === "failed") return true;
  const searchFinished = FINISHED_SEARCH.has(input.status);
  const commentsFinished = !["pending", "running"].includes(input.commentStatus ?? "skipped");
  const summaryFinished = SETTLED_SUMMARY.has(input.summaryStatus ?? "skipped");
  const summaryBlocksMobile = input.isMobile && input.aiEnabled && !summaryFinished;
  return searchFinished
    && (input.status === "failed" || commentsFinished)
    && !summaryBlocksMobile;
}

export function cariReadiness(input: CariReadinessInput): CariReadiness {
  const total = input.sources.length;
  const settled = settledSourceCount(input.sources);
  const started = input.startedAt ? Date.parse(input.startedAt) : Number.NaN;
  const elapsedMs = Number.isFinite(started) ? Math.max(0, input.now - started) : 0;
  const result = { settled, total, elapsedMs };

  if (input.legacyEvidence) return { phase: "final", ...result };

  if (isCariFinal(input)) {
    const minLoaderMs = input.minLoaderMs ?? CARI_MIN_LOADER_MS;
    if (!input.initialFinal && input.now - input.mountedAt < minLoaderMs) {
      return { phase: "loading", ...result };
    }
    return { phase: "final", ...result };
  }

  if (cariTimedOut(input)) return { phase: "timeout", ...result };

  return { phase: "loading", ...result };
}
