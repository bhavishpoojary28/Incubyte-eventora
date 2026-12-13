import {
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import { expect, test, afterEach, vi } from "vitest";
import { App } from "./App";
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  history.replaceState({}, "", "/");
});
function open(path = "/login") {
  history.replaceState({}, "", path);
  render(<App />);
}
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const enter = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
function fill() {
  enter("Email address", "sam@example.org");
  enter("Password", "test-only-input");
}
const reply = (body: object, status = 200) =>
  new Response(JSON.stringify(body), { status });
const token = (seconds = 3600) =>
  "header." +
  btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds })) +
  ".signature";
test("identifies Eventora in the main landmark", () => {
  open();
  expect(screen.getByRole("main").textContent).toContain("Eventora");
});

test("redirect anonymous visitors to accessible sign in", async () => {
  open("/account");
  expect(
    await screen.findByRole("heading", { name: "Welcome back" }),
  ).toBeTruthy();
  expect(location.pathname).toBe("/login");
  expect(screen.getByLabelText("Password").getAttribute("type")).toBe(
    "password",
  );
  expect(screen.getByRole("link", { name: "Create account" })).toBeTruthy();
});
