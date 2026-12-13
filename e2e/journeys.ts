import { type Browser } from "@playwright/test";
import { createAccount } from "../server/src/auth/service";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
export async function journeys(browser: Browser, base: string) {
  const password = randomBytes(20).toString("hex");
  for (const role of ["admin", "customer"] as const)
    await createAccount(
      { name: "Demo", email: role + "@example.org", password },
      role,
    );
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 1440 ? 960 : 844 },
    });
    page.setDefaultTimeout(30000);
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    const nav = (name: string) =>
      page.getByRole("link", { name, exact: true }).click();
    const fill = (label: string, value: string) =>
      page.getByLabel(label, { exact: true }).fill(value);
    const see = (text: string) =>
      page.getByText(text, { exact: true }).first().waitFor();
    const shot = async (name: string) => {
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({
        path: "playwright-report/" + name + width + ".png",
        fullPage: name !== "checkout",
      });
    };
    async function login(role: string) {
      await fill("Email address", role + "@example.org");
      await fill("Password", password);
      await click("Sign in");
      await see("Discover events");
    }
    await page.goto(base + "login");
    await login("admin");
    await nav("Manage events");
    const samples = [
      ["Midnight Jazz", "Music", "Blue Room, Pune", "499.50"],
      ["Design Assembly", "Conference", "Forum, Bengaluru", "900"],
      ["Sunset Trail", "Outdoors", "Lakeside, Mumbai", "0"],
    ];
    for (const [idx, [name, category, venue, price]] of samples.entries()) {
      await click("New event");
      await fill("Event name", name!);
      await fill("Category", category!);
      await fill("Event code", "EV" + idx + width);
      await fill("Venue", venue!);
      await fill(
        "Local start",
        new Date().getFullYear() + 1 + "-0" + (idx + 2) + "-12T18:30",
      );
      await fill("Price (INR)", price!);
      await fill("Initial seats", idx === 1 ? "0" : "25");
      await click("Create event");
      await see(name!);
    }
    const jazz = page.locator("article").filter({ hasText: "Midnight Jazz" });
    await jazz.getByText("Edit").click();
    await fill("Venue", "The Blue Room, Pune");
    await click("Save changes");
    await see("The Blue Room, Pune");
    await jazz.getByText("Add seats").click();
    await fill("Additional seats", "5");
    await click("Confirm addition");
    await see("30 seats left");
    await shot("admin");
    await click("Log out");
    await login("customer");
    await see("Midnight Jazz");
    await page
      .getByAltText("Audience cheering at a live music festival")
      .evaluate(async (img) => {
        await (img as HTMLImageElement).decode();
      });
    assert.equal(
      await page
        .getByRole("button", { name: "Search", exact: true })
        .evaluate((el) => getComputedStyle(el).color),
      "rgb(255, 255, 255)",
    );
    await shot("discover");
    await page.getByLabel("City", { exact: true }).selectOption("Pune");
    await page.getByText("Sunset Trail").waitFor({ state: "hidden" });
    await see("Midnight Jazz");
    await click("Clear filters");
    await see("Sunset Trail");
    await fill("Event name", "Jazz");
    await page.getByText("More filters", { exact: true }).click();
    await fill("Category", "Music");
    await click("Search");
    await page.getByText("Sunset Trail").waitFor({ state: "hidden" });
    await click("Book");
    await fill("Tickets", "2");
    await click("Review booking");
    await see("Review your booking");
    await shot("checkout");
    await click("Confirm booking");
    await see("Booking confirmed");
    await click("Done");
    await see("28 seats left");
    await nav("My bookings");
    await see("Confirmed");
    await shot("history");
    await click("Cancel booking");
    await click("Confirm cancellation");
    await see("Cancelled");
    await nav("Discover");
    await see("30 seats left");
    await click("Log out");
    await login("admin");
    await nav("Manage events");
    for (const [name] of samples) {
      await page
        .locator("article")
        .filter({ hasText: name! })
        .getByText("Delete")
        .click();
      await click("Confirm deletion");
      await page.getByText(name!, { exact: true }).waitFor({ state: "hidden" });
    }
    await see("No events found.");
    await page.close();
    console.log("Admin and customer journeys passed at", width);
  }
}
