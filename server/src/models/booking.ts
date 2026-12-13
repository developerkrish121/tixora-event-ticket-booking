import { model, Schema, Types } from "mongoose";

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingDocument {
  user: Types.ObjectId;
  event: Types.ObjectId;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<BookingDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    tickets: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isFinite,
    },
    bookedAt: { type: Date, required: true, default: Date.now },
    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      required: true,
      default: "confirmed",
    },
  },
  { timestamps: true },
);

bookingSchema.index({ user: 1, bookedAt: -1, _id: -1 });
bookingSchema.index({ event: 1, status: 1 });

export const Booking = model<BookingDocument>("Booking", bookingSchema);
