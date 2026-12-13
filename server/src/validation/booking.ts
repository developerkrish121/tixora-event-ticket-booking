import { z } from "zod";

export const bookEventSchema = z
  .object({ tickets: z.number().int().min(1) })
  .strict();

export const bookingPaginationSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .strict();
