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

const user = {
  id: "507f1f77bcf86cd799439011",
  name: "Test User",
  email: "user@example.com",
  role: "user",
};

function response(body: unknown, status = 200): Response {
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

describe("frontend authentication", () => {
  it("renders registration and validates required fields and email", async () => {
    renderAt("/register");

    expect(
      screen.getByRole("heading", { name: /create account/i }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "invalid" },
    });
    fireEvent.submit(
      screen.getByRole("button", { name: /register/i }).closest("form")!,
    );

    expect(await screen.findByText(/name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    expect(
      screen.getByText(/password must be at least 8/i),
    ).toBeInTheDocument();
  });

  it("registers, authenticates, and redirects directly to the dashboard", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        response(
          {
            success: true,
            message: "Registration successful",
            data: { user, token: "registration-token" },
          },
          201,
        ),
      )
      .mockResolvedValueOnce(
        response({
          success: true,
          data: { bookings: [], pagination: { total: 0, totalPages: 0 } },
        }),
      )
      .mockResolvedValueOnce(
        response({
          success: true,
          data: {
            events: [],
            pagination: { page: 1, limit: 3, total: 0, totalPages: 0 },
          },
        }),
      );
    renderAt("/register");

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: user.name },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /register/i }));

    expect(
      await screen.findByRole("heading", { name: /dashboard/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/welcome, test user/i)).toBeInTheDocument();
    expect(localStorage.getItem("auth_token")).toBe("registration-token");
    expect(fetch).not.toHaveBeenCalledWith(
      expect.stringContaining("/auth/login"),
      expect.anything(),
    );
  });

  it("displays registration API validation errors", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      response(
        {
          success: false,
          message: "Validation failed",
          errors: [{ field: "email", message: "Email is already registered" }],
        },
        409,
      ),
    );
    renderAt("/register");
    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: user.name },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /register/i }));

    expect(
      await screen.findByText(/email is already registered/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /create account/i }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("auth_token")).toBeNull();
  });

  it("prevents duplicate registration submissions while the request is pending", async () => {
    let resolveRequest!: (value: Response) => void;
    vi.mocked(fetch).mockReturnValueOnce(
      new Promise((resolve) => (resolveRequest = resolve)),
    );
    renderAt("/register");
    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: user.name },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "secure-password" },
    });

    fireEvent.click(screen.getByRole("button", { name: /register/i }));
    const pendingButton = screen.getByRole("button", {
      name: /registering/i,
    });
    expect(pendingButton).toBeDisabled();
    fireEvent.click(pendingButton);
    expect(fetch).toHaveBeenCalledTimes(1);

    resolveRequest(
      response({ success: false, message: "Registration failed" }, 500),
    );
    expect(await screen.findByText(/registration failed/i)).toBeInTheDocument();
  });

  it("restores a session created by registration after a refresh", async () => {
    localStorage.setItem("auth_token", "registration-token");
    vi.mocked(fetch)
      .mockResolvedValueOnce(response({ success: true, data: { user } }))
      .mockResolvedValueOnce(
        response({
          success: true,
          data: { bookings: [], pagination: { total: 0, totalPages: 0 } },
        }),
      )
      .mockResolvedValueOnce(
        response({
          success: true,
          data: {
            events: [],
            pagination: { page: 1, limit: 3, total: 0, totalPages: 0 },
          },
        }),
      );

    renderAt("/dashboard");

    expect(
      await screen.findByRole("heading", { name: /dashboard/i }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("auth_token")).toBe("registration-token");
  });

  it("logs in, stores the token, and shows the dashboard", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      response({ success: true, data: { user, token: "valid-token" } }),
    );
    renderAt("/login");

    expect(
      screen.getByRole("heading", { name: /sign in/i }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByRole("heading", { name: /dashboard/i }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("auth_token")).toBe("valid-token");
  });

  it("shows invalid credentials and prevents repeated login submissions", async () => {
    let resolveRequest!: (value: Response) => void;
    vi.mocked(fetch).mockReturnValueOnce(
      new Promise((resolve) => (resolveRequest = resolve)),
    );
    renderAt("/login");
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "wrong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.getByRole("button", { name: /signing in/i })).toBeDisabled();
    resolveRequest(
      response({ success: false, message: "Invalid email or password" }, 401),
    );
    expect(
      await screen.findByText(/invalid email or password/i),
    ).toBeInTheDocument();
  });

  it("redirects unauthenticated users away from the dashboard", async () => {
    renderAt("/dashboard");
    expect(
      await screen.findByRole("heading", { name: /sign in/i }),
    ).toBeInTheDocument();
  });

  it("restores authentication and logs out", async () => {
    localStorage.setItem("auth_token", "stored-token");
    vi.mocked(fetch).mockResolvedValueOnce(
      response({ success: true, data: { user } }),
    );
    renderAt("/dashboard");

    expect(
      await screen.findByRole("heading", { name: /dashboard/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /log out/i }));

    expect(
      await screen.findByRole("heading", { name: /sign in/i }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("auth_token")).toBeNull();
  });

  it("clears an invalid persisted token", async () => {
    localStorage.setItem("auth_token", "expired-token");
    vi.mocked(fetch).mockResolvedValueOnce(
      response({ success: false, message: "Authentication required" }, 401),
    );
    renderAt("/dashboard");

    await waitFor(() => expect(localStorage.getItem("auth_token")).toBeNull());
    expect(
      await screen.findByRole("heading", { name: /sign in/i }),
    ).toBeInTheDocument();
  });

  it("logs out when a later authenticated API request returns 401", async () => {
    localStorage.setItem("auth_token", "expired-after-restore");
    vi.mocked(fetch)
      .mockResolvedValueOnce(response({ success: true, data: { user } }))
      .mockResolvedValueOnce(
        response({ success: false, message: "Authentication required" }, 401),
      );
    renderAt("/dashboard");

    expect(
      await screen.findByRole("heading", { name: /dashboard/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: /sign in/i }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("auth_token")).toBeNull();
  });
});
