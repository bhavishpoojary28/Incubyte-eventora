import { Router } from "express";
import { register } from "./service";
export function authRouter(_secret?: string) {
  const router = Router();
  router.post("/register", async (req, res) => {
    res.status(201).json(await register(req.body));
  });
  return router;
}
