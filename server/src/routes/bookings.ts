import { Router } from "express";
import {
  cancelBooking,
  listMyBookings,
} from "../controllers/bookingController.js";
import { authenticate } from "../middleware/authenticate.js";
import type { TokenConfig } from "../services/token.js";

export function createBookingRouter(config: TokenConfig): Router {
  const router = Router();
  router.use(authenticate(config.secret));
  router.get("/me", listMyBookings);
  router.post("/:id/cancel", cancelBooking);
  return router;
}
