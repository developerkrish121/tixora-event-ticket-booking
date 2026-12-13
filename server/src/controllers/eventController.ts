import type { RequestHandler } from "express";
import { Types, type QueryFilter } from "mongoose";
import { Event, type EventDocument } from "../models/event.js";
import {
  eventSearchSchema,
  paginationSchema,
  type CreateEventInput,
  type UpdateEventInput,
} from "../validation/event.js";

export function eventResponse(event: InstanceType<typeof Event>) {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    date: event.date,
    price: event.price,
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

export const createEvent: RequestHandler = async (request, response, next) => {
  try {
    const input = request.body as CreateEventInput;
    const event = await Event.create({
      ...input,
      availableSeats: input.totalSeats,
    });
    response.status(201).json({
      success: true,
      message: "Event created",
      data: { event: eventResponse(event) },
    });
  } catch (error) {
    next(error);
  }
};

function validationError(
  response: Parameters<RequestHandler>[1],
  error: { issues: Array<{ path: PropertyKey[]; message: string }> },
) {
  response.status(400).json({
    success: false,
    message: "Validation failed",
    errors: error.issues.map((issue) => ({
      field: issue.path.join(".") || "query",
      message: issue.message,
    })),
  });
}

function parseId(id: string | string[] | undefined): Types.ObjectId | null {
  return typeof id === "string" && Types.ObjectId.isValid(id)
    ? new Types.ObjectId(id)
    : null;
}

async function eventPage(
  filter: QueryFilter<EventDocument>,
  page: number,
  limit: number,
) {
  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort({ date: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Event.countDocuments(filter),
  ]);
  return {
    events: events.map(eventResponse),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export const listEvents: RequestHandler = async (request, response, next) => {
  const parsed = paginationSchema.safeParse(request.query);
  if (!parsed.success) return validationError(response, parsed.error);
  try {
    const data = await eventPage(
      { deletedAt: null, date: { $gte: new Date() } },
      parsed.data.page,
      parsed.data.limit,
    );
    response.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getEvent: RequestHandler = async (request, response, next) => {
  const id = parseId(request.params.id);
  if (!id)
    return void response
      .status(400)
      .json({ success: false, message: "Invalid event ID" });
  try {
    const event = await Event.findOne({ _id: id, deletedAt: null });
    if (!event)
      return void response
        .status(404)
        .json({ success: false, message: "Event not found" });
    response.json({ success: true, data: { event: eventResponse(event) } });
  } catch (error) {
    next(error);
  }
};

export const updateEvent: RequestHandler = async (request, response, next) => {
  const id = parseId(request.params.id);
  if (!id)
    return void response
      .status(400)
      .json({ success: false, message: "Invalid event ID" });
  try {
    const event = await Event.findOneAndUpdate(
      { _id: id, deletedAt: null },
      request.body as UpdateEventInput,
      { returnDocument: "after", runValidators: true },
    );
    if (!event)
      return void response
        .status(404)
        .json({ success: false, message: "Event not found" });
    response.json({
      success: true,
      message: "Event updated",
      data: { event: eventResponse(event) },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEvent: RequestHandler = async (request, response, next) => {
  const id = parseId(request.params.id);
  if (!id)
    return void response
      .status(400)
      .json({ success: false, message: "Invalid event ID" });
  try {
    const event = await Event.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { returnDocument: "after" },
    );
    if (!event)
      return void response
        .status(404)
        .json({ success: false, message: "Event not found" });
    response.json({ success: true, message: "Event archived" });
  } catch (error) {
    next(error);
  }
};

export const addSeats: RequestHandler = async (request, response, next) => {
  const id = parseId(request.params.id);
  if (!id)
    return void response
      .status(400)
      .json({ success: false, message: "Invalid event ID" });
  try {
    const event = await Event.findOneAndUpdate(
      { _id: id, deletedAt: null },
      {
        $inc: {
          totalSeats: request.body.seats as number,
          availableSeats: request.body.seats as number,
        },
      },
      { returnDocument: "after", runValidators: true },
    );
    if (!event)
      return void response
        .status(404)
        .json({ success: false, message: "Event not found" });
    response.json({
      success: true,
      message: "Seats added",
      data: { event: eventResponse(event) },
    });
  } catch (error) {
    next(error);
  }
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const searchEvents: RequestHandler = async (request, response, next) => {
  const parsed = eventSearchSchema.safeParse(request.query);
  if (!parsed.success) return validationError(response, parsed.error);
  const {
    page,
    limit,
    name,
    venue,
    category,
    startDate,
    endDate,
    minPrice,
    maxPrice,
  } = parsed.data;
  const dateFilter: { $gte: Date; $lte?: Date } = {
    $gte: startDate && startDate > new Date() ? startDate : new Date(),
  };
  if (endDate) dateFilter.$lte = endDate;
  const filter: QueryFilter<EventDocument> = {
    deletedAt: null,
    date: dateFilter,
  };
  if (name) filter.name = { $regex: escapeRegex(name), $options: "i" };
  if (venue) filter.venue = { $regex: escapeRegex(venue), $options: "i" };
  if (category) filter.category = category;
  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter: { $gte?: number; $lte?: number } = {};
    if (minPrice !== undefined) priceFilter.$gte = minPrice;
    if (maxPrice !== undefined) priceFilter.$lte = maxPrice;
    filter.price = priceFilter;
  }
  try {
    response.json({
      success: true,
      data: await eventPage(filter, page, limit),
    });
  } catch (error) {
    next(error);
  }
};
