import { before, after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import mongoose, { Types } from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../src/app";
const secret = randomBytes(32).toString("hex");
const api = request(createApp(secret));
const url = "/api/events";
const events = () => mongoose.connection.collection("events");
const bookings = () => mongoose.connection.collection("bookings");
let replica: MongoMemoryReplSet;
let admin: string, customer: string;
const details = {
  eventCode: " ev-01 ",
  name: "Jazz Night",
  venue: "Town Hall",
  category: "Music",
  startsAt: "2099-04-02T18:00:00+05:30",
  ticketPrice: 50000,
};
const event = { ...details, availableSeats: 5 };
before(async () => {
  replica = await MongoMemoryReplSet.create({
    binary: { version: "8.0.12" },
    replSet: { count: 1 },
  });
  await mongoose.connect(replica.getUri("bookings_test"));
  async function identity(role: string) {
    const { insertedId } = await mongoose.connection
      .collection("users")
      .insertOne({ role, email: role + "@example.org" });
    return (
      "Bearer " +
      jwt.sign({}, secret, { subject: insertedId.toString(), expiresIn: "1h" })
    );
  }
  admin = await identity("admin");
  customer = await identity("customer");
});
beforeEach(async () => {
  await events().deleteMany({});
  await bookings().deleteMany({});
});
after(async () => {
  await mongoose.disconnect();
  await replica?.stop();
});

async function seed(overrides: object = {}) {
  const { insertedId } = await events().insertOne({
    ...event,
    eventCode: "EV-01",
    startsAt: new Date(details.startsAt),
    deletedAt: null,
    ...overrides,
  });
  return insertedId;
}
const book = (id: Types.ObjectId, body: object = { tickets: 2 }) =>
  api
    .post(url + "/" + id + "/book")
    .set("Authorization", customer)
    .send(body);
async function unchanged(id: Types.ObjectId, seats = 5) {
  assert.equal(
    (await events().findOne({ _id: id }))?.availableSeats,
    seats,
    "inventory changed",
  );
  assert.equal(await bookings().countDocuments({ eventId: id }), 0);
}

test("confirm tickets for the authenticated user and decrement inventory", async () => {
  const id = await seed();
  await book(id).unset("Authorization").expect(401);
  const before = Date.now();
  const { body } = await book(id).expect(201);
  const saved = await bookings().findOne({ eventId: id });
  assert(saved);
  assert.equal(saved._id.toString(), body._id);
  assert.equal(
    saved.userId.toString(),
    (await mongoose.connection
      .collection("users")
      .findOne({ role: "customer" }))!._id.toString(),
  );
  assert.equal(saved.tickets, 2);
  assert.equal(saved.status, "confirmed");
  assert(
    saved.bookedAt instanceof Date &&
      saved.bookedAt.getTime() >= before &&
      saved.bookedAt.getTime() <= Date.now(),
  );
  assert.equal((await events().findOne({ _id: id }))?.availableSeats, 3);
});

test("reject nonpositive, fractional, missing, unsafe and nonnumeric quantities", async () => {
  const id = await seed();
  for (const data of [
    { tickets: 0 },
    { tickets: -1 },
    { tickets: 1.5 },
    {},
    { tickets: "2" },
    { tickets: true },
    { tickets: null },
    { tickets: [1] },
    { tickets: Number.MAX_SAFE_INTEGER + 1 },
    { tickets: 1, userId: "other" },
    { tickets: 1, unitPrice: 1 },
  ]) {
    await book(id, data).expect(400, {
      error: "Tickets must be a positive integer",
    });
    await unchanged(id);
  }
});

test("snapshot unit price and total in paise across later price changes", async () => {
  const id = await seed({ ticketPrice: 49950 });
  const { body } = await book(id).expect(201);
  assert.equal(body.unitPrice, 49950, "missing unit price");
  assert.equal(body.totalPrice, 99900);
  await api
    .put(url + "/" + id)
    .set("Authorization", admin)
    .send({ ...details, ticketPrice: 60000 })
    .expect(200);
  const saved = await bookings().findOne({ eventId: id });
  assert.equal(saved?.unitPrice, 49950);
  assert.equal(saved?.totalPrice, 99900);
});

test("limit twelve concurrent requests to the five seats available", async () => {
  const id = await seed();
  const replies = await Promise.all(
    Array.from({ length: 12 }, () => book(id, { tickets: 1 })),
  );
  const accepted = replies.filter((r) => r.status === 201);
  assert.equal(accepted.length, 5, "oversold inventory");
  assert.equal(replies.filter((r) => r.status === 409).length, 7);
  const records = await bookings().find({ eventId: id }).toArray();
  assert.deepEqual(
    records.map((b) => b._id.toString()).sort(),
    accepted.map((r) => r.body._id).sort(),
  );
  assert.equal(
    records.reduce((n, b) => n + b.tickets, 0),
    5,
  );
  assert.equal((await events().findOne({ _id: id }))?.availableSeats, 0);
});

test("refuse started events including the exact start boundary", async (t) => {
  const now = Date.now();
  t.mock.timers.enable({ apis: ["Date"], now });
  for (const offset of [-1000, 0]) {
    await events().deleteMany({});
    const id = await seed({ startsAt: new Date(now + offset) });
    await book(id).expect(409, { error: "Event already started" });
    await unchanged(id);
  }
});

test("restore inventory when MongoDB rejects the booking insert", async () => {
  const id = await seed();
  const db = mongoose.connection.db!;
  await db.createCollection("bookings");
  await db.command({
    collMod: "bookings",
    validator: { tickets: { $lt: 0 } },
    validationAction: "error",
  });
  try {
    await book(id).expect(500, { error: "Internal error" });
    await unchanged(id);
  } finally {
    await db.command({ collMod: "bookings", validator: {} });
  }
  await book(id).expect(201);
  assert.equal((await events().findOne({ _id: id }))?.availableSeats, 3);
});

test("abort if total price exceeds the safe integer range", async () => {
  const id = await seed({ ticketPrice: Number.MAX_SAFE_INTEGER });
  await book(id).expect(409, { error: "Booking total exceeds safe limit" });
  await unchanged(id);
});
test("reject excess and sold out requests but allow an exact free booking", async () => {
  const id = await seed({ ticketPrice: 0 });
  await book(id, { tickets: 6 }).expect(409, { error: "Insufficient seats" });
  await unchanged(id);
  const { body } = await book(id, { tickets: 5 }).expect(201);
  assert.equal(body.totalPrice, 0);
  await book(id, { tickets: 1 }).expect(409, { error: "Insufficient seats" });
  assert.equal(await bookings().countDocuments(), 1);
  assert.equal((await events().findOne({ _id: id }))?.availableSeats, 0);
});
test("reject missing, malformed and archived identifiers", async () => {
  const id = await seed({ deletedAt: new Date() });
  await book(id).expect(404);
  await book(new Types.ObjectId()).expect(404);
  await api
    .post(url + "/bad/book")
    .set("Authorization", customer)
    .send({ tickets: 1 })
    .expect(400);
  await unchanged(id);
});
test("concurrent two-ticket orders never split an order", async () => {
  const id = await seed();
  const results = await Promise.all(Array.from({ length: 6 }, () => book(id)));
  assert.deepEqual(
    results.map((r) => r.status).sort(),
    [201, 201, 409, 409, 409, 409],
  );
  const records = await bookings().find({ eventId: id }).toArray();
  assert.deepEqual(
    records.map((b) => b.tickets),
    [2, 2],
  );
  assert.equal((await events().findOne({ _id: id }))?.availableSeats, 1);
});
test("booking and archival cannot both commit", async () => {
  const id = await seed();
  const [order, remove] = await Promise.all([
    book(id),
    api.delete(url + "/" + id).set("Authorization", admin),
  ]);
  const stored = await events().findOne({ _id: id });
  if (order.status === 201) {
    assert.equal(remove.status, 409);
    assert.equal(stored?.deletedAt, null);
    assert.equal(stored?.availableSeats, 3);
    assert.equal(await bookings().countDocuments({ eventId: id }), 1);
  } else {
    assert.equal(order.status, 404);
    assert.equal(remove.status, 204);
    assert(stored?.deletedAt);
    await unchanged(id);
  }
});
const history = (token = customer) =>
  api.get("/api/bookings/me").set("Authorization", token);
const cancel = (id: string, token = customer) =>
  api.post("/api/bookings/" + id + "/cancel").set("Authorization", token);

test("scope history to the authenticated owner and ignore supplied identity", async () => {
  await api.get("/api/bookings/me").expect(401);
  await history().expect(200, []);
  const id = await seed();
  const first = await book(id).expect(201);
  const other = await book(id).set("Authorization", admin).expect(201);
  const second = await book(id, { tickets: 1 }).expect(201);
  const own = await history().query({ userId: other.body.userId }).expect(200);
  assert.deepEqual(
    own.body.map((row: { _id: string }) => row._id),
    [second.body._id, first.body._id],
  );
  const theirs = await history(admin).expect(200);
  assert.deepEqual(
    theirs.body.map((row: { _id: string }) => row._id),
    [other.body._id],
  );
});

test("include event details and retain purchase prices after repricing", async () => {
  const id = await seed({ ticketPrice: 12345 });
  await book(id).expect(201);
  await api
    .put(url + "/" + id)
    .set("Authorization", admin)
    .send({ ...details, ticketPrice: 90000 })
    .expect(200);
  const {
    body: [row],
  } = await history().expect(200);
  assert.equal(row.event?.name, details.name, "missing event details");
  assert.equal(row.eventId, id.toString());
  assert.equal(row.event.ticketPrice, undefined);
  assert.equal(row.unitPrice, 12345);
  assert.equal(row.totalPrice, 24690);
});

test("only the owner can cancel and restore the stored quantity while retaining history", async () => {
  const id = await seed();
  const { body: order } = await book(id, { tickets: 3 }).expect(201);
  await cancel(order._id).unset("Authorization").expect(401);
  await cancel(order._id, admin).expect(404, { error: "Booking not found" });
  await cancel(new Types.ObjectId().toString()).expect(404, {
    error: "Booking not found",
  });
  await cancel("bad").expect(400);
  assert.equal((await events().findOne({ _id: id }))?.availableSeats, 2);
  assert.equal(
    (await bookings().findOne({ eventId: id }))?.status,
    "confirmed",
  );
  const { body } = await cancel(order._id)
    .send({ tickets: 100, userId: "someone else" })
    .expect(200);
  assert.equal(body.status, "cancelled");
  assert.equal((await events().findOne({ _id: id }))?.availableSeats, 5);
  await api
    .delete(url + "/" + id)
    .set("Authorization", admin)
    .expect(204);
  const { body: rows } = await history().expect(200);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]._id, order._id);
  assert.equal(rows[0].status, "cancelled");
  assert.equal(rows[0].event.name, details.name);
  assert.equal(rows[0].totalPrice, order.totalPrice);
  assert(Date.parse(rows[0].cancelledAt) >= Date.parse(order.bookedAt));
});

