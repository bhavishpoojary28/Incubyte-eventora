import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import request from "supertest";
import { start } from "../src/runtime";
import { createApp } from "../src/app";

test("unknown routes return JSON without requiring a database", async () => {
  await request(createApp())
    .get("/missing")
    .expect(404, { error: "Not found" });
});
test("startup connects to an isolated replica set and shutdown releases both resources", async () => {
  const replica = await MongoMemoryReplSet.create({
    binary: { version: "8.0.12" },
    replSet: { count: 1 },
  });
  try {
    const runtime = await start(0, replica.getUri("eventora_test"));
    try {
      expect(runtime.server.listening).toBe(true);
      expect(mongoose.connection.readyState).toBe(1);
      const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
      expect(hello.setName).toBeTruthy();
    } finally {
      await runtime.stop();
    }
    expect(runtime.server.listening).toBe(false);
    expect(mongoose.connection.readyState).toBe(0);
  } finally {
    await mongoose.disconnect();
    await replica.stop();
  }
});
