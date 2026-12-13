import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, apiRequest } from "../api/client";
import type { Event, EventPage } from "../types/event";

export function GlobalSearch() {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!expanded) return;
    input.current?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setExpanded(false);
      trigger.current?.focus();
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [expanded]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setEvents([]);
      setError("");
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await apiRequest<{ data: EventPage }>(
          `/events/search?name=${encodeURIComponent(query.trim())}&limit=5`,
          { signal: controller.signal },
        );
        setEvents(response.data.events);
      } catch (caught) {
        if (!controller.signal.aborted)
          setError(
            caught instanceof ApiError
              ? caught.body.message
              : "Search unavailable",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const active = query.trim().length >= 2;
  return (
    <div className="global-search">
      <button
        ref={trigger}
        type="button"
        className="header-icon-button"
        aria-label={expanded ? "Close event search" : "Open event search"}
        aria-expanded={expanded}
        aria-controls="global-search-panel"
        onClick={() => setExpanded((value) => !value)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
      </button>
      {expanded && (
        <div id="global-search-panel" className="global-search-panel">
          <label className="sr-only" htmlFor="global-event-search">
            Search events globally
          </label>
          <input
            ref={input}
            id="global-event-search"
            type="search"
            value={query}
            placeholder="Search events"
            onChange={(event) => setQuery(event.target.value)}
            aria-controls="global-search-results"
            aria-expanded={active}
          />
          {active && (
            <div
              id="global-search-results"
              className="global-search-results"
              role="listbox"
            >
              {loading ? (
                <p role="status">Searching…</p>
              ) : error ? (
                <p role="alert">{error}</p>
              ) : events.length ? (
                events.map((event) => (
                  <Link
                    key={event.id}
                    to={`/events/${event.id}`}
                    onClick={() => {
                      setQuery("");
                      setExpanded(false);
                    }}
                  >
                    <strong>{event.name}</strong>
                    <span>{event.venue}</span>
                  </Link>
                ))
              ) : (
                <p>No matching events</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
