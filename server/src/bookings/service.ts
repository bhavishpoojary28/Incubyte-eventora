import { Event } from "../events/event";
import { Booking } from "./booking";
export async function reserve(
  eventId: string,
  userId: string,
  tickets: number,
) {
  const bookedAt = new Date();
  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      deletedAt: null,
      startsAt: { $gt: bookedAt },
      availableSeats: { $gte: tickets },
    },
    { $inc: { availableSeats: -tickets } },
  );
  if (!event) {
    const current = await Event.findOne({ _id: eventId, deletedAt: null });
    if (!current) return null;
    return current.startsAt <= bookedAt
      ? "Event already started"
      : "Insufficient seats";
  }
  return Booking.create({
    unitPrice: event.ticketPrice,
    totalPrice: event.ticketPrice * tickets,
    userId,
    eventId,
    tickets,
    bookedAt,
  });
}
