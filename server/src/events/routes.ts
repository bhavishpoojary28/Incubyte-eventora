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
