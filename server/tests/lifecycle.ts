import request from "supertest";

async function checkRestart(uri: string) {
  const secret = randomBytes(32).toString("hex");
  const credentials = {
    email: "persistence@example.org",
    password: randomBytes(20).toString("hex"),
  };
  const first = await start(0, uri, secret);
  try {
    await request(first.server)
      .post("/api/auth/register")
      .send({ ...credentials, name: "Persistence test" })
      .expect(201);
  } finally {
    await first.stop();
  }
  const second = await start(0, uri, secret);
  try {
    await request(second.server)
      .post("/api/auth/login")
      .send(credentials)
      .expect(200);
  } finally {
    await second.stop();
  }
}
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { start } from "../src/runtime";
async function verify() {
  const uri = process.argv[2];
  assert(uri);
  assert(
    uri.startsWith("mongodb://127.0.0.1:") && uri.includes("/eventora_test?"),
  );
  const runtime = await start(0, uri, randomBytes(32).toString("hex"));
  try {
    assert(runtime.server.listening);
    assert.equal(mongoose.connection.readyState, 1);
    const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
    assert(hello.setName);
  } finally {
    await runtime.stop();
  }
  assert(!runtime.server.listening);
  assert.equal(mongoose.connection.readyState, 0);
  await checkRestart(uri);
  console.log("lifecycle verified");
}
void verify();
