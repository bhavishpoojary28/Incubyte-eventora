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

export type Registration = z.infer<typeof registration>;
