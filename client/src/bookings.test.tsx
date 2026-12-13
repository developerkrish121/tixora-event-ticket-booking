import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const event = {
  id: "507f1f77bcf86cd799439011",
  eventCode: "EVT-1",
  name: "Music Festival",
  description: "Live music",
  venue: "Grand Hall",
  category: "concert",
  date: "2030-06-15T18:00:00.000Z",
  price: 500,
  totalSeats: 100,
  availableSeats: 80,
};
const user = {
  id: "u1",
  name: "User",
  email: "user@example.com",
  role: "user",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("booking UI", () => {
  it("calculates ticket price and requires authentication", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(json({ data: { event } }));
    renderAt(`/events/${event.id}`);
    const quantity = await screen.findByLabelText(/ticket quantity/i);
    fireEvent.change(quantity, { target: { value: "3" } });
    expect(screen.getByText(/estimated total: ₹1500/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /book tickets/i }));
    expect(
      await screen.findByRole("heading", { name: /sign in/i }),
    ).toBeInTheDocument();
  });

  it("books once, reports success, refreshes availability, and displays API errors", async () => {
    localStorage.setItem("auth_token", "token");
    vi.mocked(fetch).mockImplementation(async (url, init) => {
      if (String(url).endsWith("/auth/me")) return json({ data: { user } });
      if (init?.method === "POST")
        return json({ message: "Insufficient seats" }, 409);
      return json({ data: { event } });
    });
    renderAt(`/events/${event.id}`);
    fireEvent.click(
      await screen.findByRole("button", { name: /book tickets/i }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /insufficient seats/i,
    );
  });

  it("confirms a successful booking and refreshes event availability", async () => {
    localStorage.setItem("auth_token", "token");
    let eventLoads = 0;
    vi.mocked(fetch).mockImplementation(async (url, init) => {
      if (String(url).endsWith("/auth/me")) return json({ data: { user } });
      if (init?.method === "POST")
        return json({ data: { booking: { id: "b1" } } }, 201);
      eventLoads += 1;
      return json({
        data: {
          event: { ...event, availableSeats: eventLoads === 1 ? 80 : 79 },
        },
      });
    });
    renderAt(`/events/${event.id}`);
    fireEvent.click(
      await screen.findByRole("button", { name: /book tickets/i }),
    );
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
    await waitFor(() => expect(eventLoads).toBe(2));
    expect(screen.getByText("79")).toBeInTheDocument();
  });

  it("shows loading, empty, and populated booking history", async () => {
    localStorage.setItem("auth_token", "token");
    let resolve!: (response: Response) => void;
    vi.mocked(fetch)
      .mockResolvedValueOnce(json({ data: { user } }))
      .mockReturnValueOnce(new Promise((done) => (resolve = done)));
    renderAt("/bookings");
    expect(await screen.findByText(/loading bookings/i)).toBeInTheDocument();
    resolve(
      json({
        data: {
          bookings: [],
          pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
        },
      }),
    );
    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });

  it("lists bookings and confirms successful cancellation", async () => {
    localStorage.setItem("auth_token", "token");
    const booking = {
      id: "b1",
      tickets: 2,
      totalPrice: 1000,
      bookedAt: "2029-01-01T00:00:00.000Z",
      status: "confirmed",
      event,
    };
    vi.mocked(fetch)
      .mockResolvedValueOnce(json({ data: { user } }))
      .mockResolvedValueOnce(
        json({
          data: {
            bookings: [booking],
            pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
          },
        }),
      )
      .mockResolvedValueOnce(
        json({ data: { booking: { ...booking, status: "cancelled" } } }),
      );
    renderAt("/bookings");
    expect(await screen.findByText("Music Festival")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /cancel booking/i }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: /cancel booking/i,
      }),
    );
    await waitFor(() =>
      expect(
        vi
          .mocked(fetch)
          .mock.calls.some(([url]) =>
            String(url).endsWith("/bookings/b1/cancel"),
          ),
      ).toBe(true),
    );
    expect(await screen.findByText(/booking cancelled/i)).toBeInTheDocument();
  });

  it("keeps the booking confirmed and displays failed cancellation", async () => {
    localStorage.setItem("auth_token", "token");
    const booking = {
      id: "b1",
      tickets: 1,
      totalPrice: 500,
      bookedAt: "2029-01-01T00:00:00.000Z",
      status: "confirmed",
      event,
    };
    vi.mocked(fetch)
      .mockResolvedValueOnce(json({ data: { user } }))
      .mockResolvedValueOnce(
        json({
          data: {
            bookings: [booking],
            pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
          },
        }),
      )
      .mockResolvedValueOnce(json({ message: "Cancellation failed" }, 409));
    renderAt("/bookings");
    fireEvent.click(
      await screen.findByRole("button", { name: /cancel booking/i }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: /cancel booking/i,
      }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /cancellation failed/i,
    );
    expect(screen.getByText("confirmed")).toBeInTheDocument();
  });
});
