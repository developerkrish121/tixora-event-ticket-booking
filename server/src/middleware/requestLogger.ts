import type { RequestHandler } from "express";

export const requestLogger: RequestHandler = (request, response, next) => {
  const startedAt = Date.now();
  response.on("finish", () => {
    console.info({
      event: "http_request",
      method: request.method,
      path: request.path,
      status: response.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });
  next();
};
