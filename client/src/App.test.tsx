import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { App } from "./App";
test("identifies Eventora in the main landmark", () => {
  render(<App />);
  expect(
    screen
      .getByRole("main")
      .contains(screen.getByRole("heading", { level: 1, name: "Eventora" })),
  ).toBe(true);
});
