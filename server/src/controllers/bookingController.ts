import type { RequestHandler } from "express";
import mongoose, { Types } from "mongoose";
import { Booking } from "../models/booking.js";
import { Event } from "../models/event.js";
import { bookingPaginationSchema } from "../validation/booking.js";

function objectId(value: string | string[] | undefined) {
  return typeof value === "string" && Types.ObjectId.isValid(value)
    ? new Types.ObjectId(value)
    : null;
}

function eventInfo(event: {
  id?: string;
  _id: Types.ObjectId;
  name: string;
  venue: string;
  category: string;
  date: Date;
  price: number;
  availableSeats: number;
}) {
  return {
    id: event.id ?? event._id.toString(),
    name: event.name,
    venue: event.venue,
    category: event.category,
    date: event.date,
    price: event.price,
    availableSeats: event.availableSeats,
  };
}

function bookingInfo(
  booking: InstanceType<typeof Booking>,
  event: Parameters<typeof eventInfo>[0],
) {
  return {
    id: booking.id,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt,
    status: booking.status,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    event: eventInfo(event),
  };
}

export const bookEvent: RequestHandler = async (request, response, next) => {
  const eventId = objectId(request.params.id);
  if (!eventId)
    return void response
      .status(400)
      .json({ success: false, message: "Invalid event ID" });
  const tickets = request.body.tickets as number;
  const session = await mongoose.startSession();
  try {
    let result: ReturnType<typeof bookingInfo> | undefined;
    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate(
        {
          _id: eventId,
          deletedAt: null,
          date: { $gt: new Date() },
          availableSeats: { $gte: tickets },
        },
        { $inc: { availableSeats: -tickets } },
        { returnDocument: "after", session },
      );
      if (!event) {
        const existing = await Event.findById(eventId).session(session);
        if (!existing)
          throw Object.assign(new Error("Event not found"), { status: 404 });
        const message = existing.deletedAt
          ? "Event is archived"
          : existing.date <= new Date()
            ? "Event has already started"
            : "Insufficient seats";
        throw Object.assign(new Error(message), { status: 409 });
      }
      const [booking] = await Booking.create(
        [
          {
            user: request.user!.id,
            event: eventId,
            tickets,
            totalPrice: event.price * tickets,
          },
        ],
        { session },
      );
      if (!booking) throw new Error("Booking creation failed");
      result = bookingInfo(booking, event);
    });
    response.status(201).json({
      success: true,
      message: "Booking confirmed",
      data: { booking: result },
    });
  } catch (error) {
    if (error instanceof Error && "status" in error)
      return void response
        .status((error as Error & { status: number }).status)
        .json({ success: false, message: error.message });
    next(error);
  } finally {
    await session.endSession();
  }
};

export const listMyBookings: RequestHandler = async (
  request,
  response,
  next,
) => {
  const parsed = bookingPaginationSchema.safeParse(request.query);
  if (!parsed.success)
    return void response
      .status(400)
      .json({ success: false, message: "Validation failed" });
  const { page, limit } = parsed.data;
  try {
    const filter = { user: request.user!.id };
    const [records, total] = await Promise.all([
      Booking.find(filter)
        .sort({ bookedAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("event"),
      Booking.countDocuments(filter),
    ]);
    const bookings = records.flatMap((booking) => {
      const event = booking.event as unknown as
        Parameters<typeof eventInfo>[0] | null;
      return event ? [bookingInfo(booking, event)] : [];
    });
    response.json({
      success: true,
      data: {
        bookings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const cancelBooking: RequestHandler = async (
  request,
  response,
  next,
) => {
  const bookingId = objectId(request.params.id);
  if (!bookingId)
    return void response
      .status(400)
      .json({ success: false, message: "Invalid booking ID" });
  const session = await mongoose.startSession();
  try {
    let result: ReturnType<typeof bookingInfo> | undefined;
    await session.withTransaction(async () => {
      const existing = await Booking.findOne({
        _id: bookingId,
        user: request.user!.id,
      }).session(session);
      if (!existing)
        throw Object.assign(new Error("Booking not found"), { status: 404 });
      if (existing.status !== "confirmed")
        throw Object.assign(new Error("Booking is already cancelled"), {
          status: 409,
        });
      const event = await Event.findById(existing.event).session(session);
      if (!event)
        throw Object.assign(new Error("Event not found"), { status: 409 });
      if (event.date <= new Date())
        throw Object.assign(new Error("The event has already started"), {
          status: 409,
        });
      const booking = await Booking.findOneAndUpdate(
        { _id: bookingId, user: request.user!.id, status: "confirmed" },
        { $set: { status: "cancelled" } },
        { returnDocument: "after", session },
      );
      if (!booking)
        throw Object.assign(new Error("Booking is already cancelled"), {
          status: 409,
        });
      const updatedEvent = await Event.findByIdAndUpdate(
        existing.event,
        { $inc: { availableSeats: existing.tickets } },
        { returnDocument: "after", session },
      );
      if (!updatedEvent)
        throw Object.assign(new Error("Event not found"), { status: 409 });
      result = bookingInfo(booking, updatedEvent);
    });
    response.json({
      success: true,
      message: "Booking cancelled",
      data: { booking: result },
    });
  } catch (error) {
    if (error instanceof Error && "status" in error)
      return void response
        .status((error as Error & { status: number }).status)
        .json({ success: false, message: error.message });
    next(error);
  } finally {
    await session.endSession();
  }
};
