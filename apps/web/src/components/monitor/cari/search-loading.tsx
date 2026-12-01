"use client";

import { motion, useReducedMotion } from "motion/react";
import { Search } from "lucide-react";
import { cn } from "cn";
import type { SearchSnapshot } from "@/monitor/search/load";
import { settledSourceCount } from "@/monitor/search/readiness";
import { elapsedSeconds } from "./snapshot-format";
import { SonarMark } from "../bits";
import { PlatformTile, platformName } from "./platform-tile";

const STATE_LABEL: Record<string, string> = {
  answered: "Selesai",
  failed: "Gagal",
  unavailable: "Tidak tersedia",
  searching: "Mencari",
  queued: "Menunggu",
};

const RING_POSITIONS = [
  { left: "50%", top: "8%" },
  { left: "84%", top: "22%" },
  { left: "92%", top: "50%" },
  { left: "84%", top: "78%" },
  { left: "50%", top: "92%" },
  { left: "16%", top: "78%" },
  { left: "8%", top: "50%" },
  { left: "16%", top: "22%" },
];

function stepStatus(snapshot: SearchSnapshot, settled: number, total: number): { sources: string; comments: string; summary: string } {
  const search = snapshot.search;
  const comments = search.commentStatus ?? "skipped";
  const summary = search.summaryStatus ?? "skipped";
  return {
    sources: `${settled} dari ${total} sumber selesai`,
    comments: comments === "running" || comments === "pending"
      ? "Mengambil balasan teratas"
      : comments === "done"
        ? `Selesai · ${snapshot.comments.length} balasan`
        : comments === "failed"
          ? "Gagal mengambil balasan"
          : "Dilewati",
    summary: summary === "running" || summary === "pending"
      ? "Sedang menulis ringkasan"
      : summary === "done"
        ? "Selesai"
        : summary === "failed"
          ? "Gagal · hasil tetap tampil"
          : "Dilewati",
  };
}

export function SearchLoading({
  snapshot,
  now,
  isMobile,
  stale = false,
}: {
  snapshot: SearchSnapshot;
  now: Date;
  isMobile: boolean;
  stale?: boolean;
}) {
  const reduce = useReducedMotion();
  const total = snapshot.sources.length;
  const settled = settledSourceCount(snapshot.sources);
  const status = stepStatus(snapshot, settled, total);
  const elapsed = elapsedSeconds(snapshot, now);
  const sourcesBusy = snapshot.sources.some((source) => source.state === "queued" || source.state === "searching");
  const comments = snapshot.search.commentStatus ?? "skipped";
  const summary = snapshot.search.summaryStatus ?? "skipped";

  return (
    <section
      aria-label="Mencari percakapan"
      className="relative mt-5 min-w-0 overflow-hidden rounded-[22px] border border-border bg-surface px-5 py-10 shadow-card sm:px-8 sm:py-14"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(circle_at_1px_1px,var(--border)_1px,transparent_0)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />

      <p className="sr-only" role="status" aria-live="polite">
        {settled} dari {total} sumber selesai. {status.comments}. {status.summary}.
      </p>

      <div className="relative mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[12px] font-medium text-muted-foreground">
          <Search className="size-3.5 text-primary" aria-hidden="true" />
          Mencari di {total} sumber
        </span>
        <h1 className="mt-5 font-heading text-[30px] font-medium leading-tight tracking-[-0.03em] text-foreground sm:text-[38px]">
          Mendengarkan percakapan…
        </h1>
        <p className="mt-2 max-w-md text-[15px] leading-6 text-muted-foreground">
          Kami sedang membaca postingan, balasan, dan sinyal lain tentang{" "}
          <span className="font-medium text-foreground">“{snapshot.search.query}”</span>.
        </p>
        {stale ? (
          <p role="status" className="mt-3 text-[12px] font-medium text-warning">
            Koneksi terputus. Mencoba lagi…
          </p>
        ) : null}

        <div className="relative mt-8 grid size-56 place-items-center sm:size-64" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <motion.span
              key={index}
              className="absolute rounded-full border border-primary/25"
              style={{ width: 64 + index * 42, height: 64 + index * 42 }}
              animate={reduce ? undefined : { scale: [0.94, 1.04, 0.94], opacity: [0.35, 0.7, 0.35] }}
              transition={reduce ? undefined : { duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: index * 0.3 }}
            />
          ))}
          <span className="relative grid size-20 place-items-center rounded-[22px] border border-border bg-surface text-primary shadow-float">
            <SonarMark size={48} />
          </span>
          {!isMobile ? snapshot.sources.slice(0, 8).map((source, index) => (
            <span
              key={source.platform}
              data-ring-slot={index}
              className="absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl border border-border bg-surface shadow-card"
              style={RING_POSITIONS[index]}
            >
              <PlatformTile platform={source.platform} size={24} />
            </span>
          )) : null}
        </div>

        {isMobile ? (
          <div aria-hidden="true" className="mt-6 grid w-full grid-cols-4 gap-2">
            {snapshot.sources.slice(0, 8).map((source) => (
              <div key={source.platform} className="flex flex-col items-center gap-1 rounded-xl border border-border bg-surface-subtle px-1 py-2">
                <PlatformTile platform={source.platform} size={22} />
                <span className="text-[10px] font-medium text-muted-foreground">{STATE_LABEL[source.state] ?? source.state}</span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-8 w-full max-w-md">
          <div className="flex items-baseline justify-between gap-3 text-left">
            <p className="text-[13px] font-medium text-foreground">{settled} dari {total} sumber selesai</p>
            <p className="text-[12px] tabular-nums text-muted-foreground">{elapsed === null ? "…" : `${elapsed} dtk`}</p>
          </div>
          {total > 0 ? (
            <div
              role="progressbar"
              aria-label="Sumber selesai"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={settled}
              className="mt-2 h-2 overflow-hidden rounded-full bg-surface-subtle"
            >
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={false}
                animate={{ width: `${(settled / total) * 100}%` }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 22 }}
              />
            </div>
          ) : null}
        </div>

        <ol className="mt-7 grid w-full gap-2 text-left sm:grid-cols-3">
          {[
            { label: "Mencari sumber", value: status.sources, done: !sourcesBusy && settled === total, active: sourcesBusy },
            { label: "Membaca balasan", value: status.comments, done: comments === "done" || comments === "skipped", active: comments === "running" || comments === "pending" },
            { label: "Menyusun ringkasan", value: status.summary, done: summary === "done" || summary === "skipped" || summary === "insufficient", active: summary === "running" || summary === "pending" },
          ].map((step) => (
            <li key={step.label} className="rounded-xl border border-border bg-surface-subtle/70 px-3 py-2.5">
              <p className="text-[12px] font-semibold text-foreground">{step.label}</p>
              <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">{step.value}</p>
            </li>
          ))}
        </ol>

        <ul className="mt-5 grid w-full gap-x-4 gap-y-1 text-left text-[11px] text-muted-foreground sm:grid-cols-2">
          {snapshot.sources.map((source) => (
            <li key={source.platform} className="flex min-w-0 items-center justify-between gap-2 border-b border-border/60 py-1.5">
              <span className="min-w-0 truncate">{platformName(source.platform)}</span>
              <span className={cn("shrink-0 tabular-nums", source.state === "failed" ? "text-warning" : "")}>
                {STATE_LABEL[source.state] ?? source.state}
                {source.state === "answered" ? ` · ${source.resultCount}` : ""}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
