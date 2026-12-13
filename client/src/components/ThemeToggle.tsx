import { useEffect, useState } from "react";

type ThemePreference = "system" | "light" | "dark";
const themeKey = "tixora_theme";

function readPreference(): ThemePreference {
  const value = localStorage.getItem(themeKey);
  return value === "light" || value === "dark" ? value : "system";
}

function applyTheme(preference: ThemePreference) {
  const dark =
    preference === "dark" ||
    (preference === "system" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function ThemeToggle() {
  const [preference, setPreference] = useState(readPreference);

  useEffect(() => {
    applyTheme(preference);
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const update = () => preference === "system" && applyTheme(preference);
    media?.addEventListener?.("change", update);
    return () => media?.removeEventListener?.("change", update);
  }, [preference]);

  function cycle() {
    const next =
      preference === "system"
        ? "light"
        : preference === "light"
          ? "dark"
          : "system";
    if (next === "system") localStorage.removeItem(themeKey);
    else localStorage.setItem(themeKey, next);
    setPreference(next);
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={`Theme: ${preference}. Change theme`}
      onClick={cycle}
    >
      <span aria-hidden="true">
        {preference === "dark" ? "☾" : preference === "light" ? "☀" : "◐"}
      </span>
      <span className="theme-label">{preference}</span>
    </button>
  );
}
