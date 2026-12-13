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
