import {
  cleanup,
  render,
  screen,
  fireEvent,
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

test("block invalid credentials before network access", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  open();
  enter("Email address", "wrong");
  enter("Password", "short");
  click("Sign in");
  expect(screen.getAllByRole("alert")).toHaveLength(2);
  expect(fetcher).not.toHaveBeenCalled();
});

test("show progress and recover from rejected credentials", async () => {
  let resolve!: (r: Response) => void;
  const fetcher = vi.fn(
    () =>
      new Promise<Response>((r) => {
        resolve = r;
      }),
  );
  vi.stubGlobal("fetch", fetcher);
  open();
  fill();
  click("Sign in");
  expect(
    screen
      .getByRole("button", { name: "Signing in..." })
      .hasAttribute("disabled"),
  ).toBe(true);
  resolve(reply({}, 401));
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Incorrect email or password",
  );
  expect(location.pathname).toBe("/login");
  expect(fetcher).toHaveBeenCalledWith(
    "/api/auth/login",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        email: "sam@example.org",
        password: "test-only-input",
      }),
    }),
  );
});

test("open protected account after login and clear session on logout", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(reply({ token: token() }))
      .mockImplementation(() => Promise.resolve(reply([]))),
  );
  open();
  fill();
  click("Sign in");
  await screen.findByRole("heading", { name: "Discover events" });
  expect(location.pathname).toBe("/account");
  expect(localStorage.length + sessionStorage.length).toBe(0);
  click("Log out");
  expect(
    await screen.findByRole("heading", { name: "Welcome back" }),
  ).toBeTruthy();
  expect(location.pathname).toBe("/login");
});

test("register with name and handle duplicates before returning to login", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(reply({}, 409))
    .mockResolvedValueOnce(reply({ role: "customer" }, 201));
  vi.stubGlobal("fetch", fetcher);
  open();
  fireEvent.click(screen.getByRole("link", { name: "Create account" }));
  await screen.findByLabelText("Full name");
  fill();
  click("Create account");
  expect(screen.getByRole("alert").textContent).toContain("name");
  enter("Full name", " Sam ");
  click("Create account");
  await screen.findByText("This email is already registered.");
  click("Create account");
  await screen.findByText("Account created. Sign in to continue.");
  expect(location.pathname).toBe("/login");
  expect(fetcher).toHaveBeenCalledWith(
    "/api/auth/register",
    expect.objectContaining({
      body: JSON.stringify({
        email: "sam@example.org",
        password: "test-only-input",
        name: "Sam",
      }),
    }),
  );
  expect((screen.getByLabelText("Password") as HTMLInputElement).value).toBe(
    "",
  );
});

test("expire a signed in session and reject stale login responses", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(reply({ token: token(-1) }))
    .mockResolvedValueOnce(reply({ token: token(30) }));
  vi.stubGlobal("fetch", fetcher);
  open();
  fill();
  click("Sign in");
  await screen.findByText("Your session expired. Please sign in again.");
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  await act(async () => {
    click("Sign in");
  });
  expect(location.pathname).toBe("/account");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(31000);
  });
  expect(location.pathname).toBe("/login");
  expect(screen.getByRole("status").textContent).toContain("expired");
});

test("reveal and conceal password without submitting", async () => {
  open();
  fill();
  click("Show password");
  expect(screen.getByLabelText("Password").getAttribute("type")).toBe("text");
  click("Hide password");
  expect(screen.getByLabelText("Password").getAttribute("type")).toBe(
    "password",
  );
});

test("handle offline and malformed login responses without exposing raw errors", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValueOnce(new Error("raw diagnostic"))
      .mockResolvedValueOnce(reply({ token: "bad" })),
  );
  open();
  fill();
  click("Sign in");
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Connection failed. Please try again.",
  );
  click("Sign in");
  await screen.findByText("Invalid server response. Please sign in again.");
  expect(location.pathname).toBe("/login");
});

