// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RunButton } from "./run-button";

afterEach(cleanup);

describe("disabled run button", () => {
  it("uses a readable muted style instead of a translucent primary button", () => {
    render(<RunButton disabled onRun={() => undefined} />);
    const button = screen.getByRole("button", { name: /Jalankan sekarang/ });
    expect(button.className).toContain("disabled:bg-muted");
    expect(button.className).toContain("disabled:text-muted-foreground");
    expect(button.className).toContain("disabled:opacity-100");
  });
});
