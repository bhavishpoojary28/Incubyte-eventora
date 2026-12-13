import { Router } from "express";
import { Event } from "./event";
export const events = Router();
events.post("/", async (req, res) => {
  await Event.init();
  res.status(201).json(await Event.create(req.body));
});
