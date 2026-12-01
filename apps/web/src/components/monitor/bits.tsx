import type { ReactNode } from "react";
import { cn } from "cn";
import { describeChange, formatNumber, formatSigned } from "@/monitor/format";
import { MANUAL_ROUTE_LABEL, type PresentedManualRoute } from "@/monitor/present";
import { SOURCE_NAME, type SourceId } from "@/monitor/sources";

export function ManualRouteTag({ destination }: Pick<PresentedManualRoute, "destination">) {
  return (
    <span className="inline-flex items-center rounded-full border border-primary/15 bg-info-bg px-2 py-0.5 text-xs font-medium text-primary">
      Rute manual: {MANUAL_ROUTE_LABEL[destination]}
    </span>
  );
}

export function SonarMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 30 30"
      fill="none"
      data-sonar-mark
      aria-hidden="true"
      className={className}
    >
      <circle cx="8.5" cy="15" r="2.4" fill="currentColor" />
      <path d="M13.2 9.6a7.6 7.6 0 0 1 0 10.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M17.4 6.4a12.2 12.2 0 0 1 0 17.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid size-[30px] place-items-center rounded-[10px] border border-border bg-surface text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] ring-[3px] ring-primary/10">
        <SonarMark size={22} />
      </span>
      <span className="font-heading text-[15px] font-semibold tracking-[-0.02em] text-foreground">Sentiment Monitor</span>
    </span>
  );
}

export function Panel(props: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      data-slot="card"
      className={cn(
        "flex min-w-0 flex-col rounded-[14px] border border-border bg-surface p-4 shadow-card lg:p-5",
        props.className,
      )}
    >
      {(props.title || props.actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {props.title ? <h2 className="text-[15px] font-semibold leading-6 text-foreground">{props.title}</h2> : null}
            {props.subtitle ? <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{props.subtitle}</p> : null}
          </div>
          {props.actions}
        </header>
      )}
      <div className="min-w-0 flex-1">{props.children}</div>
      {props.footer ? <footer className="mt-4 border-t border-border pt-3">{props.footer}</footer> : null}
    </section>
  );
}

export function PageHeader(props: { title: string; subtitle?: string; meta?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{props.title}</h1>
        {props.subtitle ? <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{props.subtitle}</p> : null}
        {props.meta ? <p className="mt-2 text-[13px] text-muted-foreground">{props.meta}</p> : null}
      </div>
      {props.actions ? (
        <div data-page-actions className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 lg:w-auto">
          {props.actions}
        </div>
      ) : null}
    </div>
  );
}

export function EmptyState(props: { title: string; body: string; action?: ReactNode; note?: string }) {
  return (
    <Panel>
      <div className="flex flex-col items-center px-4 py-12 text-center">
        <h2 className="text-[15px] font-semibold text-foreground">{props.title}</h2>
        <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{props.body}</p>
        {props.action ? <div className="mt-6">{props.action}</div> : null}
        {props.note ? <p className="mt-4 text-xs text-muted-foreground">{props.note}</p> : null}
      </div>
    </Panel>
  );
}

export function Sparkline(props: { values: Array<number | null>; className?: string }) {
  const nums = props.values.filter((value): value is number => value !== null);
  if (nums.length < 2) return null;
  const width = 96;
  const height = 36;
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const step = width / (props.values.length - 1);
  let path = "";
  let started = false;
  props.values.forEach((value, index) => {
    if (value === null) {
      started = false;
      return;
    }
    const x = index * step;
    const y = height - 3 - ((value - min) / span) * (height - 6);
    path += `${started ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)} `;
    started = true;
  });
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={props.className} aria-hidden="true">
      <path d={path.trim()} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ChangeLine(props: { change: number | null; higherIsBetter: boolean; periodLabel: string; unit?: string }) {
  const described = describeChange(props.change, props.higherIsBetter);
  if (props.change === null || described.direction === null) {
    return <p className="mt-3 text-[12.5px] text-muted-foreground">Belum ada pembanding</p>;
  }
  const tone =
    described.tone === "good"
      ? "bg-positif-bg text-positif"
      : described.tone === "bad"
        ? "bg-negatif-bg text-negatif"
        : "bg-surface-subtle text-netral";
  const amount = `${props.change > 0 ? "+" : props.change < 0 ? "−" : ""}${formatNumber(Math.abs(props.change))}${props.unit ? ` ${props.unit}` : ""}`;
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12.5px] text-muted-foreground">
      <span className={cn("inline-flex h-5 items-center rounded-md px-1.5 font-medium tabular-nums", tone)}>{amount}</span>
      <span>{described.direction}</span>
      <span>dari {props.periodLabel}</span>
    </p>
  );
}

export function ScoreValue(props: { value: number | null }) {
  if (props.value === null) return <span className="text-[32px] font-semibold leading-none tracking-tight text-foreground">—</span>;
  return <span className="text-[32px] font-semibold leading-none tracking-tight tabular-nums text-foreground">{formatSigned(props.value)}</span>;
}

export function SentimentTag(props: { sentiment: "positive" | "neutral" | "negative" | "mixed" | null }) {
  if (!props.sentiment) return null;
  const map = {
    positive: { label: "Positif", className: "bg-positif-bg text-positif" },
    neutral: { label: "Netral", className: "bg-netral-bg text-netral" },
    negative: { label: "Negatif", className: "bg-negatif-bg text-negatif" },
    mixed: { label: "Campuran", className: "bg-warning-bg text-warning" },
  } as const;
  const item = map[props.sentiment];
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", item.className)}>{item.label}</span>;
}

const SOURCE_BADGE: Record<SourceId, string> = {
  x: "X",
  threads: "@",
  instagram: "IG",
  tiktok: "TT",
};

export function SourceMark(props: { source: SourceId }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
      <span className="grid size-4 place-items-center rounded-full bg-foreground text-[9px] font-semibold text-primary-foreground" aria-hidden="true">
        {SOURCE_BADGE[props.source]}
      </span>
      {SOURCE_NAME[props.source]}
    </span>
  );
}
