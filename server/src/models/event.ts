import { model, Schema } from "mongoose";

export const eventCategories = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "other",
] as const;
export type EventCategory = (typeof eventCategories)[number];

export interface EventDocument {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  date: Date;
  price: number;
  totalSeats: number;
  availableSeats: number;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<EventDocument>(
  {
    eventCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, maxlength: 5000 },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: eventCategories, required: true },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0, validate: Number.isFinite },
    totalSeats: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

eventSchema.pre("validate", function validateSeatCapacity() {
  if (this.availableSeats > this.totalSeats) {
    this.invalidate(
      "availableSeats",
      "Available seats cannot exceed total seats",
    );
  }
});

eventSchema.index({ deletedAt: 1, date: 1, _id: 1 });

export const Event = model<EventDocument>("Event", eventSchema);
