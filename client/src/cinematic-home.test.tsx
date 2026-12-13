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

const events = [
  {
    id: "507f1f77bcf86cd799439011",
    eventCode: "CINEMA-1",
    name: "Cinematic Concert",
    description: "Live event",
    venue: "Grand Hall",
    category: "concert",
    date: "2030-06-15T18:00:00.000Z",
    price: 500,
    totalSeats: 100,
    availableSeats: 80,
  },
  {
    id: "507f1f77bcf86cd799439012",
    eventCode: "CINEMA-2",
    name: "Design Conference",
    description: "Conference event",
    venue: "City Centre",
    category: "conference",
    date: "2030-07-15T18:00:00.000Z",
    price: 800,
    totalSeats: 90,
    availableSeats: 60,
  },
];

function response() {
  return new Response(
    JSON.stringify({
      data: {
        events,
        pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
      },
    }),
    { headers: { "Content-Type": "application/json" } },
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("tixora_intro_seen", "true");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response()));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("cinematic event discovery", () => {
  it("provides working primary and secondary hero journeys", async () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", {
        name: /find your next unforgettable experience/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /explore events/i }),
    ).toHaveAttribute("href", "#upcoming");
    expect(
      screen.getByRole("link", { name: /discover how it works/i }),
    ).toHaveAttribute("href", "#how-it-works");
  });

  it("keeps a photographic hero when no events are available", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            events: [],
            pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
          },
        }),
        { headers: { "Content-Type": "application/json" } },
      ),
    );
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("img", {
        name: /concert crowd at a live event/i,
      }),
    ).toHaveAttribute("loading", "eager");
  });

  it("uses real event content in the hero and submits quick search", async () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    const spotlight = await screen.findByRole("group", {
      name: /homepage event spotlight/i,
    });
    expect(
      within(spotlight).getByRole("img", {
        name: /illustrative concert image for cinematic concert/i,
      }),
    ).toBeInTheDocument();
    expect(
      within(spotlight).getByText("Cinematic Concert"),
    ).toBeInTheDocument();
    expect(within(spotlight).getByText("Grand Hall")).toBeInTheDocument();
    expect(
      within(spotlight).getByRole("link", {
        name: /open cinematic concert details/i,
      }),
    ).toHaveAttribute("href", `/events/${events[0]!.id}`);
    fireEvent.change(screen.getByLabelText(/search all events/i), {
      target: { value: "cinematic" },
    });
    fireEvent.click(screen.getByRole("button", { name: /search events/i }));
    await waitFor(() =>
      expect(String(vi.mocked(fetch).mock.calls.at(-1)?.[0])).toContain(
        "name=cinematic",
      ),
    );
  });

  it("lazy-loads below-the-fold event card photography", async () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    const image = await screen.findByRole("img", {
      name: /illustrative conference image for design conference/i,
    });
    expect(image).toHaveAttribute("loading", "lazy");
    expect(image.closest(".featured-deck")).toHaveClass("scroll-reveal");
  });
});
