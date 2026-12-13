import { z } from "zod";
import { reserve } from "../bookings/service";
import { Router } from "express";
import { Types } from "mongoose";
import { requireAdmin } from "../auth/middleware";
import { searchQuery, creation, details, addition } from "./validation";
import { createEvent, upcoming, changeEvent, addSeats } from "./service";
export const events = Router();
const missing = { error: "Event not found" };
events.get("/", async (_req, res) => {
  res.json(await upcoming());
});
events.post("/", requireAdmin, async (req, res) => {
  const data = creation.safeParse(req.body);
  if (!data.success) {
    res.status(400).json({ error: "Invalid event" });
    return;
  }
  res.status(201).json(await createEvent(data.data));
});
events.param("id", (_req, res, next, id: string) => {
  if (!Types.ObjectId.isValid(id)) {
    res.status(400).json({ error: "Invalid event ID" });
    return;
  }
  next();
});
events.put("/:id", requireAdmin, async (req, res) => {
  const data = details.safeParse(req.body);
  if (!data.success) {
    res.status(400).json({ error: "Invalid event" });
    return;
  }
  const saved = await changeEvent(req.params.id, {
    kind: "update",
    fields: data.data,
  });
  if (!saved) {
    res.status(404).json(missing);
    return;
  }
  res.json(saved);
});
events.post("/:id/add-seats", requireAdmin, async (req, res) => {
  const data = addition.safeParse(req.body);
  if (!data.success) {
    res.status(400).json({ error: "Invalid seats" });
    return;
  }
  const saved = await addSeats(req.params.id, data.data.seats);
  if (saved === "overflow") {
    res.status(409).json({ error: "Seat limit exceeded" });
    return;
  }
  if (!saved) {
    res.status(404).json(missing);
    return;
  }
  res.json(saved);
});
events.delete("/:id", requireAdmin, async (req, res) => {
  const saved = await changeEvent(req.params.id, { kind: "archive" });
  if (!saved) {
    res.status(404).json(missing);
    return;
  }
  res.sendStatus(204);
});
events.get("/search", async (req, res) => {
  const result = searchQuery.safeParse(req.query);
  if (!result.success) {
    res.status(400).json({ error: "Invalid search filters" });
    return;
  }
  res.json(await upcoming(result.data));
});
const bookingBody = z.strictObject({ tickets: z.int().positive() });
events.post("/:id/book", async (req, res) => {
  const input = bookingBody.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: "Tickets must be a positive integer" });
    return;
  }
  const booking = await reserve(
    req.params.id,
    res.locals.user.id,
    input.data.tickets,
  );
  if (typeof booking === "string") {
    res.status(409).json({ error: booking });
    return;
  }
  if (!booking) {
    res.status(404).json(missing);
    return;
  }
  res.status(201).json(booking);
});
