import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { authenticate, requireAdmin } from "../src/auth/middleware";
import express from "express";

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import request from "supertest";
import { createApp } from "../src/app";
const secret = randomBytes(32).toString("hex");
const app = createApp(secret);
const probe = express();
probe.use(authenticate(secret));
probe.get("/private", (_req, res) => res.json({ id: res.locals.user.id }));
probe.get("/admin", requireAdmin, (_req, res) => res.sendStatus(204));
const user = {
  name: "Sam",
  email: "Sam@example.org",
  password: randomBytes(18).toString("hex"),
};
const email = user.email.toLowerCase();
const register = (body: unknown = user) =>
  request(app)
    .post("/api/auth/register")
    .send(body as object);
const login = (body: object = { email, password: user.password }) =>
  request(app).post("/api/auth/login").send(body);
let replica: MongoMemoryReplSet;
before(async () => {
  replica = await MongoMemoryReplSet.create({
    binary: { version: "8.0.12" },
    replSet: { count: 1 },
  });
  await mongoose.connect(replica.getUri("auth_test"));
});
const users = () => mongoose.connection.collection("users");
beforeEach(async () => {
  await users().deleteMany({});
});
after(async () => {
  await mongoose.disconnect();
  await replica?.stop();
});

test("register a customer with a private bcrypt hash", async () => {
  const { body } = await register().expect(201);
  const stored = await users().findOne({ email });
  assert(stored);
  assert.deepEqual(body, {
    id: stored._id.toString(),
    name: user.name,
    email,
    role: "customer",
  });
  assert(await bcrypt.compare(user.password, stored.passwordHash));
  assert.equal(stored.password, undefined);
});

test("reject duplicate normalized email", async () => {
  await register().expect(201);
  await register({ ...user, email: " " + email + " " }).expect(409, {
    error: "Email already registered",
  });
  assert.equal(await users().countDocuments(), 1);
});

test("reject malformed registration without writes", async () => {
  for (const fields of [
    { name: " " },
    { email: "invalid" },
    { password: "short" },
    { password: "\u00e9".repeat(37) },
    { password: 123 },
  ])
    await register({ ...user, ...fields }).expect(400);
  assert.equal(await users().countDocuments(), 0);
});

test("reject public role injection", async () => {
  await register({ ...user, role: "admin" }).expect(400);
  assert.equal(await users().countDocuments(), 0);
});

test("refuse unknown emails and wrong passwords identically", async () => {
  await register().expect(201);
  for (const fields of [
    { email: "unknown@example.org", password: user.password },
    { email, password: "incorrect-password" },
  ])
    await login(fields).expect(401, { error: "Invalid credentials" });
  await login({ email: "bad" }).expect(400);
});

test("issue a one hour signed token on valid login", async () => {
  await register().expect(201);
  const { body } = await login({
    email: user.email,
    password: user.password,
  }).expect(200);
  assert.equal(body.role, "customer", "missing navigation role");
  assert.deepEqual(Object.keys(body).sort(), ["role", "token"]);
  const claims = jwt.verify(body.token, secret) as jwt.JwtPayload;
  assert.equal(claims.sub, (await users().findOne({ email }))!._id.toString());
  assert.equal(claims.exp! - claims.iat!, 3600);
  assert.deepEqual(Object.keys(claims).sort(), ["exp", "iat", "sub"]);
});

test("require valid unexpired bearer identity", async () => {
  await register().expect(201);
  const {
    body: { token },
  } = await login().expect(200);
  const sub = (await users().findOne({ email }))!._id.toString();
  await request(probe).get("/private").expect(401);
  for (const invalid of [
    "malformed",
    jwt.sign({ sub }, randomBytes(32), { expiresIn: "1h" }),
    jwt.sign({ sub }, secret, { expiresIn: -1 }),
    jwt.sign({ sub }, secret),
  ])
    await request(probe)
      .get("/private")
      .set("Authorization", "Bearer " + invalid)
      .expect(401);
  await request(probe)
    .get("/private")
    .set("Authorization", "Bearer " + token)
    .expect(200, { id: sub });
  await users().deleteOne({ email });
  await request(probe)
    .get("/private")
    .set("Authorization", "Bearer " + token)
    .expect(401);
});

test("restrict admin operations to the current admin role", async () => {
  await register().expect(201);
  const {
    body: { token },
  } = await login().expect(200);
  const access = () =>
    request(probe)
      .get("/admin")
      .set("Authorization", "Bearer " + token);
  await access().expect(403);
  await users().updateOne({ email }, { $set: { role: "admin" } });
  await access().expect(204);
  await users().updateOne({ email }, { $set: { role: "customer" } });
  await access().expect(403);
});

test("provision a new administrator without taking over an existing account", async () => {
  const provision = (address: string, password: string) =>
    spawnSync(
      process.execPath,
      ["--import", "tsx", resolve(__dirname, "../src/auth/provision.ts")],
      {
        encoding: "utf8",
        timeout: 15000,
        env: {
          ...process.env,
          MONGODB_URI: replica.getUri("auth_test"),
          ADMIN_NAME: user.name,
          ADMIN_EMAIL: address,
          ADMIN_PASSWORD: password,
        },
      },
    );
  const admin = "admin@example.org";
  const result = provision(admin, user.password);
  assert.equal(result.status, 0, "administrator should be created");
  assert(!result.stdout.includes(user.password));
  const { body } = await login({
    email: admin,
    password: user.password,
  }).expect(200);
  await request(probe)
    .get("/admin")
    .set("Authorization", "Bearer " + body.token)
    .expect(204);
  await register().expect(201);
  assert.equal(provision(email, user.password).status, 1);
  assert.equal((await users().findOne({ email }))!.role, "customer");
  assert.equal(provision("other@example.org", "").status, 1);
  assert.equal(await users().countDocuments(), 2);
});
