import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { loadEnvironment } from "../src/config/environment.js";

const environment = loadEnvironment();

describe("MongoDB Atlas lifecycle", () => {
  afterAll(async () => disconnectDatabase());

  it("connects, uses the application database, supports transactions, and disconnects", async () => {
    await connectDatabase(environment.MONGODB_URI);
    expect(mongoose.connection.readyState).toBe(1);
    expect(mongoose.connection.name).toBe("event_ticket_booking");
    const readiness = await request(
      createApp({
        corsOrigin: environment.CORS_ORIGIN,
        jwt: {
          secret: environment.JWT_SECRET,
          expiresIn: environment.JWT_EXPIRES_IN,
        },
      }),
    ).get("/api/ready");
    expect(readiness.status).toBe(200);
    expect(readiness.body).toEqual({
      success: true,
      message: "Database is ready",
    });

    const marker = randomUUID();
    const collection = mongoose.connection.db!.collection<{
      _id: string;
      purpose: string;
    }>("phase0_connection_tests");
    const session = await mongoose.startSession();

    try {
      session.startTransaction();
      await collection.insertOne(
        { _id: marker, purpose: "phase0-transaction-verification" },
        { session },
      );
      expect(
        await collection.findOne({ _id: marker }, { session }),
      ).not.toBeNull();
      await session.abortTransaction();
      expect(await collection.findOne({ _id: marker })).toBeNull();
    } finally {
      if (session.inTransaction()) await session.abortTransaction();
      await collection.deleteOne({ _id: marker });
      await session.endSession();
    }

    await disconnectDatabase();
    expect(mongoose.connection.readyState).toBe(0);
  });
});
