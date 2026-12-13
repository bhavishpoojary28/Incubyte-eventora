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
function dateBound(end: boolean) {
  return z
    .union([z.iso.date(), z.iso.datetime({ offset: true })])
    .transform(
      (value) =>
        new Date(
          value.length === 10
            ? value + (end ? "T23:59:59.999Z" : "T00:00:00.000Z")
            : value,
        ),
    )
    .pipe(z.date())
    .optional();
}
export const searchQuery = z
  .strictObject({
    venue: term,
    startDate: dateBound(false),
    endDate: dateBound(true),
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
  )
  .refine((q) => !q.startDate || !q.endDate || q.startDate <= q.endDate);
