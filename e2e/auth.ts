import { journeys } from "./journeys";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { start } from "../server/src/runtime";
import { resolve } from "node:path";

async function check() {
  const replica = await MongoMemoryReplSet.create({
    binary: { version: "8.0.12" },
    replSet: { count: 1 },
  });
  try {
    const api = await start(
      0,
      replica.getUri("browser_test"),
      randomBytes(32).toString("hex"),
    );
    try {
      const address = api.server.address();
      assert(address && typeof address !== "string");
      process.env.EVENTORA_API_PORT = String(address.port);
      const site = await createServer({
        root: resolve("client"),
        cacheDir: resolve("client/node_modules/.vite-browser-tests"),
        server: { host: "127.0.0.1", port: 0 },
      });
      try {
        assert.equal(
          site.config.server.proxy?.["/api"],
          "http://127.0.0.1:" + address.port,
        );
        await site.listen();
        const browser = await chromium.launch({
          channel: process.env.CHROME_CHANNEL || "chrome",
        });
        try {
          await journeys(browser, site.resolvedUrls!.local[0]!);
          for (const [width, height] of [
            [1440, 900],
            [768, 1024],
            [390, 844],
            [320, 640],
          ] as const) {
            const page = await browser.newPage({ viewport: { width, height } });
            page.setDefaultTimeout(6000);
            await page.goto(site.resolvedUrls!.local[0] + "account");
            await page.getByRole("heading", { name: "Welcome back" }).waitFor();
            const layout = async (view: string) => {
              assert(
                await page.evaluate(
                  () => document.documentElement.scrollWidth <= innerWidth,
                ),
              );
              await page.screenshot({
                path: "playwright-report/" + view + width + ".png",
                fullPage: true,
              });
            };
            await layout("login");
            await page.keyboard.press("Tab");
            assert.equal(
              await page.evaluate(() => document.activeElement?.id),
              "email",
            );
            await page.keyboard.press("Tab");
            assert.equal(
              await page.evaluate(() => document.activeElement?.id),
              "password",
            );
            await page.getByRole("link", { name: "Create account" }).click();
            await layout("register");
            const email = "test" + width + "@example.org";
            const password = randomBytes(16).toString("hex");
            const fill = async () => {
              await page.getByLabel("Email address").fill(email);
              await page.getByLabel("Password", { exact: true }).fill(password);
            };
            await page.getByLabel("Full name").fill("Browser Test");
            await fill();
            const submit = async (action: string, name: string) => {
              const response = page.waitForResponse((r) =>
                r.url().endsWith("/api/auth/" + action),
              );
              await page.getByRole("button", { name }).click();
              assert.equal(
                (await response).status(),
                action === "register" ? 201 : 200,
              );
            };
            await submit("register", "Create account");
            await page
              .getByText("Account created. Sign in to continue.")
              .waitFor();
            await fill();
            await submit("login", "Sign in");
            await page.getByRole("button", { name: "Log out" }).click();
            await page.waitForURL("**/login");
            await fill();
            await submit("login", "Sign in");
            await page.waitForURL("**/account");
            await page.reload();
            await page.waitForURL("**/login");
            await page.close();
            console.log("Passed", width, height);
          }
        } finally {
          await browser.close();
        }
      } finally {
        await site.close();
      }
    } finally {
      await api.stop();
    }
  } finally {
    await replica.stop();
  }
}
void check();
