import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
function json(body: unknown) {
  return new Response(JSON.stringify(body), {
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
  localStorage.setItem("tixora_intro_seen", "true");
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Tixora redesign", () => {
  it("shows clearly labelled category imagery for events without images", async () => {
    vi.mocked(fetch).mockResolvedValue(
      json({
        data: {
          events: [event],
          pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      }),
    );
    renderAt("/");
    expect(
      await screen.findAllByRole("img", {
        name: /illustrative concert image for music festival/i,
      }),
    ).not.toHaveLength(0);
  });

  it("uses category navigation to filter the event discovery feed", async () => {
    vi.mocked(fetch).mockResolvedValue(
      json({
        data: {
          events: [event],
          pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      }),
    );
    renderAt("/");
    fireEvent.click(
      await screen.findByRole("button", { name: /browse concert events/i }),
    );
    expect(fetch).toHaveBeenLastCalledWith(
      expect.stringContaining("category=concert"),
      expect.anything(),
    );
  });

  it("uses a clickable accessible logo to return to events", async () => {
    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url).includes(`/events/${event.id}`)
        ? json({ data: { event } })
        : json({
            data: {
              events: [event],
              pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
            },
          }),
    );
    renderAt(`/events/${event.id}`);
    fireEvent.click(screen.getByRole("link", { name: /tixora home/i }));
    expect(
      await screen.findByRole("heading", {
        name: /find your next unforgettable experience/i,
      }),
    ).toBeInTheDocument();
  });

  it("opens and closes mobile navigation", () => {
    renderAt("/");
    const button = screen.getByRole("button", { name: /open navigation/i });
    fireEvent.click(button);
    expect(
      screen.getByRole("navigation", { name: /mobile/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /close navigation/i }));
    expect(
      screen.queryByRole("navigation", { name: /mobile/i }),
    ).not.toBeInTheDocument();
  });

  it("toggles password visibility on authentication forms", () => {
    renderAt("/login");
    const password = screen.getByLabelText(/^password$/i);
    expect(password).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(password).toHaveAttribute("type", "text");
  });

  it("shows the admin workspace only to administrators", async () => {
    localStorage.setItem("auth_token", "token");
    vi.mocked(fetch).mockResolvedValueOnce(
      json({
        data: {
          user: {
            id: "a1",
            name: "Admin",
            email: "admin@example.com",
            role: "admin",
          },
        },
      }),
    );
    renderAt("/admin");
    expect(
      await screen.findByRole("heading", { name: /admin workspace/i }),
    ).toBeInTheDocument();
  });

  it("redirects normal users away from the admin workspace", async () => {
    localStorage.setItem("auth_token", "token");
    vi.mocked(fetch).mockResolvedValueOnce(
      json({
        data: {
          user: {
            id: "u1",
            name: "User",
            email: "user@example.com",
            role: "user",
          },
        },
      }),
    );
    renderAt("/admin");
    expect(
      await screen.findByRole("heading", { name: /dashboard/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /admin workspace/i }),
    ).not.toBeInTheDocument();
  });
});
