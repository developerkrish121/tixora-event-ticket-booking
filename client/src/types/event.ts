export interface Event {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: "concert" | "conference" | "sports" | "theatre" | "other";
  date: string;
  price: number;
  totalSeats: number;
  availableSeats: number;
  updatedAt?: string;
}

export interface EventPage {
  events: Event[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
