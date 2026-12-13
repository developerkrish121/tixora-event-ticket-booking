import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const events = [
  {
    id: "507f1f77bcf86cd799439011",
    eventCode: "DECK-1",
    name: "Cinematic Concert",
    description: "An open-air concert experience",
    venue: "Grand Hall",
    category: "concert",
    date: "2030-06-15T18:00:00.000Z",
    price: 500,
    totalSeats: 100,
    availableSeats: 80,
  },
  {
    id: "507f1f77bcf86cd799439012",
    eventCode: "DECK-2",
    name: "Design Conference",
    description: "A conference for product teams",
    venue: "City Centre",
    category: "conference",
    date: "2030-07-15T18:00:00.000Z",
    price: 800,
    totalSeats: 90,
    availableSeats: 60,
  },
  {
    id: "507f1f77bcf86cd799439013",
    eventCode: "DECK-3",
    name: "Championship Final",
    description: "A live stadium final",
    venue: "National Arena",
    category: "sports",
    date: "2030-08-15T18:00:00.000Z",
    price: 1200,
    totalSeats: 200,
    availableSeats: 120,
  },
] as const;

function eventPage(items: readonly (typeof events)[number][] = events) {
  return new Response(
    JSON.stringify({
      data: {
        events: items,
        pagination: {
          page: 1,
          limit: 10,
          total: items.length,
          totalPages: items.length ? 1 : 0,
        },
      },
    }),
    { headers: { "Content-Type": "application/json" } },
  );
}

function renderHome() {
  return render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("tixora_intro_seen", "true");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(eventPage()));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("featured event card deck", () => {
  it("cycles through real events and activates a clicked card", async () => {
    renderHome();
    const deck = await screen.findByRole("region", {
      name: /featured event deck/i,
    });
    expect(within(deck).getByText(events[0].description)).toBeInTheDocument();

    fireEvent.click(within(deck).getByRole("button", { name: /next event/i }));
    expect(within(deck).getByText(events[1].description)).toBeInTheDocument();

    fireEvent.click(
      within(deck).getByRole("button", {
        name: new RegExp(`select ${events[2].name}`, "i"),
      }),
    );
    expect(within(deck).getByText(events[2].description)).toBeInTheDocument();
  });

  it("opens the existing event details route from the active event", async () => {
    vi.mocked(fetch).mockImplementation(async (input) =>
      String(input).endsWith(`/events/${events[0].id}`)
        ? new Response(JSON.stringify({ data: { event: events[0] } }), {
            headers: { "Content-Type": "application/json" },
          })
        : eventPage(),
    );
    renderHome();
    const deck = await screen.findByRole("region", {
      name: /featured event deck/i,
    });
    fireEvent.click(
      within(deck).getByRole("link", { name: /view cinematic concert/i }),
    );
    expect(
      await screen.findByRole("heading", { name: events[0].name }),
    ).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(`/events/${events[0].id}`),
      expect.anything(),
    );
  });

  it("preserves the empty state instead of rendering a deck", async () => {
    vi.mocked(fetch).mockResolvedValue(eventPage([]));
    renderHome();
    expect(
      await screen.findByText(/no upcoming events found/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: /featured event deck/i }),
    ).not.toBeInTheDocument();
  });

  it("keeps deck navigation immediate with reduced motion enabled", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );
    renderHome();
    const deck = await screen.findByRole("region", {
      name: /featured event deck/i,
    });
    fireEvent.click(within(deck).getByRole("button", { name: /next event/i }));
    expect(within(deck).getByText(events[1].description)).toBeInTheDocument();
  });
});