test("abort submitted credentials when leaving the form", async () => {
  let signal: AbortSignal | undefined;
  vi.stubGlobal(
    "fetch",
    vi.fn((_url, init) => {
      signal = init.signal;
      return new Promise(() => {});
    }),
  );
  open();
  fill();
  click("Sign in");
  cleanup();
  expect(signal?.aborted).toBe(true);
});
const gig = {
  _id: "abc",
  name: "Midnight Jazz",
  category: "Music",
  venue: "Town Hall",
  eventCode: "JAZZ",
  ticketPrice: 49950,
  availableSeats: 4,
  startsAt: "2099-01-01T17:00:00Z",
};
async function signInAs(role = "customer", rows: object[] = [gig]) {
  const mock = vi
    .fn()
    .mockResolvedValueOnce(reply({ role, token: token() }))
    .mockImplementation(() => Promise.resolve(reply(rows)));
  vi.stubGlobal("fetch", mock);
  open();
  fill();
  click("Sign in");
  await screen.findByText("Midnight Jazz");
  return mock;
}

test("display upcoming events and disable sold out and started tickets", async () => {
  const mock = await signInAs("customer", [
    gig,
    { ...gig, _id: "b", name: "Full", availableSeats: 0 },
    { ...gig, _id: "c", name: "Past", startsAt: "2001-01-01" },
  ]);
  expect(mock.mock.calls[1]![0]).toBe("/api/events");
  expect(mock.mock.calls[1]![1].headers.Authorization).toMatch(/^Bearer /);
  expect(
    screen.getByRole("button", { name: "Sold out" }).hasAttribute("disabled"),
  ).toBe(true);
  expect(
    screen.getByRole("button", { name: "Started" }).hasAttribute("disabled"),
  ).toBe(true);
  expect(screen.queryByText("Manage events")).toBeNull();
});

test("combine filters, convert local dates and rupees and clear results", async () => {
  const mock = await signInAs();
  enter("Event name", "Jazz");
  enter("Venue", "Hall");
  enter("Category", "Music");
  enter("From", "2098-01-01");
  enter("Min price (INR)", "15.50");
  enter("Max price (INR)", "10");
  click("Search");
  expect(screen.getByRole("alert").textContent).toContain("Minimum");
  enter("Max price (INR)", "50");
  mock.mockResolvedValueOnce(reply([]));
  click("Search");
  await screen.findByText("No events found.");
  const q = new URLSearchParams(mock.mock.calls.at(-1)?.[0].split("?")[1]);
  expect(q.get("minPrice")).toBe("1550");
  expect(q.get("startDate")).toBe(
    new Date("2098-01-01T00:00:00").toISOString(),
  );
  expect(q.get("venue")).toBe("Hall");
  click("Clear filters");
  await screen.findByText("Midnight Jazz");
});

test("review quantity and confirm checkout once with server totals", async () => {
  const mock = await signInAs();
  click("Book");
  enter("Tickets", "5");
  click("Review booking");
  expect(screen.getByRole("alert").textContent).toContain("4");
  enter("Tickets", "2");
  click("Review booking");
  expect(screen.getByText(/999.00/)).toBeTruthy();
  mock.mockResolvedValueOnce(
    reply({ _id: "order1", totalPrice: 99900, tickets: 2 }, 201),
  );
  click("Confirm booking");
  await screen.findByText("Booking confirmed");
  expect(
    mock.mock.calls.some(
      ([url, opts]) =>
        url === "/api/events/abc/book" && opts.body === '{"tickets":2}',
    ),
  ).toBe(true);
  click("Done");
});

