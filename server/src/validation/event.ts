import { z } from "zod";
import { eventCategories } from "../models/event.js";

const editableEventFields = {
  eventCode: z
    .string()
    .trim()
    .min(1)
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(5000),
  venue: z.string().trim().min(1).max(300),
  category: z.enum(eventCategories),
  date: z.iso
    .datetime()
    .transform((value) => new Date(value))
    .refine((value) => value > new Date(), {
      message: "Event date must be in the future",
    }),
  price: z.number().finite().nonnegative(),
};

export const createEventSchema = z
  .object({
    ...editableEventFields,
    totalSeats: z.number().int().positive(),
  })
  .strict();

export const updateEventSchema = z
  .object(editableEventFields)
  .strict()
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export const addSeatsSchema = z
  .object({ seats: z.number().int().min(1).max(1_000_000) })
  .strict();

export const paginationSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .strict();

export const eventSearchSchema = paginationSchema
  .extend({
    name: z.string().trim().min(1).max(200).optional(),
    venue: z.string().trim().min(1).max(300).optional(),
    category: z.enum(eventCategories).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    minPrice: z.coerce.number().finite().nonnegative().optional(),
    maxPrice: z.coerce.number().finite().nonnegative().optional(),
  })
  .strict()
  .refine(
    (value) =>
      !value.startDate || !value.endDate || value.startDate <= value.endDate,
    {
      message: "startDate must not be after endDate",
      path: ["startDate"],
    },
  )
  .refine(
    (value) =>
      value.minPrice === undefined ||
      value.maxPrice === undefined ||
      value.minPrice <= value.maxPrice,
    {
      message: "minPrice must not exceed maxPrice",
      path: ["minPrice"],
    },
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
