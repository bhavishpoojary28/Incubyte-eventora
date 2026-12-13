import { Router } from "express";
import { myBookings, cancelBooking } from "./controller";
export const bookings = Router();
bookings.get("/me", myBookings);
bookings.post("/:id/cancel", cancelBooking);
