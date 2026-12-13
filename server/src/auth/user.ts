import { model, Schema } from "mongoose";
export const User = model(
  "User",
  new Schema(
    {
      name: { type: String, required: true },
      email: { type: String, required: true },
      passwordHash: { type: String, required: true, select: false },
      role: {
        type: String,
        enum: ["customer", "admin"],
        default: "customer",
        required: true,
      },
    },
    { timestamps: true },
  ),
);
