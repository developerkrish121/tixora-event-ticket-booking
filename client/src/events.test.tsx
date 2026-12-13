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

const page = (events = [event]) => ({
  success: true,
  data: {
    events,
    pagination: {
      page: 1,
      limit: 10,
      total: events.length,
      totalPages: events.length ? 2 : 0,
    },
  },
});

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
  localStorage.setItem("tixora_intro_seen", "true");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("event management UI", () => {
  it("shows loading, event data, and pagination", async () => {
    let resolve!: (value: Response) => void;
    vi.mocked(fetch).mockReturnValueOnce(
      new Promise((done) => (resolve = done)),
    );
    renderAt("/events");
    expect(screen.getByText(/loading events/i)).toBeInTheDocument();
    resolve(json(page()));
    expect(await screen.findAllByText("Music Festival")).not.toHaveLength(0);
    expect(screen.getByText(/80 seats/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^next$/i })).toBeInTheDocument();
  });

  it("shows empty and API error states", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(json(page([])));
    const view = renderAt("/events");
    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
    view.unmount();
    vi.mocked(fetch).mockResolvedValueOnce(
      json({ message: "Unable to load" }, 500),
    );
    renderAt("/events");
    expect(await screen.findByText(/unable to load/i)).toBeInTheDocument();
  });

  it("submits combined filters, clears them, and paginates", async () => {
    vi.mocked(fetch).mockResolvedValue(json(page()));
    renderAt("/events");
    await screen.findAllByText("Music Festival");
    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: "music" },
    });
    fireEvent.change(screen.getByLabelText(/venue/i), {
      target: { value: "hall" },
    });
    fireEvent.change(screen.getByLabelText(/category/i), {
      target: { value: "concert" },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: "2030-01-01" },
    });
    fireEvent.change(screen.getByLabelText(/minimum price/i), {
      target: { value: "100" },
    });
    const filterForm = screen.getByLabelText(/event name/i).closest("form");
    expect(filterForm).not.toBeNull();
    fireEvent.click(
      within(filterForm as HTMLFormElement).getByRole("button", {
        name: /^search$/i,
      }),
    );
    await waitFor(() =>
      expect(vi.mocked(fetch).mock.calls.at(-1)?.[0]).toContain("name=music"),
    );
    expect(String(vi.mocked(fetch).mock.calls.at(-1)?.[0])).toContain(
      "category=concert",
    );
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() =>
      expect(String(vi.mocked(fetch).mock.calls.at(-1)?.[0])).toContain(
        "page=2",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(screen.getByLabelText(/event name/i)).toHaveValue("");
  });

  it("renders event details", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      json({ success: true, data: { event } }),
    );
    renderAt(`/events/${event.id}`);
    expect(
      await screen.findByRole("heading", { name: event.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(event.description)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /book tickets/i }),
    ).toBeInTheDocument();
  });

  it("shows management controls only to admins", async () => {
    localStorage.setItem("auth_token", "token");
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        json({
          data: {
            user: { id: "1", name: "Admin", email: "a@b.com", role: "admin" },
          },
        }),
      )
      .mockResolvedValueOnce(json(page()));
    renderAt("/admin");
    expect(
      await screen.findByRole("button", { name: /create event/i }),
    ).toBeInTheDocument();
    await screen.findAllByText("Music Festival");
    expect(screen.getByRole("button", { name: /edit/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /archive/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /add seats/i }),
    ).toBeInTheDocument();
  });

  it("normal users do not see management controls", async () => {
    localStorage.setItem("auth_token", "token");
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        json({
          data: {
            user: { id: "1", name: "User", email: "u@b.com", role: "user" },
          },
        }),
      )
      .mockResolvedValueOnce(json(page()));
    renderAt("/events");
    await screen.findAllByText("Music Festival");
    expect(
      screen.queryByRole("button", { name: /create event/i }),
    ).not.toBeInTheDocument();
  });

  it("submits admin creation once and displays API validation errors", async () => {
    localStorage.setItem("auth_token", "token");
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        json({
          data: {
            user: { id: "1", name: "Admin", email: "a@b.com", role: "admin" },
          },
        }),
      )
      .mockResolvedValueOnce(json(page()))
      .mockResolvedValueOnce(
        json({ message: "Event code already exists" }, 409),
      );
    renderAt("/admin");
    fireEvent.click(
      await screen.findByRole("button", { name: /create event/i }),
    );
    const form = within(screen.getByRole("dialog"));
    for (const [label, value] of [
      [/event code/i, "EVT-2"],
      [/event name/i, "New Event"],
      [/description/i, "Description"],
      [/venue/i, "Venue"],
      [/date/i, "2030-01-01T10:00"],
      [/price/i, "10"],
      [/total seats/i, "20"],
    ] as const)
      fireEvent.change(form.getByLabelText(label), { target: { value } });
    fireEvent.click(form.getByRole("button", { name: /^create event$/i }));
    expect(
      await screen.findByText(/event code already exists/i),
    ).toBeInTheDocument();
  });

  it("calls admin update, archive, and add-seats APIs", async () => {
    localStorage.setItem("auth_token", "token");
    vi.mocked(fetch).mockImplementation(async () => json(page()));
    vi.mocked(fetch).mockResolvedValueOnce(
      json({
        data: {
          user: { id: "1", name: "Admin", email: "a@b.com", role: "admin" },
        },
      }),
    );
    renderAt("/admin");
    await screen.findAllByText("Music Festival");
    fireEvent.click(screen.getByRole("button", { name: /^edit$/i }));
    const editDialog = within(screen.getByRole("dialog"));
    fireEvent.change(editDialog.getByLabelText(/event name/i), {
      target: { value: "Updated Event" },
    });
    fireEvent.click(editDialog.getByRole("button", { name: /save changes/i }));
    await waitFor(() =>
      expect(
        vi
          .mocked(fetch)
          .mock.calls.some(
            ([url, init]) =>
              String(url).endsWith(`/events/${event.id}`) &&
              init?.method === "PUT",
          ),
      ).toBe(true),
    );
    fireEvent.click(screen.getByRole("button", { name: /archive/i }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: /archive event/i,
      }),
    );
    await waitFor(() =>
      expect(
        vi
          .mocked(fetch)
          .mock.calls.some(
            ([url, init]) =>
              String(url).endsWith(`/events/${event.id}`) &&
              init?.method === "DELETE",
          ),
      ).toBe(true),
    );
    fireEvent.click(screen.getByRole("button", { name: /add seats/i }));
    const seatDialog = within(screen.getByRole("dialog"));
    fireEvent.change(seatDialog.getByLabelText(/seats to add/i), {
      target: { value: "5" },
    });
    fireEvent.click(seatDialog.getByRole("button", { name: /^add seats$/i }));
    await waitFor(() =>
      expect(
        vi
          .mocked(fetch)
          .mock.calls.some(([url]) => String(url).endsWith("/add-seats")),
      ).toBe(true),
    );
  });
});
