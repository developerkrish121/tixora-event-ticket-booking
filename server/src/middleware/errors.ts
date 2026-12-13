import type { ErrorRequestHandler, RequestHandler } from "express";

export const notFoundHandler: RequestHandler = (_request, response) => {
  response.status(404).json({ success: false, message: "Route not found" });
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
) => {
  void next;

  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    response
      .status(400)
      .json({ success: false, message: "Malformed JSON request" });
    return;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    response
      .status(413)
      .json({ success: false, message: "Request body is too large" });
    return;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    const isEventCode =
      "keyPattern" in error &&
      typeof error.keyPattern === "object" &&
      error.keyPattern !== null &&
      "eventCode" in error.keyPattern
        ? true
        : false;
    response.status(409).json({
      success: false,
      message: isEventCode
        ? "Event code already exists"
        : "Email is already registered",
    });
    return;
  }

  console.error("Unhandled request error", {
    name: error instanceof Error ? error.name : "UnknownError",
  });
  response
    .status(500)
    .json({ success: false, message: "Internal server error" });
};
