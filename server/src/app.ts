import cors from "cors";
import express, { type Express } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import mongoose from "mongoose";
import { errorHandler, notFoundHandler } from "./middleware/errors.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { createAuthRouter } from "./routes/auth.js";
import { createEventRouter } from "./routes/events.js";
import { createBookingRouter } from "./routes/bookings.js";
import type { TokenConfig } from "./services/token.js";

interface AppOptions {
  corsOrigin: string;
  jwt: TokenConfig;
  authRateLimit?: RateLimitOptions;
  apiRateLimit?: RateLimitOptions;
  trustProxyHops?: number;
}

interface RateLimitOptions {
  windowMs: number;
  max: number;
}

function limiter(options: RateLimitOptions, message: string) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({ success: false, message });
    },
  });
}

export function createApp({
  corsOrigin,
  jwt,
  authRateLimit,
  apiRateLimit,
  trustProxyHops = 0,
}: AppOptions): Express {
  const app = express();

  if (trustProxyHops > 0) app.set("trust proxy", trustProxyHops);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          connectSrc: ["'self'", corsOrigin],
          fontSrc: ["'self'", "data:"],
          frameAncestors: ["'none'"],
          imgSrc: ["'self'", "data:", "https://images.unsplash.com"],
          objectSrc: ["'none'"],
          scriptSrc: ["'self'"],
          scriptSrcAttr: ["'none'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
        },
      },
    }),
  );
  app.use(
    cors({
      origin(origin, callback) {
        callback(null, !origin || origin === corsOrigin);
      },
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Authorization", "Content-Type"],
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(requestLogger);

  app.get("/api/health", (_request, response) => {
    response.status(200).json({
      success: true,
      message: "Event Ticket Booking API is running",
    });
  });

  app.get("/api/ready", (_request, response) => {
    const ready = mongoose.connection.readyState === 1;
    response.status(ready ? 200 : 503).json({
      success: ready,
      message: ready ? "Database is ready" : "Database is not ready",
    });
  });

  if (apiRateLimit)
    app.use(
      "/api",
      limiter(apiRateLimit, "Too many requests; try again later"),
    );

  if (authRateLimit) {
    const authLimiter = limiter(
      authRateLimit,
      "Too many authentication attempts; try again later",
    );
    app.use("/api/auth/register", authLimiter);
    app.use("/api/auth/login", authLimiter);
  }

  app.use("/api/auth", createAuthRouter(jwt));
  app.use("/api/events", createEventRouter(jwt));
  app.use("/api/bookings", createBookingRouter(jwt));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
