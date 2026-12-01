// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Wordmark } from "./bits";

afterEach(cleanup);

describe("wordmark", () => {
  it("renders the sonar mark and the product wordmark", () => {
    const { container } = render(<Wordmark />);
    expect(screen.getByText("Sentiment Monitor")).toBeTruthy();
    expect(container.querySelector("[data-sonar-mark]")).toBeTruthy();
  });
});
