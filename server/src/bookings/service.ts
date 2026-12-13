import { Event } from "../events/event";
import { Booking } from "./booking";
export async function reserve(
  eventId: string,
  userId: string,
  tickets: number,
) {
  const event = await Event.findOneAndUpdate(
    { _id: eventId, deletedAt: null },
    { $inc: { availableSeats: -tickets } },
  );
  if (!event) return null;
  return Booking.create({
    unitPrice: event.ticketPrice,
    totalPrice: event.ticketPrice * tickets,
    userId,
    eventId,
    tickets,
    bookedAt: new Date(),
  });
}
