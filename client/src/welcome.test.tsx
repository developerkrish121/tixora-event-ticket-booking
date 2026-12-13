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

function response(body: unknown) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });
}

function renderAt(path = "/") {
  vi.mocked(fetch).mockResolvedValue(
    response({
      data: {
        events: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
      },
    }),
  );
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

describe("first-visit welcome experience", () => {
  it("appears for a first-time visitor", async () => {
    renderAt();
    expect(
      await screen.findByRole("dialog", { name: /your next experience/i }),
    ).toBeInTheDocument();
  });

  it("shows editorial event photography instead of an empty brand card", async () => {
    renderAt();
    const intro = await screen.findByRole("dialog");
    const image = within(intro).getByRole("img", {
      name: /concert crowd under stage lights/i,
    });

    expect(image).toHaveAttribute("loading", "eager");
    expect(intro.querySelector(".welcome-brand-mark")).not.toBeInTheDocument();
  });

  it("shows an accessible visual fallback if editorial photography fails", async () => {
    renderAt();
    const image = await screen.findByRole("img", {
      name: /concert crowd under stage lights/i,
    });

    fireEvent.error(image);

    expect(
      screen.getByRole("img", { name: /event photography unavailable/i }),
    ).toBeInTheDocument();
  });

  it("does not appear for a returning visitor", () => {
    localStorage.setItem("tixora_intro_seen", "true");
    renderAt();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can be explicitly replayed by a returning visitor", () => {
    localStorage.setItem("tixora_intro_seen", "true");
    renderAt();
    fireEvent.click(screen.getByRole("button", { name: /replay welcome/i }));
    expect(
      screen.getByRole("dialog", { name: /your next experience/i }),
    ).toBeInTheDocument();
  });

  it("does not appear for an authenticated visitor", async () => {
    localStorage.setItem("auth_token", "token");
    vi.mocked(fetch).mockResolvedValue(
      response({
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
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("link", { name: /my bookings/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("dismisses with Skip and remembers the choice", async () => {
    renderAt();
    fireEvent.click(await screen.findByRole("button", { name: /skip intro/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(localStorage.getItem("tixora_intro_seen")).toBe("true");
  });

  it("navigates to events and registration from its actions", async () => {
    const view = renderAt();
    const intro = await screen.findByRole("dialog");
    fireEvent.click(
      within(intro).getByRole("link", { name: /explore events/i }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    view.unmount();
    localStorage.clear();
    renderAt();
    const nextIntro = await screen.findByRole("dialog");
    fireEvent.click(
      within(nextIntro).getByRole("link", { name: /get started/i }),
    );
    expect(
      await screen.findByRole("heading", { name: /create account/i }),
    ).toBeInTheDocument();
  });

  it("marks the intro for reduced-motion presentation", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    renderAt();
    expect(await screen.findByRole("dialog")).toHaveAttribute(
      "data-reduced-motion",
      "true",
    );
  });

  it("uses the existing route transition between login and registration", () => {
    renderAt("/login");
    fireEvent.click(screen.getByRole("link", { name: /register/i }));
    expect(
      screen.getByRole("heading", { name: /create account/i }),
    ).toBeInTheDocument();
  });
});