test("view personal bookings and confirm eligible cancellation", async () => {
  const mock = await signInAs();
  const row = {
    _id: "order",
    event: gig,
    status: "confirmed",
    tickets: 2,
    totalPrice: 99900,
    unitPrice: 49950,
    bookedAt: gig.startsAt,
  };
  mock.mockResolvedValueOnce(
    reply([
      row,
      { ...row, _id: "past", event: { ...gig, startsAt: "2000-01-01" } },
    ]),
  );
  fireEvent.click(screen.getByRole("link", { name: "My bookings" }));
  await screen.findByRole("button", { name: "Cancel booking" });
  click("Cancel booking");
  mock
    .mockResolvedValueOnce(reply({ ...row, status: "cancelled" }))
    .mockResolvedValueOnce(reply([{ ...row, status: "cancelled" }]));
  click("Confirm cancellation");
  await screen.findByText("Cancelled");
  expect(
    mock.mock.calls.some(([url]) => url === "/api/bookings/order/cancel"),
  ).toBe(true);
  expect(screen.queryByRole("button", { name: "Cancel booking" })).toBeNull();
});

test("create events as an administrator with integer prices and local times", async () => {
  const mock = await signInAs("admin");
  fireEvent.click(screen.getByRole("link", { name: "Manage events" }));
  await screen.findByRole("button", { name: "New event" });
  click("New event");
  enter("Event name", "Exhibition");
  enter("Event code", "ART");
  enter("Venue", "Gallery");
  enter("Category", "Arts");
  enter("Local start", "2099-01-01T16:00");
  enter("Price (INR)", "99.99");
  enter("Initial seats", "21");
  click("Create event");
  await screen.findByText("Event created.");
  await screen.findByRole("button", { name: "Add seats" });
  click("Add seats");
  enter("Additional seats", "5");
  click("Confirm addition");
  await screen.findByText("Seats added.");
  expect(screen.queryByText("Event created."), "stale notice").toBeNull();
  expect(
    JSON.parse(
      mock.mock.calls.find(
        ([, opts]) =>
          opts.method === "POST" && opts.body.includes("Exhibition"),
      )![1].body,
    ).ticketPrice,
  ).toBe(9999);
});

test("edit details without sending stale seat inventory", async () => {
  const mock = await signInAs("admin");
  fireEvent.click(screen.getByRole("link", { name: "Manage events" }));
  await screen.findByRole("button", { name: "Edit" });
  click("Edit");
  expect(screen.queryByLabelText("Initial seats")).toBeNull();
  enter("Event name", "New title");
  click("Save changes");
  await screen.findByText("Event updated.");
  const changes = JSON.parse(
    mock.mock.calls.find(([, o]) => o.method === "PUT")![1].body,
  );
  expect(changes.name).toBe("New title");
  expect(changes.availableSeats).toBeUndefined();
  expect(changes.startsAt).toBe(gig.startsAt.replace("Z", ".000Z"));
});

test("increase inventory through the dedicated seat operation", async () => {
  const mock = await signInAs("admin");
  fireEvent.click(screen.getByRole("link", { name: "Manage events" }));
  await screen.findByRole("button", { name: "Add seats" });
  click("Add seats");
  enter("Additional seats", "5");
  click("Confirm addition");
  await screen.findByText("Seats added.");
  expect(
    mock.mock.calls.some(
      ([u, o]) => u === "/api/events/abc/add-seats" && o.body === '{"seats":5}',
    ),
  ).toBe(true);
});

test("require explicit archival confirmation and display booking conflicts", async () => {
  const mock = await signInAs("admin");
  fireEvent.click(screen.getByRole("link", { name: "Manage events" }));
  await screen.findByRole("button", { name: "Delete" });
  click("Delete");
  mock.mockResolvedValueOnce(
    reply({ error: "Event has confirmed bookings" }, 409),
  );
  click("Confirm deletion");
  await screen.findByText("Event has confirmed bookings");
  mock.mockResolvedValueOnce(new Response(null, { status: 204 }));
  click("Confirm deletion");
  await screen.findByText("Event deleted.");
});
test("clear a rejected bearer session and handle a retry after a list failure", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(reply({ token: token() }))
    .mockResolvedValueOnce(reply({}, 500))
    .mockResolvedValueOnce(reply({}, 401));
  vi.stubGlobal("fetch", fetcher);
  open();
  fill();
  click("Sign in");
  await screen.findByRole("button", { name: "Retry" });
  click("Retry");
  await screen.findByText("Your session expired. Please sign in again.");
  expect(location.pathname).toBe("/login");
});
test("show checkout conflict without a receipt when seats run out", async () => {
  const mock = await signInAs();
  click("Book");
  click("Review booking");
  mock.mockResolvedValueOnce(reply({ error: "Insufficient seats" }, 409));
  click("Confirm booking");
  await screen.findByText("Insufficient seats");
  expect(screen.queryByText("Booking confirmed")).toBeNull();
});

