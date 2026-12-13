import { Router } from "express";
import { myBookings } from "./controller";
export const bookings = Router();
bookings.get("/me", myBookings);
