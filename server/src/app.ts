import { bookings } from "./bookings/routes";
import { CancellationUnavailable, TotalOverflow } from "./bookings/service";
import { BookingConflict } from "./events/service";
import { authenticate } from "./auth/middleware";
import { events } from "./events/routes";
import express, { type ErrorRequestHandler } from "express";
import { authRouter } from "./auth/routes";
export function createApp(secret: string) {
  const app = express();
  app.use(express.json());
  app.use("/api/bookings", authenticate(secret), bookings);
  app.use("/api/events", authenticate(secret), events);
  app.use("/api/auth", authRouter(secret));
  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });
  const errors: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (err instanceof CancellationUnavailable) {
      res.status(409).json({ error: "Cancellation unavailable" });
      return;
    }
    if (err instanceof TotalOverflow) {
      res.status(409).json({ error: "Booking total exceeds safe limit" });
      return;
    }
    if (err instanceof BookingConflict) {
      res.status(409).json({ error: "Event has confirmed bookings" });
      return;
    }
    if (err.code === 11000) {
      res.status(409).json({
        error: err.keyPattern?.eventCode
          ? "Event code already registered"
          : "Email already registered",
      });
      return;
    }
    if (err.type === "entity.parse.failed") {
      res.status(400).json({ error: "Invalid JSON" });
      return;
    }
    res.status(500).json({ error: "Internal error" });
  };
  app.use(errors);
  return app;
}
