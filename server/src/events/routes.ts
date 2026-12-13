import { addition } from "./validation";
import { creation } from "./validation";
import { requireAdmin } from "../auth/middleware";
import { Router } from "express";
import { Event } from "./event";
export const events = Router();
events.post("/", requireAdmin, async (req, res) => {
  const data = creation.safeParse(req.body);
  if (!data.success) {
    res.status(400).json({ error: "Invalid event" });
    return;
  }
  await Event.init();
  res.status(201).json(await Event.create(data.data));
});
events.get("/", async (_req, res) => {
  res.json(
    await Event.find({ deletedAt: null, startsAt: { $gt: new Date() } }).sort({
      startsAt: 1,
      _id: 1,
    }),
  );
});
import { details } from "./validation";
import { Types } from "mongoose";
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
  const saved = await Event.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: data.data },
    { returnDocument: "after" },
  );
  if (!saved) {
    res.status(404).json({ error: "Event not found" });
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
  const { seats } = data.data;
  const saved = await Event.findOneAndUpdate(
    {
      _id: req.params.id,
      deletedAt: null,
      availableSeats: { $lte: Number.MAX_SAFE_INTEGER - seats },
    },
    { $inc: { availableSeats: seats } },
    { returnDocument: "after" },
  );
  if (!saved) {
    if (await Event.exists({ _id: req.params.id, deletedAt: null })) {
      res.status(409).json({ error: "Seat limit exceeded" });
      return;
    }
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.json(saved);
});
events.delete("/:id", requireAdmin, async (req, res) => {
  const saved = await Event.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: { deletedAt: new Date() } },
  );
  if (!saved) {
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.sendStatus(204);
});
