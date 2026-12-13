import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { loadEnvironment } from "../src/config/environment.js";
import { Booking } from "../src/models/booking.js";
import { Event } from "../src/models/event.js";
import { User } from "../src/models/user.js";
import { signAuthToken } from "../src/services/token.js";

const environment = loadEnvironment();
const jwt = { secret: process.env.JWT_SECRET!, expiresIn: "1h" };
const app = createApp({ corsOrigin: environment.CORS_ORIGIN, jwt });
const bookingIds: string[] = [];
const eventIds: string[] = [];
const userIds: string[] = [];

async function user() {
  const record = await User.create({
    name: "Booking tester",
    email: `booking.${randomUUID()}@example.com`,
    password: "secure-password",
  });
  userIds.push(record.id);
  return record;
}

async function event(overrides: Record<string, unknown> = {}) {
  const record = await Event.create({
    eventCode: `booking-${randomUUID()}`,
    name: "Booking test event",
    description: "Test-owned event",
    venue: "Test venue",
    category: "concert",
    date: new Date(Date.now() + 86_400_000),
    price: 250,
    totalSeats: 10,
    availableSeats: 10,
    ...overrides,
  });
  eventIds.push(record.id);
  return record;
}

function token(id: string) {
  return signAuthToken(id, jwt);
}
function auth(value: string) {
  return { Authorization: `Bearer ${value}` };
}
function track(response: request.Response) {
  const id = response.body.data?.booking?.id;
  if (id) bookingIds.push(id);
  return response;
}

beforeAll(async () => {
  await connectDatabase(environment.MONGODB_URI);
  await Promise.all([User.init(), Event.init(), Booking.init()]);
}, 30_000);

afterEach(async () => {
  if (bookingIds.length)
    await Booking.deleteMany({ _id: { $in: bookingIds.splice(0) } });
  if (eventIds.length)
    await Event.deleteMany({ _id: { $in: eventIds.splice(0) } });
  if (userIds.length)
    await User.deleteMany({ _id: { $in: userIds.splice(0) } });
});

afterAll(async () => disconnectDatabase());

describe("booking model", () => {
  it("validates required references, positive integer tickets, price, and status", async () => {
    const owner = await user();
    const target = await event();
    const valid = new Booking({
      user: owner.id,
      event: target.id,
      tickets: 2,
      totalPrice: 500,
    });
    await expect(valid.validate()).resolves.toBeUndefined();
    for (const input of [
      { event: target.id, tickets: 1, totalPrice: 1 },
      { user: owner.id, tickets: 1, totalPrice: 1 },
      { user: owner.id, event: target.id, tickets: 0, totalPrice: 1 },
      { user: owner.id, event: target.id, tickets: 1.5, totalPrice: 1 },
      { user: owner.id, event: target.id, tickets: 1, totalPrice: -1 },
      {
        user: owner.id,
        event: target.id,
        tickets: 1,
        totalPrice: 1,
        status: "pending",
      },
    ])
      await expect(new Booking(input).validate()).rejects.toBeTruthy();
  });
});