test("preview a concert template before publishing a real event", async () => {
  const mock = await signInAs("admin");
  fireEvent.click(screen.getByRole("link", { name: "Manage events" }));
  await screen.findByRole("button", { name: "New event" });
  click("New event");
  enter("Event template", "ECHO");
  expect(screen.getByDisplayValue("Echo After Dark")).toBeTruthy();
  expect(screen.getByRole("img", { name: "Music poster" })).toBeTruthy();
  expect(
    mock.mock.calls.some(
      ([u, o]) => u === "/api/events" && o.method === "POST",
    ),
  ).toBe(false);
  click("Create event");
  await screen.findByText("Event created.");
  expect(
    mock.mock.calls.some(
      ([u, o]) =>
        u === "/api/events" &&
        o.method === "POST" &&
        JSON.parse(o.body).eventCode === "ECHO",
    ),
  ).toBe(true);
});

test("combine city and category shortcuts with search and reset", async () => {
  const mock = await signInAs("customer", [
    { ...gig, venue: "Town Hall, Mumbai" },
  ]);
  enter("City", "Mumbai");
  await screen.findByText("Midnight Jazz");
  expect(mock.mock.calls.at(-1)?.[0]).toContain("venue=Mumbai");
  enter("Event name", "Jazz");
  click("Music");
  await screen.findByText("Midnight Jazz");
  const params = new URLSearchParams(mock.mock.calls.at(-1)?.[0].split("?")[1]);
  expect(Object.fromEntries(params)).toEqual({
    venue: "Mumbai",
    name: "Jazz",
    category: "Music",
  });
  click("Clear filters");
  await screen.findByText("Midnight Jazz");
  expect(mock.mock.calls.at(-1)?.[0]).toBe("/api/events");
});

test("retain event details and booking when concert photography fails", async () => {
  await signInAs();
  const image = screen.getByAltText(
    "Audience cheering at a live music festival",
  );
  expect(image.getAttribute("src")).toBe("/photos/music.jpg");
  fireEvent.error(image);
  expect(
    screen.queryByAltText("Audience cheering at a live music festival"),
  ).toBeNull();
  expect(screen.getByText("Midnight Jazz")).toBeTruthy();
  click("Book");
  expect(screen.getByLabelText("Tickets")).toBeTruthy();
});

test("prepare fictional Hyderabad listings only on explicit admin submission and surface duplicate codes", async () => {
  const mock = await signInAs("admin");
  fireEvent.click(screen.getByRole("link", { name: "Manage events" }));
  await screen.findByRole("button", { name: "New event" });
  click("New event");
  enter("Event template", "DEMO-SPICE");
  expect(screen.getByDisplayValue("Spice Lane Festival (Demo)")).toBeTruthy();
  expect(screen.getByDisplayValue("Deccan Courtyard, Hyderabad")).toBeTruthy();
  expect(mock.mock.calls.every(([, o]) => o.method !== "PUT")).toBe(true);
  mock.mockResolvedValueOnce(
    reply({ error: "Event code already exists" }, 409),
  );
  click("Create event");
  await screen.findByText("Event code already exists");
  const [url, opts] = mock.mock.calls.at(-1)!;
  expect([url, opts.method]).toEqual(["/api/events", "POST"]);
  const event = JSON.parse(opts.body);
  expect(event.ticketPrice).toBe(39900);
  expect(Date.parse(event.startsAt)).toBeGreaterThan(Date.now());
});
