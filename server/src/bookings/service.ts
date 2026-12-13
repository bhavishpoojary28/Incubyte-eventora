import { Event } from "../events/event";
import { Booking } from "./booking";
export async function reserve(
  eventId: string,
  userId: string,
  tickets: number,
) {
  const event = await Event.findOneAndUpdate(
    { _id: eventId, deletedAt: null, availableSeats: { $gte: tickets } },
    { $inc: { availableSeats: -tickets } },
  );
  if (!event)
    return (await Event.exists({ _id: eventId, deletedAt: null }))
      ? ("Insufficient seats" as const)
      : null;
  return Booking.create({
    unitPrice: event.ticketPrice,
    totalPrice: event.ticketPrice * tickets,
    userId,
    eventId,
    tickets,
    bookedAt: new Date(),
  });
}
