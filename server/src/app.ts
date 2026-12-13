import express from "express";
export function createApp() {
  const app = express();
  app.use(express.json());
  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });
  return app;
}
