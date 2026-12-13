import mongoose from "mongoose";
import { Event } from "./event";
import type { z } from "zod";
import type { details } from "./validation";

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
