"use client";

import { RefreshCw, SearchX } from "lucide-react";
import type { SnapshotSource } from "@/monitor/search/load";
import { platformName } from "./platform-tile";

export function SearchTimeout({
  query,
  sources,
  error,
  onRecheck,
  onRerun,
  rerunning,
}: {
  query: string;
  sources: SnapshotSource[];
  error?: string | null;
  onRecheck: () => void;
  onRerun: () => void;
  rerunning?: boolean;
}) {
  const failed = sources.filter((source) => source.state === "failed").length;
  return (
    <section role="alert" className="mt-5 min-w-0 rounded-[22px] border border-border bg-surface p-6 shadow-card sm:p-8">
      <span className="grid size-12 place-items-center rounded-2xl bg-warning-bg text-warning">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-heading text-[28px] font-medium leading-tight tracking-[-0.03em] text-foreground sm:text-[34px]">
        Pencarian terlalu lama
      </h1>
      <p className="mt-2 max-w-xl text-[15px] leading-6 text-muted-foreground">
        Kami belum menerima semua sumber untuk “{query}”. Hasil tidak ditampilkan setengah jadi.
        {failed > 0 ? ` ${failed} sumber sudah gagal.` : ""}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRecheck}
          className="workspace-feedback inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:brightness-95"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Periksa lagi
        </button>
        <button
          type="button"
          onClick={onRerun}
          disabled={rerunning}
          className="workspace-feedback inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-subtle disabled:opacity-60"
        >
          {rerunning ? "Memulai…" : "Cari ulang"}
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-[13px] text-negatif">{error}</p>
      ) : null}
      <p className="mt-3 text-[12px] text-muted-foreground">
        Periksa lagi melanjutkan pencarian yang sama. Cari ulang memakai 1 kredit.
      </p>
      {sources.length > 0 ? (
        <ul className="mt-6 grid gap-x-6 gap-y-1 border-t border-border pt-4 text-[12px] text-muted-foreground sm:grid-cols-2">
          {sources.map((source) => (
            <li key={source.platform} className="flex items-center justify-between gap-3 py-1">
              <span>{platformName(source.platform)}</span>
              <span className={source.state === "failed" ? "text-warning" : ""}>
                {source.state === "answered"
                  ? `Selesai · ${source.resultCount}`
                  : source.state === "failed"
                    ? "Gagal"
                    : source.state === "unavailable"
                      ? "Tidak tersedia"
                      : "Belum selesai"}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
