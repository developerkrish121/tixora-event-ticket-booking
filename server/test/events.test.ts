import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { loadEnvironment } from "../src/config/environment.js";
import { Event } from "../src/models/event.js";
import { User } from "../src/models/user.js";
import { signAuthToken } from "../src/services/token.js";

const environment = loadEnvironment();
const jwt = { secret: process.env.JWT_SECRET!, expiresIn: "1h" };
const app = createApp({ corsOrigin: environment.CORS_ORIGIN, jwt });
const eventIds: string[] = [];
const userIds: string[] = [];

function eventInput(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: `evt-${randomUUID()}`,
    name: "Summer Music Festival",
    description: "Live music festival",
    venue: "City Convention Centre",
    category: "concert",
    date: new Date(Date.now() + 86_400_000).toISOString(),
    price: 999,
    totalSeats: 500,
    ...overrides,
  };
}

async function createUser(role: "user" | "admin") {
  const user = await User.create({
    name: `${role} event tester`,
    email: `event.${randomUUID()}@example.com`,
    password: "secure-password",
    role,
  });
  userIds.push(user.id);
  return user;
}

async function adminToken() {
  return signAuthToken((await createUser("admin")).id, jwt);
}

async function createEventRecord(overrides: Record<string, unknown> = {}) {
  const event = await new Event({
    ...eventInput(),
    availableSeats: 500,
    ...overrides,
  }).save();
  eventIds.push(event.id);
  return event;
}

function track(response: request.Response) {
  if (response.body.data?.event?.id) eventIds.push(response.body.data.event.id);
  return response;
}

