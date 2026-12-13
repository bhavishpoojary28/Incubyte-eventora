import { z } from "zod";
export const credentials = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z
    .string()
    .min(8)
    .refine((p) => Buffer.byteLength(p) <= 72),
});
export const registration = credentials
  .extend({ name: z.string().trim().min(1).max(100) })
  .strict();
import { Router } from "express";
import { register } from "./service";
export function authRouter(_secret?: string) {
  const router = Router();
  router.post("/register", async (req, res) => {
    const data = registration.safeParse(req.body);
    if (!data.success) {
      res.status(400).json({ error: "Invalid registration" });
      return;
    }
    res.status(201).json(await register(data.data));
  });
  router.post("/login", async (req, res) => {
    const data = credentials.strict().safeParse(req.body);
    if (!data.success) {
      res.status(400).json({ error: "Invalid login" });
      return;
    }
    res.status(401).json({ error: "Invalid credentials" });
  });
  return router;
}
