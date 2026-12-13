import type { Event } from "./event";

export interface Booking {
  id: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: "confirmed" | "cancelled";
  event: Pick<
    Event,
    "id" | "name" | "venue" | "category" | "date" | "price" | "availableSeats"
  >;
}
