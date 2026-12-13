import type { Request, Response } from "express";
import mongoose from "mongoose";
import { createApp } from "../server/src/app";
import { connectDatabase } from "../server/src/database";

let app: ReturnType<typeof createApp> | undefined;
let databaseConnection: Promise<void> | undefined;

export default async function handler(req: Request, res: Response) {
  const uri = process.env.MONGODB_URI;
  const jwtSecret = process.env.JWT_SECRET;

  if (!uri || !jwtSecret || jwtSecret.trim().length < 32) {
    res.status(503).json({ error: "Service is not configured" });
    return;
  }

  app ??= createApp(jwtSecret);

  if (!databaseConnection) {
    databaseConnection = connectDatabase(uri)
      .then(() => undefined)
      .catch((error: unknown) => {
        databaseConnection = undefined;
        throw error;
      });
  }

  try {
    await databaseConnection;
    return app(req, res);
  } catch {
    await mongoose.disconnect().catch(() => undefined);
    databaseConnection = undefined;
    res.status(503).json({ error: "Database unavailable" });
  }
}