test("concurrent and repeated cancellations restore inventory exactly once", async () => {
  const id = await seed();
  const { body: order } = await book(id).expect(201);
  const replies = await Promise.all(
    Array.from({ length: 10 }, () => cancel(order._id)),
  );
  const winners = replies.filter((r) => r.status === 200);
  assert.equal(winners.length, 1, "multiple cancellation winners");
  assert.equal(replies.filter((r) => r.status === 409).length, 9);
  await cancel(order._id).expect(409, { error: "Booking already cancelled" });
  assert.equal((await events().findOne({ _id: id }))?.availableSeats, 5);
  const stored = await bookings().findOne({ eventId: id });
  assert.equal(stored?.status, "cancelled");
  assert.equal(stored?.cancelledAt.toISOString(), winners[0]!.body.cancelledAt);
});

test("roll back the status change when MongoDB rejects seat restoration", async () => {
  const id = await seed();
  const { body: order } = await book(id).expect(201);
  const db = mongoose.connection.db!;
  await db.command({
    collMod: "events",
    validator: { availableSeats: { $lte: 3 } },
    validationAction: "error",
  });
  try {
    await cancel(order._id).expect(500, { error: "Internal error" });
    const stored = await bookings().findOne({ eventId: id });
    assert.equal(stored?.status, "confirmed", "partial cancellation committed");
    assert.equal(stored?.cancelledAt, null);
    assert.equal((await events().findOne({ _id: id }))?.availableSeats, 3);
  } finally {
    await db.command({ collMod: "events", validator: {} });
  }
  await cancel(order._id).expect(200);
  assert.equal((await events().findOne({ _id: id }))?.availableSeats, 5);
});

