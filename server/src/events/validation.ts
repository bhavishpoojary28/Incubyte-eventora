import { z } from "zod";
const text = z.string().trim().min(1).max(200);
const quantity = z.int().nonnegative();
export const details = z.strictObject({
  eventCode: text.toUpperCase(),
  name: text,
  venue: text,
  category: text,
  startsAt: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .refine((date) => date.getTime() > Date.now()),
  ticketPrice: quantity,
});
export const creation = details.extend({ availableSeats: quantity });
export const addition = z.strictObject({ seats: z.int().positive() });
const term = text.refine((value) => !value.includes("\0")).optional();
const price = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(quantity)
  .optional();
export const searchQuery = z
  .strictObject({
    venue: term,
    minPrice: price,
    maxPrice: price,
    category: term,
    name: term,
  })
  .refine(
    (q) =>
      q.minPrice === undefined ||
      q.maxPrice === undefined ||
      q.minPrice <= q.maxPrice,
  );
