// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ChartPoint } from "@/monitor/dashboard";
import { CompositionChart, TrendChart } from "./charts";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
afterEach(cleanup);

const points: ChartPoint[] = [
  { date: "2026-11-29", label: "29 Nov", positif: 2, netral: 1, negatif: 0, total: 3, score: 67, attention: 0 },
  { date: "2026-11-30", label: "30 Nov", positif: 1, netral: 0, negatif: 1, total: 2, score: 0, attention: 1 },
];

describe("sentiment charts", () => {
  it("labels the trend lines with text as well as colour", () => {
    render(<TrendChart points={points} periodLabel="7 hari" />);
    const legend = screen.getByRole("list", { name: "Legenda tren sentimen" });
    expect(legend.textContent).toContain("Positif");
    expect(legend.textContent).toContain("Netral");
    expect(legend.textContent).toContain("Negatif");
  });

  it("summarizes many missing chart days instead of listing every date", () => {
    const many: ChartPoint[] = Array.from({ length: 10 }, (_, index) => ({
      date: `2026-11-${String(index + 1).padStart(2, "0")}`,
      label: `${index + 1} Nov`,
      positif: index === 0 ? 1 : null,
      netral: index === 0 ? 0 : null,
      negatif: index === 0 ? 0 : null,
      total: index === 0 ? 1 : null,
      score: index === 0 ? 100 : null,
      attention: 0,
    }));
    render(<TrendChart points={many} periodLabel="30 hari" />);
    expect(screen.getByText(/Tidak ada data pada 9 hari dalam rentang ini/)).toBeTruthy();
    expect(screen.queryByText(/10 Nov/)).toBeNull();
  });

  it("hides the decorative donut internals from assistive technology", () => {
    const { container } = render(<CompositionChart positif={2} netral={1} negatif={1} />);
    const chart = screen.getByRole("img", { name: "Komposisi sentimen" });
    expect(chart.querySelector("[inert]")).toBeTruthy();
    expect(container.querySelectorAll('[role="img"]').length).toBe(1);
  });
});