describe("Event model and creation", () => {
  beforeAll(async () => {
    await connectDatabase(environment.MONGODB_URI);
    await Promise.all([User.init(), Event.init()]);
  }, 30_000);

  afterEach(async () => {
    if (eventIds.length)
      await Event.deleteMany({ _id: { $in: eventIds.splice(0) } });
    if (userIds.length)
      await User.deleteMany({ _id: { $in: userIds.splice(0) } });
  });

  afterAll(async () => disconnectDatabase());

  it("creates and normalizes a valid event with timestamps", async () => {
    const event = await new Event({
      ...eventInput(),
      availableSeats: 500,
    }).save();
    eventIds.push(event.id);
    expect(event.eventCode).toMatch(/^EVT-/);
    expect(event.createdAt).toBeInstanceOf(Date);
    expect(event.updatedAt).toBeInstanceOf(Date);
  });

  it.each([
    ["eventCode", undefined],
    ["name", undefined],
    ["description", undefined],
    ["venue", undefined],
    ["category", "invalid"],
    ["date", "invalid"],
    ["price", -1],
    ["price", Number.POSITIVE_INFINITY],
    ["totalSeats", 0],
    ["totalSeats", 1.5],
    ["availableSeats", -1],
    ["availableSeats", 1.5],
  ])("rejects invalid model field %s", async (field, value) => {
    const input = { ...eventInput(), availableSeats: 10, [field]: value };
    await expect(new Event(input).validate()).rejects.toBeTruthy();
  });

  it("rejects available seats above total seats", async () => {
    await expect(
      new Event({
        ...eventInput({ totalSeats: 10 }),
        availableSeats: 11,
      }).validate(),
    ).rejects.toBeTruthy();
  });

  it("enforces unique normalized event codes in MongoDB", async () => {
    const code = `evt-${randomUUID()}`;
    const first = await new Event({
      ...eventInput({ eventCode: code }),
      availableSeats: 500,
    }).save();
    eventIds.push(first.id);
    await expect(
      new Event({
        ...eventInput({ eventCode: code.toUpperCase() }),
        availableSeats: 500,
      }).save(),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("allows only admins to create an event and initializes available seats", async () => {
    const admin = await adminToken();
    const response = track(
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${admin}`)
        .send(eventInput()),
    );
    expect(response.status).toBe(201);
    expect(response.body.data.event).toMatchObject({
      totalSeats: 500,
      availableSeats: 500,
    });
  });

  it("rejects creating or rescheduling an event in the past", async () => {
    const token = await adminToken();
    const created = track(
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send(
          eventInput({ date: new Date(Date.now() - 60_000).toISOString() }),
        ),
    );
    expect(created.status).toBe(400);

    const event = await createEventRecord();
    const updated = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ date: new Date(Date.now() - 60_000).toISOString() });
    expect(updated.status).toBe(400);
    expect((await Event.findById(event.id))?.date.getTime()).toBe(
      event.date.getTime(),
    );
  });

  it("rejects unauthenticated and normal-user creation", async () => {
    expect(
      (await request(app).post("/api/events").send(eventInput())).status,
    ).toBe(401);
    const user = signAuthToken((await createUser("user")).id, jwt);
    expect(
      (
        await request(app)
          .post("/api/events")
          .set("Authorization", `Bearer ${user}`)
          .send(eventInput())
      ).status,
    ).toBe(403);
  });

  it.each([
    [{ category: "invalid" }, "category"],
    [{ date: "invalid" }, "date"],
    [{ price: -1 }, "price"],
    [{ totalSeats: 0 }, "totalSeats"],
    [{ availableSeats: 1 }, "body"],
    [{ unexpected: true }, "body"],
  ])("rejects invalid creation input", async (overrides, field) => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${await adminToken()}`)
      .send(eventInput(overrides));
    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it("returns 409 for normalized duplicate codes and a concurrent race", async () => {
    const token = await adminToken();
    const input = eventInput();
    const responses = await Promise.all([
      request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send(input),
      request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ ...input, eventCode: String(input.eventCode).toUpperCase() }),
    ]);
    const created = responses.find((response) => response.status === 201)!;
    eventIds.push(created.body.data.event.id);
    expect(responses.map((response) => response.status).sort()).toEqual([
      201, 409,
    ]);
  });

  it("lists only upcoming active events in stable date order with pagination", async () => {
    const now = new Date();
    const existing = await Event.find({
      deletedAt: null,
      date: { $gte: now },
    }).sort({ date: 1, _id: 1 });
    await createEventRecord({
      name: "Later",
      date: new Date(Date.now() + 172_800_000),
    });
    const earlier = await createEventRecord({
      name: "Earlier",
      date: new Date(Date.now() + 86_400_000),
    });
    await createEventRecord({
      name: "Past",
      date: new Date(Date.now() - 86_400_000),
    });
    await createEventRecord({ name: "Deleted", deletedAt: new Date() });

    const response = await request(app).get("/api/events?page=1&limit=1");

    expect(response.status).toBe(200);
    expect(response.body.data.events).toHaveLength(1);
    const expectedFirst = [...existing, earlier].sort(
      (left, right) =>
        left.date.getTime() - right.date.getTime() ||
        left.id.localeCompare(right.id),
    )[0]!;
    expect(response.body.data.events[0].id).toBe(expectedFirst.id);
    expect(response.body.data.pagination).toMatchObject({
      page: 1,
      limit: 1,
      total: existing.length + 2,
      totalPages: existing.length + 2,
    });
  });

  it.each(["page=0", "page=1.5", "limit=0", "limit=101", "limit=text"])(
    "rejects invalid pagination %s",
    async (query) => {
      expect((await request(app).get(`/api/events?${query}`)).status).toBe(400);
    },
  );

  it("rejects unexpected and NoSQL injection-shaped query parameters", async () => {
    expect((await request(app).get("/api/events?unexpected=true")).status).toBe(
      400,
    );
    expect(
      (await request(app).get("/api/events/search?name[$ne]=anything")).status,
    ).toBe(400);
    expect(
      (await request(app).get(`/api/events/search?name=${"a".repeat(201)}`))
        .status,
    ).toBe(400);
    expect(
      (await request(app).get(`/api/events/search?venue=${"a".repeat(301)}`))
        .status,
    ).toBe(400);
  });

  it("returns event details and clean ID errors", async () => {
    const event = await createEventRecord();
    expect((await request(app).get(`/api/events/${event.id}`)).status).toBe(
      200,
    );
    expect((await request(app).get("/api/events/not-an-id")).status).toBe(400);
    expect(
      (await request(app).get("/api/events/507f1f77bcf86cd799439011")).status,
    ).toBe(404);
    event.deletedAt = new Date();
    await event.save();
    expect((await request(app).get(`/api/events/${event.id}`)).status).toBe(
      404,
    );
  });

  it("updates only editable fields for admins and preserves creation metadata", async () => {
    const event = await createEventRecord();
    const createdAt = event.createdAt.toISOString();
    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${await adminToken()}`)
      .send({ name: "Updated Event", price: 1200 });
    expect(response.status).toBe(200);
    expect(response.body.data.event).toMatchObject({
      name: "Updated Event",
      price: 1200,
      createdAt,
    });
    expect(response.body.data.event.updatedAt).not.toBe(
      event.updatedAt.toISOString(),
    );
  });

  it.each([
    { totalSeats: 100 },
    { availableSeats: 100 },
    { unknown: true },
    { price: -1 },
  ])("rejects unsupported or invalid updates", async (body) => {
    const event = await createEventRecord();
    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${await adminToken()}`)
      .send(body);
    expect(response.status).toBe(400);
  });

  it("requires admin authorization for update, deletion, and adding seats", async () => {
    const event = await createEventRecord();
    const userToken = signAuthToken((await createUser("user")).id, jwt);
    for (const [method, path, body] of [
      ["put", `/api/events/${event.id}`, { name: "No" }],
      ["delete", `/api/events/${event.id}`, undefined],
      ["post", `/api/events/${event.id}/add-seats`, { seats: 1 }],
    ] as const) {
      expect((await request(app)[method](path).send(body)).status).toBe(401);
      expect(
        (
          await request(app)
            [method](path)
            .set("Authorization", `Bearer ${userToken}`)
            .send(body)
        ).status,
      ).toBe(403);
    }
  });

  it("archives an event once and excludes it from public results", async () => {
    const event = await createEventRecord({ name: "Archive Target" });
    const token = await adminToken();
    expect(
      (
        await request(app)
          .delete(`/api/events/${event.id}`)
          .set("Authorization", `Bearer ${token}`)
      ).status,
    ).toBe(200);
    expect((await request(app).get(`/api/events/${event.id}`)).status).toBe(
      404,
    );
    expect(
      (
        await request(app)
          .delete(`/api/events/${event.id}`)
          .set("Authorization", `Bearer ${token}`)
      ).status,
    ).toBe(404);
  });

  it("adds seats atomically without resetting existing availability", async () => {
    const event = await createEventRecord({
      totalSeats: 100,
      availableSeats: 30,
    });
    const token = await adminToken();
    const responses = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set("Authorization", `Bearer ${token}`)
        .send({ seats: 50 }),
      request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set("Authorization", `Bearer ${token}`)
        .send({ seats: 20 }),
    ]);
    expect(responses.every((response) => response.status === 200)).toBe(true);
    const stored = await Event.findById(event.id);
    expect(stored).toMatchObject({ totalSeats: 170, availableSeats: 100 });
  });

  it.each([
    {},
    { seats: 0 },
    { seats: -1 },
    { seats: 1.5 },
    { seats: "1" },
    { seats: 1_000_001 },
  ])("rejects invalid seat additions", async (body) => {
    const event = await createEventRecord();
    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${await adminToken()}`)
      .send(body);
    expect(response.status).toBe(400);
  });

  it("searches with combined safe filters and excludes past/deleted events", async () => {
    const matching = await createEventRecord({
      name: "Special [Music] Night",
      venue: "Grand Hall",
      category: "concert",
      price: 500,
      date: new Date(Date.now() + 86_400_000),
    });
    await createEventRecord({
      name: "Special [Music] Night",
      price: 50,
      date: new Date(Date.now() - 1000),
    });
    const response = await request(app).get(
      "/api/events/search?name=%5BMusic%5D&venue=grand&category=concert&minPrice=100&maxPrice=600&page=1&limit=10",
    );
    expect(response.status).toBe(200);
    expect(
      response.body.data.events.map((event: { id: string }) => event.id),
    ).toEqual([matching.id]);
  });

  it.each([
    "category=invalid",
    "startDate=bad",
    "startDate=2030-01-02&endDate=2030-01-01",
    "minPrice=-1",
    "maxPrice=bad",
    "minPrice=20&maxPrice=10",
  ])("rejects invalid search query %s", async (query) => {
    expect((await request(app).get(`/api/events/search?${query}`)).status).toBe(
      400,
    );
  });
});
