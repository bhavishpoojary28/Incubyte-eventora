import mongoose from "mongoose";
import { Event } from "./event";
import type { z } from "zod";
import type { searchQuery, details, creation } from "./validation";

type Change =
  { kind: "archive" } | { kind: "update"; fields: z.infer<typeof details> };
export class BookingConflict extends Error {}
export function changeEvent(id: string, change: Change) {
  return mongoose.connection.transaction(async (session) => {
    const filter = { _id: id, deletedAt: null };
    const current = await Event.findOne(filter).session(session);
    if (!current) return null;
    if (
      change.kind === "archive" ||
      change.fields.startsAt.getTime() !== current.startsAt.getTime()
    ) {
      // Future booking transactions must update this same event document.
      const confirmed = await mongoose.connection
        .collection("bookings")
        .findOne(
          { eventId: current._id, status: "confirmed" },
          { session, projection: { _id: 1 } },
        );
      if (confirmed) throw new BookingConflict();
    }
    const fields =
      change.kind === "archive" ? { deletedAt: new Date() } : change.fields;
    return Event.findOneAndUpdate(
      filter,
      { $set: fields },
      { session, returnDocument: "after" },
    );
  });
}
export async function createEvent(data: z.infer<typeof creation>) {
  await Event.init();
  return Event.create(data);
}
function literal(value: string, exact = false) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(exact ? "^" + escaped + "$" : escaped, "i");
}
export function upcoming(filters: z.infer<typeof searchQuery> = {}) {
  return Event.find({
    ...(filters.venue && { venue: literal(filters.venue) }),
    ...(filters.category && { category: literal(filters.category, true) }),
    ...((filters.minPrice !== undefined || filters.maxPrice !== undefined) && {
      ticketPrice: {
        ...(filters.minPrice !== undefined && { $gte: filters.minPrice }),
        ...(filters.maxPrice !== undefined && { $lte: filters.maxPrice }),
      },
    }),
    ...(filters.name && { name: literal(filters.name) }),
    deletedAt: null,
    startsAt: {
      $gt: new Date(),
      ...(filters.startDate && { $gte: filters.startDate }),
      ...(filters.endDate && { $lte: filters.endDate }),
    },
  }).sort({ startsAt: 1, _id: 1 });
}
export async function addSeats(id: string, seats: number) {
  const filter = { _id: id, deletedAt: null };
  const saved = await Event.findOneAndUpdate(
    { ...filter, availableSeats: { $lte: Number.MAX_SAFE_INTEGER - seats } },
    { $inc: { availableSeats: seats } },
    { returnDocument: "after" },
  );
  if (!saved && (await Event.exists(filter))) return "overflow" as const;
  return saved;
}
