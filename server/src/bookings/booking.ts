import { model, Schema } from "mongoose";
const schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
    eventId: { type: Schema.Types.ObjectId, required: true, ref: "Event" },
    unitPrice: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    tickets: { type: Number, required: true },
    cancelledAt: { type: Date, default: null },
    bookedAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
      required: true,
    },
  },
  { versionKey: false },
);
schema.virtual("event", {
  ref: "Event",
  localField: "eventId",
  foreignField: "_id",
  justOne: true,
});
schema.index({ eventId: 1, status: 1 });
schema.index({ userId: 1, bookedAt: -1, _id: -1 });
export const Booking = model("Booking", schema);
