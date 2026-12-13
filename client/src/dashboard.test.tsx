import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const user = {
  id: "u1",
  name: "Avery",
  email: "avery@example.com",
  role: "user",
};
const events = [
  {
    id: "e1",
    eventCode: "EVT-1",
    name: "City Jazz Night",
    description: "Live jazz",
    venue: "Grand Hall",
    category: "concert",
    date: "2030-06-15T18:00:00.000Z",
    price: 500,
    totalSeats: 100,
    availableSeats: 80,
  },
  {
    id: "e2",
    eventCode: "EVT-2",
    name: "Design Forum",
    description: "Creative conference",
    venue: "River Centre",
    category: "conference",
    date: "2030-07-20T10:00:00.000Z",
    price: 750,
    totalSeats: 50,
    availableSeats: 20,
  },
];
const bookings = [
  {
    id: "b1",
    tickets: 2,
    totalPrice: 1000,
    bookedAt: "2029-01-02T12:00:00.000Z",
    status: "confirmed",
    event: events[0],
  },
  {
    id: "b2",
    tickets: 1,
    totalPrice: 750,
    bookedAt: "2029-01-01T12:00:00.000Z",
    status: "cancelled",
    event: events[1],
  },
];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderDashboard() {
  localStorage.setItem("auth_token", "token");
  return render(
    <MemoryRouter initialEntries={["/dashboard"]}>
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

describe("customer dashboard", () => {
  it("uses real bookings and events for every dashboard section", async () => {
    vi.mocked(fetch).mockImplementation(async (url) => {
      const path = String(url);
      if (path.endsWith("/auth/me")) return json({ data: { user } });
      if (path.includes("/bookings/me"))
        return json({
          data: {
            bookings,
            pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
          },
        });
      return json({
        data: {
          events,
          pagination: { page: 1, limit: 3, total: 2, totalPages: 1 },
        },
      });
    });

    renderDashboard();

    expect(
      await screen.findByRole("heading", { name: /welcome, avery/i }),
    ).toBeInTheDocument();
    const overview = await screen.findByRole("region", {
      name: /booking overview/i,
    });
    expect(
      within(overview).getByText("2", { selector: "strong" }),
    ).toBeInTheDocument();
    expect(
      within(overview).getAllByText("1", { selector: "strong" }),
    ).toHaveLength(2);
    expect(screen.getAllByText("City Jazz Night").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Design Forum").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: /recent activity/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /view city jazz night/i }),
    ).toHaveAttribute("href", "/events/e1");
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/bookings/me?limit=100"),
      expect.anything(),
    );
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/events?limit=3"),
      expect.anything(),
    );
  });

  it("shows accurate empty states without invented statistics", async () => {
    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url).endsWith("/auth/me")
        ? json({ data: { user } })
        : String(url).includes("/bookings/me")
          ? json({
              data: {
                bookings: [],
                pagination: { page: 1, limit: 100, total: 0, totalPages: 0 },
              },
            })
          : json({
              data: {
                events: [],
                pagination: { page: 1, limit: 3, total: 0, totalPages: 0 },
              },
            }),
    );

    renderDashboard();
    expect(
      await screen.findByText(/no upcoming bookings/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/no events to recommend/i)).toBeInTheDocument();
    expect(screen.getByText(/no recent booking activity/i)).toBeInTheDocument();
  });

  it("keeps loading and failure states honest", async () => {
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (String(url).endsWith("/auth/me")) return json({ data: { user } });
      return json({ message: "Service unavailable" }, 503);
    });

    renderDashboard();
    expect(
      await screen.findByText(/unable to load your bookings/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/unable to load event recommendations/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: /booking overview/i }),
    ).not.toBeInTheDocument();
  });
});
