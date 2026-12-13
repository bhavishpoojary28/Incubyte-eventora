import mongoose from "mongoose";
import { Event } from "../events/event";
import { Booking } from "./booking";
export async function reserve(
  eventId: string,
  userId: string,
  tickets: number,
) {
  await Booking.init();
  return mongoose.connection.transaction(async (session) => {
    const bookedAt = new Date();
    const event = await Event.findOneAndUpdate(
      {
        _id: eventId,
        deletedAt: null,
        startsAt: { $gt: bookedAt },
        availableSeats: { $gte: tickets },
      },
      { $inc: { availableSeats: -tickets } },
      { session },
    );
    if (!event) {
      const current = await Event.findOne({
        _id: eventId,
        deletedAt: null,
      }).session(session);
      if (!current) return null;
      return current.startsAt <= bookedAt
        ? "Event already started"
        : "Insufficient seats";
    }
    const totalPrice = event.ticketPrice * tickets;
    if (!Number.isSafeInteger(totalPrice)) throw new TotalOverflow();
    return new Booking({
      unitPrice: event.ticketPrice,
      totalPrice,
      userId,
      eventId,
      tickets,
      bookedAt,
    }).save({ session });
  });
}

export class TotalOverflow extends Error {}
export function historyFor(userId: string) {
  return Booking.find({ userId })
    .populate("event", "name venue category startsAt eventCode")
    .lean()
    .sort({ bookedAt: -1, _id: -1 });
}
export async function cancelFor(id: string, userId: string) {
  return mongoose.connection.transaction(async (session) => {
    const owned = { _id: id, userId };
    const cancelledAt = new Date();
    const booking = await Booking.findOneAndUpdate(
      { ...owned, status: "confirmed" },
      { $set: { status: "cancelled", cancelledAt } },
      { returnDocument: "after", session },
    );
    if (!booking)
      return (await Booking.exists(owned).session(session))
        ? ("already-cancelled" as const)
        : null;
    const restored = await Event.updateOne(
      {
        _id: booking.eventId,
        deletedAt: null,
        startsAt: { $gt: cancelledAt },
        availableSeats: { $lte: Number.MAX_SAFE_INTEGER - booking.tickets },
      },
      { $inc: { availableSeats: booking.tickets } },
      { session },
    );
    if (!restored.matchedCount) throw new CancellationUnavailable();
    return booking;
  });
}

export class CancellationUnavailable extends Error {}