describe("booking API", () => {
  it("requires authentication and validates IDs and ticket quantities", async () => {
    const owner = await user();
    const target = await event();
    expect(
      (
        await request(app)
          .post(`/api/events/${target.id}/book`)
          .send({ tickets: 1 })
      ).status,
    ).toBe(401);
    expect(
      (
        await request(app)
          .post("/api/events/not-an-id/book")
          .set(auth(token(owner.id)))
          .send({ tickets: 1 })
      ).status,
    ).toBe(400);
    for (const tickets of [0, -1, 1.5, "2"])
      expect(
        (
          await request(app)
            .post(`/api/events/${target.id}/book`)
            .set(auth(token(owner.id)))
            .send({ tickets })
        ).status,
      ).toBe(400);
  });

  it("books atomically, snapshots price, and never trusts client-owned fields", async () => {
    const owner = await user();
    const target = await event();
    const response = track(
      await request(app)
        .post(`/api/events/${target.id}/book`)
        .set(auth(token(owner.id)))
        .send({ tickets: 2 }),
    );
    expect(response.status).toBe(201);
    expect(response.body.data.booking).toMatchObject({
      tickets: 2,
      totalPrice: 500,
      status: "confirmed",
      event: { category: "concert" },
    });
    expect(response.body.data.booking).not.toHaveProperty("user");
    expect((await Event.findById(target.id))!.availableSeats).toBe(8);
    await Event.updateOne({ _id: target.id }, { price: 999 });
    expect(
      (await Booking.findById(response.body.data.booking.id))!.totalPrice,
    ).toBe(500);
  });

  it("rejects client-supplied booking ownership, price, and status", async () => {
    const [owner, other] = await Promise.all([user(), user()]);
    const target = await event();
    const response = await request(app)
      .post(`/api/events/${target.id}/book`)
      .set(auth(token(owner.id)))
      .send({
        tickets: 1,
        user: other.id,
        totalPrice: 0,
        status: "cancelled",
      });

    expect(response.status).toBe(400);
    expect((await Event.findById(target.id))?.availableSeats).toBe(10);
    expect(await Booking.exists({ event: target.id })).toBeNull();
  });

  it.each([
    ["insufficient seats", { availableSeats: 1 }, 409],
    ["started event", { date: new Date(Date.now() - 1_000) }, 409],
    ["archived event", { deletedAt: new Date() }, 409],
  ])("rejects %s", async (_name, overrides, status) => {
    const owner = await user();
    const target = await event(overrides);
    const response = await request(app)
      .post(`/api/events/${target.id}/book`)
      .set(auth(token(owner.id)))
      .send({ tickets: 2 });
    expect(response.status).toBe(status);
    expect((await Event.findById(target.id))!.availableSeats).toBe(
      "availableSeats" in overrides ? overrides.availableSeats : 10,
    );
  });

  it("prevents concurrent overselling", async () => {
    const [first, second] = await Promise.all([user(), user()]);
    const target = await event({ totalSeats: 3, availableSeats: 3 });
    const responses = await Promise.all(
      [first, second].map((owner) =>
        request(app)
          .post(`/api/events/${target.id}/book`)
          .set(auth(token(owner.id)))
          .send({ tickets: 2 }),
      ),
    );
    responses.filter((response) => response.status === 201).forEach(track);
    expect(responses.map((response) => response.status).sort()).toEqual([
      201, 409,
    ]);
    expect((await Event.findById(target.id))!.availableSeats).toBe(1);
  });

  it("does not deduct seats when authentication fails", async () => {
    const owner = await user();
    const target = await event();
    await User.deleteOne({ _id: owner.id });
    const response = await request(app)
      .post(`/api/events/${target.id}/book`)
      .set(auth(token(owner.id)))
      .send({ tickets: 1 });
    expect(response.status).toBe(401);
    expect((await Event.findById(target.id))!.availableSeats).toBe(10);
  });

  it("rolls back a transactional seat deduction when booking creation fails", async () => {
    const owner = await user();
    const target = await event();
    const session = await Booking.startSession();
    await expect(
      session.withTransaction(async () => {
        await Event.updateOne(
          { _id: target.id },
          { $inc: { availableSeats: -1 } },
          { session },
        );
        await Booking.create(
          [{ user: owner.id, event: target.id, tickets: 0, totalPrice: 250 }],
          { session },
        );
      }),
    ).rejects.toBeTruthy();
    await session.endSession();
    expect((await Event.findById(target.id))!.availableSeats).toBe(10);
  });

  it("returns only the authenticated user's newest bookings with pagination and archived events", async () => {
    const [owner, other] = await Promise.all([user(), user()]);
    const target = await event();
    const mine = track(
      await request(app)
        .post(`/api/events/${target.id}/book`)
        .set(auth(token(owner.id)))
        .send({ tickets: 1 }),
    );
    track(
      await request(app)
        .post(`/api/events/${target.id}/book`)
        .set(auth(token(other.id)))
        .send({ tickets: 1 }),
    );
    await Event.updateOne({ _id: target.id }, { deletedAt: new Date() });
    const response = await request(app)
      .get("/api/bookings/me?page=1&limit=1")
      .set(auth(token(owner.id)));
    expect(response.status).toBe(200);
    expect(response.body.data.bookings).toHaveLength(1);
    expect(response.body.data.bookings[0]).toMatchObject({
      id: mine.body.data.booking.id,
      event: { name: target.name },
    });
    expect(response.body.data.pagination).toMatchObject({
      page: 1,
      limit: 1,
      total: 1,
    });
  });

  it("allows only the owner to cancel once and restores archived-event seats exactly once", async () => {
    const [owner, other] = await Promise.all([user(), user()]);
    const target = await event();
    const booked = track(
      await request(app)
        .post(`/api/events/${target.id}/book`)
        .set(auth(token(owner.id)))
        .send({ tickets: 2 }),
    );
    const id = booked.body.data.booking.id;
    expect(
      (
        await request(app)
          .post(`/api/bookings/${id}/cancel`)
          .set(auth(token(other.id)))
      ).status,
    ).toBe(404);
    await Event.updateOne({ _id: target.id }, { deletedAt: new Date() });
    expect(
      (
        await request(app)
          .post(`/api/bookings/${id}/cancel`)
          .set(auth(token(owner.id)))
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .post(`/api/bookings/${id}/cancel`)
          .set(auth(token(owner.id)))
      ).status,
    ).toBe(409);
    expect((await Event.findById(target.id))!.availableSeats).toBe(10);
    expect((await Booking.findById(id))!.status).toBe("cancelled");
  });

  it("rejects cancellation at or after event start", async () => {
    const owner = await user();
    const target = await event();
    const booked = track(
      await request(app)
        .post(`/api/events/${target.id}/book`)
        .set(auth(token(owner.id)))
        .send({ tickets: 1 }),
    );
    await Event.updateOne(
      { _id: target.id },
      { date: new Date(Date.now() - 1_000) },
    );
    expect(
      (
        await request(app)
          .post(`/api/bookings/${booked.body.data.booking.id}/cancel`)
          .set(auth(token(owner.id)))
      ).status,
    ).toBe(409);
    expect((await Event.findById(target.id))!.availableSeats).toBe(9);
  });

  it("handles concurrent cancellation without restoring seats twice", async () => {
    const owner = await user();
    const target = await event();
    const booked = track(
      await request(app)
        .post(`/api/events/${target.id}/book`)
        .set(auth(token(owner.id)))
        .send({ tickets: 3 }),
    );
    const path = `/api/bookings/${booked.body.data.booking.id}/cancel`;
    const responses = await Promise.all([
      request(app)
        .post(path)
        .set(auth(token(owner.id))),
      request(app)
        .post(path)
        .set(auth(token(owner.id))),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 409,
    ]);
    expect((await Event.findById(target.id))!.availableSeats).toBe(10);
  });
});
