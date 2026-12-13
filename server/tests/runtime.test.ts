import { resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import request from "supertest";
import { createApp } from "../src/app";
test("unknown routes return JSON without requiring a database", async () => {
  await request(createApp(randomBytes(32).toString("hex")))
    .get("/missing")
    .expect(404, { error: "Not found" });
});
test("startup connects to an isolated replica set and shutdown releases both resources", async () => {
  const replica = await MongoMemoryReplSet.create({
    binary: { version: "8.0.12" },
    replSet: { count: 1 },
  });
  try {
    // Run the driver in the same Node environment as production, outside Jest's VM.
    const { stdout } = await promisify(execFile)(
      process.execPath,
      [
        "--import",
        "tsx",
        resolve(__dirname, "lifecycle.ts"),
        replica.getUri("eventora_test"),
      ],
      { timeout: 55000 },
    );
    expect(stdout.trim()).toBe("lifecycle verified");
  } finally {
    await replica.stop();
  }
});
