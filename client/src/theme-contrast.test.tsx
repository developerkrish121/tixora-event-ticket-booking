import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

function renderRegistration() {
  return render(
    <MemoryRouter initialEntries={["/register"]}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("tixora_intro_seen", "true");
  vi.stubGlobal("fetch", vi.fn());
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

describe("semantic theme contrast", () => {
  it("uses a theme-aware featured-event surface instead of a fixed light background", () => {
    const styles = readFileSync("src/styles.css", "utf8");

    expect(styles).toMatch(/--featured-surface:\s*#faf8fd/);
    expect(styles).toMatch(
      /\[data-theme="dark"\][\s\S]*--featured-surface:\s*#[0-9a-f]{6}/i,
    );
    expect(styles).toMatch(
      /\.featured-deck\s*\{[\s\S]*?background:\s*var\(--featured-surface\)/,
    );
    expect(styles).not.toMatch(
      /\.featured-deck\s*\{[\s\S]*?background:\s*#faf8fd/,
    );
  });

  it("keeps a form open while switching to readable dark input tokens", () => {
    renderRegistration();
    const name = screen.getByRole("textbox", { name: /name/i });
    fireEvent.change(name, { target: { value: "Krishna" } });

    fireEvent.click(screen.getByRole("button", { name: /theme: system/i }));
    fireEvent.click(screen.getByRole("button", { name: /theme: light/i }));

    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem("tixora_theme")).toBe("dark");
    expect(name).toHaveValue("Krishna");
  });

  it("uses the operating-system preference when no explicit theme is saved", () => {
    vi.mocked(matchMedia).mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList);
    renderRegistration();
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem("tixora_theme")).toBeNull();
  });
});