test("refuse cancellation at or after the event start without changing either record", async () => {
  const id = await seed();
  const { body: order } = await book(id).expect(201);
  const now = Date.now();
  const { mock } = await import("node:test");
  mock.timers.enable({ apis: ["Date"], now });
  try {
    for (const offset of [0, -1000]) {
      await events().updateOne(
        { _id: id },
        { $set: { startsAt: new Date(now + offset) } },
      );
      await cancel(order._id).expect(409, {
        error: "Cancellation unavailable",
      });
      assert.equal(
        (await bookings().findOne({ eventId: id }))?.status,
        "confirmed",
      );
      assert.equal((await events().findOne({ _id: id }))?.availableSeats, 3);
    }
    await events().updateOne(
      { _id: id },
      { $set: { startsAt: new Date(now + 1) } },
    );
    await cancel(order._id).expect(200);
  } finally {
    mock.timers.reset();
  }
});

test("preserve a confirmed booking if restoring seats would overflow", async () => {
  const id = await seed();
  const { body: order } = await book(id).expect(201);
  await events().updateOne(
    { _id: id },
    { $set: { availableSeats: Number.MAX_SAFE_INTEGER } },
  );
  await cancel(order._id).expect(409);
  assert.equal(
    (await events().findOne({ _id: id }))?.availableSeats,
    Number.MAX_SAFE_INTEGER,
  );
  assert.equal(
    (await bookings().findOne({ eventId: id }))?.status,
    "confirmed",
  );
});
