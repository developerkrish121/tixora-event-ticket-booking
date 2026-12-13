import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { Event } from "../types/event";
import { Logo } from "./Logo";

const seenKey = "tixora_intro_seen";
const welcomeImage =
  "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1600&q=84";

function prefersReducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function WelcomeIntro({ onDismiss }: { onDismiss(): void }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [imageFailed, setImageFailed] = useState(false);
  const reducedMotion = prefersReducedMotion();
  const skipButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    skipButton.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    const receiveEvents = (event: globalThis.Event) => {
      setEvents(
        (event as CustomEvent<import("../types/event").Event[]>).detail,
      );
    };
    document.addEventListener("keydown", escape);
    window.addEventListener("tixora:events-loaded", receiveEvents);
    return () => {
      document.removeEventListener("keydown", escape);
      window.removeEventListener("tixora:events-loaded", receiveEvents);
    };
  }, []);

  function dismiss() {
    localStorage.setItem(seenKey, "true");
    onDismiss();
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      data-reduced-motion={String(reducedMotion)}
      className="welcome-intro"
    >
      <button
        ref={skipButton}
        type="button"
        onClick={dismiss}
        className="welcome-skip"
      >
        Skip intro
      </button>
      <div className="welcome-grid">
        <div className="welcome-copy">
          <div className="welcome-logo">
            <Logo />
          </div>
          <p className="welcome-kicker">Make room for something memorable</p>
          <h1 id="welcome-title">Your next experience starts here.</h1>
          <p className="welcome-summary">
            Discover live events, see real availability, and book your place
            with confidence.
          </p>
          {events.length > 0 && (
            <ul className="welcome-highlights" aria-label="Upcoming events">
              {events.slice(0, 3).map((event) => (
                <li key={event.id}>
                  <span>{event.category}</span>
                  {event.name}
                </li>
              ))}
            </ul>
          )}
          <div className="welcome-actions">
            <Link className="btn-primary" to="/events" onClick={dismiss}>
              Explore Events
            </Link>
            <Link
              className="welcome-secondary"
              to="/register"
              onClick={dismiss}
            >
              Get Started
            </Link>
          </div>
        </div>
        <div className="welcome-visual">
          {!imageFailed ? (
            <img
              className="welcome-visual-image"
              src={welcomeImage}
              alt="Concert crowd under stage lights"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div
              className="welcome-visual-fallback"
              role="img"
              aria-label="Event photography unavailable"
            >
              <span>Live experiences await</span>
            </div>
          )}
          <div className="welcome-visual-shade" aria-hidden="true" />
          <div className="welcome-visual-tags" aria-hidden="true">
            <span>Live music</span>
            <span>Festivals</span>
          </div>
          <svg
            className="welcome-ticket-detail"
            viewBox="0 0 148 76"
            aria-hidden="true"
          >
            <path d="M6 6h136v18a14 14 0 0 0 0 28v18H6V52a14 14 0 0 0 0-28V6Z" />
            <path d="M43 12v12m0 8v12m0 8v12" />
            <circle cx="91" cy="38" r="12" />
            <path d="m87 31 12 7-12 7V31Z" />
          </svg>
          <p className="welcome-visual-caption">
            Live experiences, discovered with Tixora
          </p>
        </div>
      </div>
    </section>
  );
}

export function hasSeenWelcome() {
  return localStorage.getItem(seenKey) === "true";
}

export function resetWelcome() {
  localStorage.removeItem(seenKey);
}
