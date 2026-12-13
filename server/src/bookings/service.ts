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
    return new Booking({
      unitPrice: event.ticketPrice,
      totalPrice: event.ticketPrice * tickets,
      userId,
      eventId,
      tickets,
      bookedAt,
    }).save({ session });
  });
}
