import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const event = {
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
};

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });
}

function eventPage(events = [event]) {
  return json({
    data: {
      events,
      pagination: { page: 1, limit: 10, total: events.length, totalPages: 1 },
    },
  });
}

function renderAt(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("tixora_intro_seen", "true");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(eventPage()));
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  );
});

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("data-theme");
  vi.unstubAllGlobals();
});

describe("site experience controls", () => {
  it("uses one compact header row with an accessible search disclosure", () => {
    const { container } = renderAt();
    expect(
      container.querySelectorAll(".site-header > .header-row"),
    ).toHaveLength(1);
    expect(
      screen.queryByRole("searchbox", { name: /search events globally/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /open event search/i }));
    expect(
      screen.getByRole("searchbox", { name: /search events globally/i }),
    ).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.queryByRole("searchbox", { name: /search events globally/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /open event search/i }),
    ).toHaveFocus();
  });

  it("cycles theme preference and persists an explicit choice", () => {
    renderAt();
    const toggle = screen.getByRole("button", { name: /theme: system/i });
    fireEvent.click(toggle);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(localStorage.getItem("tixora_theme")).toBe("light");
    fireEvent.click(screen.getByRole("button", { name: /theme: light/i }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("persists cookie rejection and allows reopening privacy choices", () => {
    renderAt();
    expect(
      screen.getByRole("region", { name: /privacy choices/i }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /reject non-essential/i }),
    );
    expect(localStorage.getItem("tixora_cookie_consent")).toBe("rejected");
    expect(
      screen.queryByRole("region", { name: /privacy choices/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /privacy settings/i }));
    expect(
      screen.getByRole("region", { name: /privacy choices/i }),
    ).toBeInTheDocument();
  });

  it("supports skip navigation and closes the mobile drawer with Escape", () => {
    renderAt();
    expect(
      screen.getByRole("link", { name: /skip to content/i }),
    ).toHaveAttribute("href", "#main-content");
    fireEvent.click(screen.getByRole("button", { name: /open navigation/i }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.queryByRole("navigation", { name: /mobile/i }),
    ).not.toBeInTheDocument();
  });

  it("searches events globally and links results to existing details", async () => {
    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url).includes("/events/search?") ? eventPage() : eventPage([]),
    );
    renderAt();
    fireEvent.click(screen.getByRole("button", { name: /open event search/i }));
    fireEvent.change(
      screen.getByRole("searchbox", { name: /search events globally/i }),
      {
        target: { value: "jazz" },
      },
    );
    expect(
      await screen.findByRole("link", { name: /city jazz night/i }),
    ).toHaveAttribute("href", "/events/e1");
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/events/search?name=jazz"),
      expect.anything(),
    );
  });

  it("offers an accessible FAQ with behavior-accurate answers", async () => {
    renderAt();
    const question = await screen.findByRole("button", {
      name: /how do i cancel/i,
    });
    expect(question).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(question);
    expect(question).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/before the event starts/i)).toBeInTheDocument();
  });

  it("copies the current event link and announces success", async () => {
    vi.stubGlobal("navigator", {
      ...navigator,
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    vi.mocked(fetch).mockResolvedValue(json({ data: { event } }));
    renderAt("/events/e1");
    fireEvent.click(
      await screen.findByRole("button", { name: /copy event link/i }),
    );
    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalled(),
    );
    expect(screen.getByRole("status")).toHaveTextContent(/link copied/i);
  });

  it("requires an explicit accessible confirmation before cancellation", async () => {
    localStorage.setItem("auth_token", "token");
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (String(url).endsWith("/auth/me"))
        return json({
          data: {
            user: {
              id: "u1",
              name: "User",
              email: "u@example.com",
              role: "user",
            },
          },
        });
      return json({
        data: {
          bookings: [
            {
              id: "b1",
              tickets: 1,
              totalPrice: 500,
              bookedAt: "2029-01-01T00:00:00.000Z",
              status: "confirmed",
              event,
            },
          ],
          pagination: { totalPages: 1 },
        },
      });
    });
    renderAt("/bookings");
    fireEvent.click(
      await screen.findByRole("button", { name: /cancel booking/i }),
    );
    const dialog = screen.getByRole("dialog", { name: /cancel booking/i });
    expect(dialog).toHaveTextContent(/cannot be undone/i);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: /cancel booking/i }),
    ).not.toBeInTheDocument();
  });
});
