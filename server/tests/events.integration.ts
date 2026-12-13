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
const create = (data: object = event) =>
  api.post(url).set("Authorization", admin).send(data);
before(async () => {
  replica = await MongoMemoryReplSet.create({
    binary: { version: "8.0.12" },
    replSet: { count: 1 },
  });
  await mongoose.connect(replica.getUri("events_test"));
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

test("create an event with normalized code and UTC start", async () => {
  const { body } = await create().expect(201);
  assert.match(body._id, /^[a-f0-9]{24}$/);
  assert.equal(body.startsAt, "2099-04-02T12:30:00.000Z");
  const saved = await events().findOne({ eventCode: "EV-01" });
  assert.equal(saved?.availableSeats, 5);
  assert.equal(saved?.ticketPrice, 50000);
});

test("require authenticated administrators for writes", async () => {
  await create().unset("Authorization").expect(401, { error: "Unauthorized" });
  await create()
    .set("Authorization", customer)
    .expect(403, { error: "Forbidden" });
  assert.equal(await events().countDocuments(), 0);
});

test("reject invalid event fields before writing", async () => {
  for (const bad of [
    { ticketPrice: -1 },
    { ticketPrice: 1.5 },
    { ticketPrice: "12" },
    { availableSeats: -1 },
    { availableSeats: 1.2 },
    { startsAt: "2020-01-01T00:00:00Z" },
    { startsAt: "2099-02-30T01:00:00Z" },
    { startsAt: "2099-01-01" },
    { venue: " " },
    { eventCode: " " },
    { deletedAt: null },
  ])
    await create({ ...event, ...bad }).expect(400, { error: "Invalid event" });
  assert.equal(await events().countDocuments(), 0);
  await create({ ...event, ticketPrice: 0, availableSeats: 0 }).expect(201);
});

test("reject normalized duplicates using a unique index", async () => {
  await create().expect(201);
  await create({ ...event, eventCode: "EV-01" }).expect(409, {
    error: "Event code already registered",
  });
  assert(
    (await events().indexes()).some((i) => i.unique && i.key.eventCode === 1),
  );
});

test("list only upcoming live events including sold out events", async () => {
  await create().expect(201);
  await create({
    ...event,
    eventCode: "early",
    startsAt: "2098-01-01T00:00:00Z",
    availableSeats: 0,
  }).expect(201);
  await events().insertMany([
    { startsAt: new Date(0), eventCode: "PAST" },
    {
      eventCode: "ARCHIVED",
      startsAt: new Date(event.startsAt),
      deletedAt: new Date(),
    },
  ]);
  await api.get(url).expect(401);
  const { body } = await api
    .get(url)
    .set("Authorization", customer)
    .expect(200);
  assert.deepEqual(
    body.map((item: typeof event) => item.eventCode),
    ["EARLY", "EV-01"],
  );
});

test("replace details without overwriting concurrent inventory", async () => {
  const {
    body: { _id },
  } = await create().expect(201);
  const put = (data: object) =>
    api
      .put(url + "/" + _id)
      .set("Authorization", admin)
      .send(data);
  await put(details).unset("Authorization").expect(401);
  await put(details).set("Authorization", customer).expect(403);
  await put({ ...details, availableSeats: 99 }).expect(400);
  await put({ ...details, ticketPrice: -1 }).expect(400);
  await put({ ...details, startsAt: "invalid" }).expect(400);
  await Promise.all([
    put({ ...details, name: "Updated" }).expect(200),
    events().updateOne(
      { eventCode: "EV-01" },
      { $inc: { availableSeats: -2 } },
    ),
  ]);
  const saved = await events().findOne({ eventCode: "EV-01" });
  assert.equal(saved?.availableSeats, 3);
  assert.equal(saved?.name, "Updated");
  await create({ ...event, eventCode: "SECOND" }).expect(201);
  await put({ ...details, eventCode: "second" }).expect(409, {
    error: "Event code already registered",
  });
  assert.equal(await events().countDocuments({ eventCode: "EV-01" }), 1);
  await api
    .put(url + "/bad")
    .set("Authorization", admin)
    .send(details)
    .expect(400);
  await api
    .put(url + "/" + new Types.ObjectId())
    .set("Authorization", admin)
    .send(details)
    .expect(404, { error: "Event not found" });
});

test("add positive seats atomically without overflow", async () => {
  const {
    body: { _id },
  } = await create().expect(201);
  const add = (seats: unknown, id = _id) =>
    api
      .post(url + "/" + id + "/add-seats")
      .set("Authorization", admin)
      .send({ seats });
  await add(1).unset("Authorization").expect(401);
  await add(1).set("Authorization", customer).expect(403);
  for (const value of [0, -1, 1.5, "2", null])
    await add(value).expect(400, { error: "Invalid seats" });
  await add(Number.MAX_SAFE_INTEGER).expect(409);
  await add(1, new Types.ObjectId()).expect(404);
  await Promise.all([add(2).expect(200), add(3).expect(200)]);
  assert.equal(
    (await events().findOne({ eventCode: "EV-01" }))?.availableSeats,
    10,
  );
});

test("archive events while retaining cancelled bookings and reserved codes", async () => {
  const {
    body: { _id },
  } = await create().expect(201);
  const target = url + "/" + _id;
  const remove = () => api.delete(target).set("Authorization", admin);
  await remove().unset("Authorization").expect(401);
  await remove().set("Authorization", customer).expect(403);
  const eventId = new Types.ObjectId(_id);
  await bookings().insertOne({
    eventId,
    status: "cancelled",
    totalPrice: 50000,
  });
  await remove().expect(204);
  await remove().expect(404);
  await api.get(url).set("Authorization", customer).expect(200, []);
  await api.put(target).set("Authorization", admin).send(details).expect(404);
  await api
    .post(target + "/add-seats")
    .set("Authorization", admin)
    .send({ seats: 1 })
    .expect(404);
  assert((await events().findOne({ _id: eventId }))?.deletedAt);
  assert.equal((await bookings().findOne({ eventId }))?.totalPrice, 50000);
  await create().expect(409);
});

test("protect confirmed bookings from deletion and rescheduling", async () => {
  const {
    body: { _id },
  } = await create().expect(201);
  const eventId = new Types.ObjectId(_id);
  await bookings().insertOne({
    eventId,
    status: "confirmed",
    totalPrice: 50000,
  });
  const target = url + "/" + _id;
  await api
    .delete(target)
    .set("Authorization", admin)
    .expect(409, { error: "Event has confirmed bookings" });
  await api
    .put(target)
    .set("Authorization", admin)
    .send({ ...details, startsAt: "2098-01-01T00:00:00Z" })
    .expect(409);
  await api
    .put(target)
    .set("Authorization", admin)
    .send({ ...details, ticketPrice: 60000 })
    .expect(200);
  assert.equal((await bookings().findOne({ eventId }))?.totalPrice, 50000);
  assert.equal(
    (await events().findOne({ _id: eventId }))?.startsAt.toISOString(),
    "2099-04-02T12:30:00.000Z",
  );
});
const search = (query: object = {}) =>
  api
    .get(url + "/search")
    .set("Authorization", customer)
    .query(query);
const early = "2098-01-01T00:00:00.000Z";
const late = "2099-01-01T00:00:00.000Z";
async function seedSearch() {
  const rows = [
    ["B", "Jazz [Live]", "Town Hall", "Music", late, 500],
    ["A", "Jazz Workshop", "Studio", "Music Lab", early, 0],
    ["C", "Drama", "Town Square", "Theatre", late, 1000],
    ["D", "Jazz [Live]", "Town Hall", "Music", early, 500],
    ["OLD", "Jazz [Live]", "Town Hall", "Music", "2000-01-01T00:00:00Z", 500],
    ["HIDDEN", "Jazz [Live]", "Town Hall", "Music", early, 500],
  ] as const;
  await events().insertMany(
    rows
      .map(([eventCode, name, venue, category, date, ticketPrice], index) => ({
        _id: new Types.ObjectId(String(index + 1).padStart(24, "0")),
        eventCode,
        name,
        venue,
        category,
        startsAt: new Date(date),
        ticketPrice,
        availableSeats: 0,
        deletedAt: eventCode === "HIDDEN" ? new Date() : null,
      }))
      .reverse(),
  );
}
async function matches(query: object, codes: string[]) {
  const { body } = await search(query).expect(200);
  assert.deepEqual(
    body.map((row: typeof event) => row.eventCode),
    codes,
    "unexpected search results",
  );
}

test("search requires authentication and orders active upcoming events by time and ID", async () => {
  await seedSearch();
  await api.get(url + "/search").expect(401);
  await matches({}, ["A", "D", "B", "C"]);
  await search().set("Authorization", admin).expect(200);
});

test("match literal case insensitive event name fragments", async () => {
  await seedSearch();
  await matches({ name: "  jAzZ " }, ["A", "D", "B"]);
  await matches({ name: "[live]" }, ["D", "B"]);
  await matches({ name: ".*" }, []);
  await matches({ name: "absent" }, []);
  for (const name of [" ", "a".repeat(201), "a\u0000b", ["Jazz", "Drama"]])
    await search({ name }).expect(400);
});

test("filter by literal venue fragments", async () => {
  await seedSearch();
  await matches({ venue: "  tOwN " }, ["D", "B", "C"]);
  await matches({ venue: "Hall|Studio" }, []);
});

test("filter by exact case insensitive category", async () => {
  await seedSearch();
  await matches({ category: " MuSiC " }, ["D", "B"]);
  await matches({ category: "mus" }, []);
  await matches({ category: "Music.*" }, []);
});

test("apply inclusive integer paise bounds and reject invalid ranges", async () => {
  await seedSearch();
  await matches({ minPrice: 500 }, ["D", "B", "C"]);
  await matches({ maxPrice: 0 }, ["A"]);
  await matches({ minPrice: 500, maxPrice: 500 }, ["D", "B"]);
  await matches({ minPrice: 1001 }, []);
  for (const query of [
    { minPrice: 2, maxPrice: 1 },
    { minPrice: "-1" },
    { maxPrice: "1.2" },
    { maxPrice: "1e3" },
    { minPrice: "" },
    { maxPrice: "9007199254740992" },
  ])
    await search(query).expect(400, { error: "Invalid search filters" });
});

test("bound future starts by inclusive UTC days or explicit instants", async () => {
  await seedSearch();
  await matches({ startDate: late }, ["B", "C"]);
  await matches({ endDate: early }, ["A", "D"]);
  await matches({ startDate: "2099-01-01", endDate: "2099-01-01" }, ["B", "C"]);
  await matches({ startDate: early, endDate: "2099-01-01T05:30:00+05:30" }, [
    "A",
    "D",
    "B",
    "C",
  ]);
  await matches({ startDate: "1999-01-01", endDate: "2000-01-01" }, []);
  for (const query of [
    { startDate: late, endDate: early },
    { startDate: "2099-02-30" },
    { endDate: "yesterday" },
    { startDate: "2099-01-01T10:00:00" },
  ])
    await search(query).expect(400);
});
test("combine all filters with AND and retain inclusive end of day", async () => {
  await seedSearch();
  const query = {
    name: "Jazz",
    venue: "Hall",
    category: "MUSIC",
    startDate: "2099-01-01",
    endDate: "2099-01-01",
    minPrice: 500,
    maxPrice: 500,
  };
  await matches(query, ["B"]);
  await matches({ ...query, venue: "Studio" }, []);
  await matches({ ...query, maxPrice: 1000, minPrice: 501 }, []);
  await events().updateOne(
    { eventCode: "B" },
    { $set: { startsAt: new Date("2099-01-01T23:59:59.999Z") } },
  );
  await matches(query, ["B"]);
});
test("reject unknown, operator-shaped and repeated query keys", async () => {
  for (const query of [
    { unknown: "x" },
    { "name[$ne]": "Jazz" },
    { $where: "x" },
    { venue: ["A", "B"] },
    { minPrice: [1, 2] },
    { category: " " },
  ])
    await search(query).expect(400, { error: "Invalid search filters" });
});
