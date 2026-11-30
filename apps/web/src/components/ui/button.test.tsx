// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "./button";

afterEach(cleanup);

describe("button focus visibility", () => {
  it("does not suppress the global focus-visible outline", () => {
    render(<Button>Keluar</Button>);
    expect(screen.getByRole("button", { name: "Keluar" }).className).not.toContain("outline-none");
  });
});
