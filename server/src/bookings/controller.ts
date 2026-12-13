import { cancelFor } from "./service";
import type { RequestHandler } from "express";
import { z } from "zod";
import { reserve, historyFor } from "./service";
const bookingBody = z.strictObject({ tickets: z.int().positive() });
export const bookTickets: RequestHandler<{ id: string }> = async (req, res) => {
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
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.status(201).json(booking);
};
export const myBookings: RequestHandler = async (_req, res) => {
  res.json(await historyFor(res.locals.user.id));
};
export const cancelBooking: RequestHandler<{ id: string }> = async (
  req,
  res,
) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
    res.status(400).json({ error: "Invalid booking ID" });
    return;
  }
  const result = await cancelFor(req.params.id, res.locals.user.id);
  if (result === "already-cancelled") {
    res.status(409).json({ error: "Booking already cancelled" });
    return;
  }
  if (!result) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }
  res.json(result);
};
