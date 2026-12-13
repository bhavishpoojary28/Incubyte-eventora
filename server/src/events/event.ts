import { Schema, model } from "mongoose";
const schema = new Schema(
  {
    eventCode: {
      type: String,
      trim: true,
      unique: true,
      uppercase: true,
      required: true,
    },
    name: { type: String, required: true },
    venue: { type: String, required: true },
    category: { type: String, required: true },
    startsAt: { type: Date, required: true },
    ticketPrice: { type: Number, required: true },
    availableSeats: { type: Number, required: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);
schema.index({ deletedAt: 1, startsAt: 1, _id: 1 });
export const Event = model("Event", schema);
