// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LogoutForm } from "@/components/logout-form";
import { WorkspaceShell } from "./shell";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const baseProps = {
  active: "/cari",
  projectId: "p1",
  projectName: "QA Test Brand",
  projects: [{ id: "p1", name: "QA Test Brand", initials: "QT" }],
  accountName: "QA Release",
  accountEmail: "qa@example.com",
  initials: "QR",
  attention: 0,
  uncertain: 0,
};

describe("cari sekarang navigation", () => {
  it("shows Cari sekarang and Riwayat pencarian only when enabled", () => {
    const { rerender } = render(
      <WorkspaceShell {...baseProps} searchEnabled admin={false}>
        <p>Konten</p>
      </WorkspaceShell>,
    );
    expect(screen.getByText("Cari sekarang")).toBeTruthy();
    expect(screen.getByText("Riwayat pencarian")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Cari sekarang" }).getAttribute("href")).toBe("/cari");
    expect(screen.getByRole("link", { name: "Riwayat pencarian" }).getAttribute("href")).toBe("/cari/riwayat");
    expect(screen.getByText("Kredit pencarian")).toBeTruthy();
    expect(screen.getByText("1 kredit")).toBeTruthy();
    expect(screen.getByText("1 kredit per pencarian")).toBeTruthy();
    expect(screen.queryByText(/per pertanyaan/)).toBeNull();

    rerender(
      <WorkspaceShell {...baseProps} searchEnabled={false} admin={false}>
        <p>Konten</p>
      </WorkspaceShell>,
    );
    expect(screen.queryByText("Cari sekarang")).toBeNull();
    expect(screen.queryByText("Riwayat pencarian")).toBeNull();
  });

  it("shows the per-question credit line only when AI answers are enabled", () => {
    render(
      <WorkspaceShell {...baseProps} searchEnabled aiEnabled>
        <p>Konten</p>
      </WorkspaceShell>,
    );
    expect(screen.getByText("1 kredit per pencarian · 1 kredit per pertanyaan")).toBeTruthy();
  });

  it("shows the provider settings link only for admins", () => {
    const { rerender } = render(
      <WorkspaceShell {...baseProps} searchEnabled admin>
        <p>Konten</p>
      </WorkspaceShell>,
    );
    expect(screen.getByRole("link", { name: /Pengaturan provider/ })).toBeTruthy();
    rerender(
      <WorkspaceShell {...baseProps} searchEnabled admin={false}>
        <p>Konten</p>
      </WorkspaceShell>,
    );
    expect(screen.queryByRole("link", { name: /Pengaturan provider/ })).toBeNull();
  });
});

describe("workspace shell", () => {
  it("uses the warm sidebar surface and the sonar mark", () => {
    const { container } = render(
      <WorkspaceShell {...baseProps} searchEnabled>
        <p>Konten</p>
      </WorkspaceShell>,
    );
    expect(container.querySelector("aside")?.className).toContain("bg-sidebar");
    expect(container.querySelector("[data-sonar-mark]")).toBeTruthy();
  });

  it("mobile drawer preserves active navigation and restores focus", async () => {
    render(
      <WorkspaceShell {...baseProps} active="/cari/riwayat" searchEnabled>
        <p>Konten</p>
      </WorkspaceShell>,
    );
    const trigger = screen.getByRole("button", { name: "Buka menu navigasi" });
    trigger.focus();
    fireEvent.click(trigger);
    const drawer = screen.getByRole("dialog", { name: "Menu navigasi" });
    const current = within(drawer).getByRole("link", { name: "Riwayat pencarian" });
    expect(current.getAttribute("aria-current")).toBe("page");
    const close = within(drawer).getByRole("button", { name: "Tutup menu" });
    await waitFor(() => expect(document.activeElement).toBe(close));
    fireEvent.keyDown(close, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Menu navigasi" })).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
  });

  it("reveals and focuses the current desktop link when an open drawer crosses the desktop breakpoint", async () => {
    const desktop = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", () => desktop);
    render(
      <WorkspaceShell {...baseProps} active="/cari/riwayat" searchEnabled>
        <p>Konten</p>
      </WorkspaceShell>,
    );
    const desktopLink = screen.getByRole("link", { name: "Riwayat pencarian" });
    const revealLink = vi.fn();
    desktopLink.scrollIntoView = revealLink;
    const trigger = screen.getByRole("button", { name: "Buka menu navigasi" });
    trigger.focus();
    fireEvent.click(trigger);
    const drawer = screen.getByRole("dialog", { name: "Menu navigasi" });
    const close = within(drawer).getByRole("button", { name: "Tutup menu" });
    await waitFor(() => expect(document.activeElement).toBe(close));

    act(() => {
      desktop.matches = true;
      desktop.dispatchEvent(new Event("change"));
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Menu navigasi" })).toBeNull();
      expect(document.activeElement).toBe(desktopLink);
      expect(revealLink).toHaveBeenCalledWith({ block: "nearest", behavior: "instant" });
    });
  });

  it("keeps the account menu outside the scrolling navigation", () => {
    render(
      <WorkspaceShell {...baseProps} logout={<LogoutForm />}>
        <p>Konten</p>
      </WorkspaceShell>,
    );
    const keluar = screen.getAllByRole("button", { name: "Keluar" })[0];
    expect(keluar.closest(".overflow-y-auto")).toBeNull();
  });

  it("gives Profil and Keluar a 44px row in the account menu", () => {
    render(
      <WorkspaceShell
        active="/dasbor"
        projectId="p1"
        projectName="QA Test Brand"
        projects={[{ id: "p1", name: "QA Test Brand", initials: "QT" }]}
        accountName="QA Release"
        accountEmail="qa@example.com"
        initials="QR"
        attention={0}
        uncertain={0}
        logout={<LogoutForm buttonClassName="h-11 min-h-11 w-full justify-start px-2" />}
      >
        <p>Konten</p>
      </WorkspaceShell>,
    );
    const profil = screen.getAllByRole("link", { name: "Profil" })[0];
    const keluar = screen.getAllByRole("button", { name: "Keluar" })[0];
    expect(profil?.className).toContain("min-h-11");
    expect(keluar?.className).toContain("min-h-11");
    expect(keluar?.className).toContain("h-11");
  });

  it("gives the mobile project switcher a 44px target at 390px", () => {
    const view = document.createElement("div");
    view.style.width = "390px";
    document.body.appendChild(view);
    render(
      <WorkspaceShell
        active="/dasbor"
        projectId="p1"
        projectName="QA Test Brand"
        projects={[
          { id: "p1", name: "QA Test Brand", initials: "QT" },
          { id: "p2", name: "Merek lain", initials: "ML" },
        ]}
        accountName="QA Release"
        accountEmail="qa@example.com"
        initials="QR"
        attention={0}
        uncertain={0}
      >
        <p>Konten</p>
      </WorkspaceShell>,
      { container: view },
    );
    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
    for (const label of screen.getAllByText("Proyek")) {
      const summary = label.closest("summary");
      if (summary) fireEvent.click(summary);
    }
    const summary = screen.getAllByText("QA Test Brand")[0]?.closest("summary");
    expect(summary?.className ?? "").toMatch(/min-h-\[44px\]|min-h-11/);
    const projects = screen.getAllByRole("link", { name: "Merek lain" });
    const allProjects = screen.getAllByRole("link", { name: "Semua proyek" });
    expect(projects.length).toBeGreaterThan(0);
    for (const link of [...projects, ...allProjects]) {
      expect(link.className).toMatch(/min-h-\[44px\]|min-h-11/);
      expect(link.className).not.toMatch(/w-\[\d{3,}px\]/);
    }
    expect(view.style.width).toBe("390px");
  });
});
