import { Router } from "express";
import {
  addSeats,
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  searchEvents,
  updateEvent,
} from "../controllers/eventController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validateBody } from "../middleware/validateBody.js";
import type { TokenConfig } from "../services/token.js";
import {
  addSeatsSchema,
  createEventSchema,
  updateEventSchema,
} from "../validation/event.js";
import { bookEvent } from "../controllers/bookingController.js";
import { bookEventSchema } from "../validation/booking.js";

export function createEventRouter(config: TokenConfig): Router {
  const router = Router();
  router.get("/", listEvents);
  router.get("/search", searchEvents);
  router.post(
    "/:id/book",
    authenticate(config.secret),
    validateBody(bookEventSchema),
    bookEvent,
  );
  router.post(
    "/",
    authenticate(config.secret),
    authorize("admin"),
    validateBody(createEventSchema),
    createEvent,
  );
  router.get("/:id", getEvent);
  router.put(
    "/:id",
    authenticate(config.secret),
    authorize("admin"),
    validateBody(updateEventSchema),
    updateEvent,
  );
  router.delete(
    "/:id",
    authenticate(config.secret),
    authorize("admin"),
    deleteEvent,
  );
  router.post(
    "/:id/add-seats",
    authenticate(config.secret),
    authorize("admin"),
    validateBody(addSeatsSchema),
    addSeats,
  );
  return router;
}
