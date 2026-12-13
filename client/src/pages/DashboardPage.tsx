import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { EventImage } from "../components/EventImage";
import type { Booking } from "../types/booking";
import type { Event, EventPage } from "../types/event";

interface BookingPage {
  bookings: Booking[];
  pagination: { total: number; totalPages: number };
}

export function DashboardPage() {
  const { user } = useAuth();
  const pageRef = useRef<HTMLElement>(null);
  const [bookingData, setBookingData] = useState<BookingPage | null>(null);
  const [events, setEvents] = useState<Event[] | null>(null);
  const [bookingError, setBookingError] = useState("");
  const [eventError, setEventError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    void apiRequest<{ data: BookingPage }>("/bookings/me?limit=100", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((response) => setBookingData(response.data))
      .catch((error) =>
        setBookingError(
          error instanceof ApiError
            ? error.body.message
            : "Unable to load your bookings",
        ),
      );
    void apiRequest<{ data: EventPage }>("/events?limit=3")
      .then((response) => setEvents(response.data.events))
      .catch((error) =>
        setEventError(
          error instanceof ApiError
            ? error.body.message
            : "Unable to load event recommendations",
        ),
      );
  }, []);

  const bookings = bookingData?.bookings ?? [];
  const upcoming = useMemo(
    () =>
      bookings
        .filter(
          (booking) =>
            booking.status === "confirmed" &&
            new Date(booking.event.date) > new Date(),
        )
        .slice(0, 3),
    [bookings],
  );
  const statistics =
    bookingData && bookingData.pagination.total <= 100
      ? [
          { label: "Total bookings", value: bookingData.pagination.total },
          { label: "Upcoming", value: upcoming.length },
          {
            label: "Cancelled",
            value: bookings.filter(({ status }) => status === "cancelled")
              .length,
          },
        ]
      : null;

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const sections = root.querySelectorAll<HTMLElement>(".dashboard-reveal");
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      sections.forEach((section) => section.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }),
      { threshold: 0.08 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [bookingData, events]);

  const featured = events?.[0];
  return (
    <main ref={pageRef} className="dashboard-page">
      <h1 className="sr-only">Dashboard</h1>
      <section className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <p className="eyebrow">Your Tixora</p>
          <h2>Welcome, {user?.name}</h2>
          <p>
            Your next memorable experience is closer than you think. Explore
            what’s ahead and keep every ticket in one place.
          </p>
          <div className="dashboard-actions">
            <Link className="btn-primary" to="/">
              Explore Events <span aria-hidden="true">→</span>
            </Link>
            <Link className="dashboard-secondary" to="/bookings">
              My Bookings
            </Link>
            {user?.role === "admin" && (
              <Link className="dashboard-secondary" to="/admin">
                Admin workspace
              </Link>
            )}
          </div>
        </div>
        <div className="dashboard-hero-visual" aria-hidden={!featured}>
          {featured ? (
            <EventImage event={featured} priority />
          ) : (
            <div className="dashboard-ticket-art">
              <span>ADMIT ONE</span>
              <strong>TIXORA</strong>
              <small>Make room for something memorable</small>
            </div>
          )}
        </div>
      </section>

      {bookingData === null && !bookingError && (
        <div
          className="dashboard-stat-grid"
          aria-label="Loading booking overview"
        >
          {[0, 1, 2].map((item) => (
            <div className="dashboard-stat is-loading" key={item} />
          ))}
        </div>
      )}
      {statistics && (
        <section
          className="dashboard-stat-grid dashboard-reveal"
          aria-label="Booking overview"
        >
          {statistics.map((statistic, index) => (
            <article className="dashboard-stat" key={statistic.label}>
              <span aria-hidden="true">{["✦", "↗", "✓"][index]}</span>
              <div>
                <strong>{statistic.value}</strong>
                <p>{statistic.label}</p>
              </div>
            </article>
          ))}
        </section>
      )}
      {bookingError && (
        <p className="dashboard-error" role="alert">
          Unable to load your bookings
        </p>
      )}

      <DashboardSection
        eyebrow="Your tickets"
        title="Upcoming bookings"
        action={<Link to="/bookings">View All →</Link>}
      >
        {bookingData === null && !bookingError ? (
          <DashboardLoading label="Loading upcoming bookings…" />
        ) : upcoming.length === 0 ? (
          <DashboardEmpty
            title="No upcoming bookings"
            message="When you reserve your next experience, your ticket will appear here."
          />
        ) : (
          <div className="dashboard-ticket-grid">
            {upcoming.map((booking) => (
              <article className="dashboard-booking-card" key={booking.id}>
                <EventImage event={booking.event} />
                <div className="dashboard-booking-copy">
                  <div className="dashboard-card-meta">
                    <span className="badge">{booking.status}</span>
                    <time>{formatDate(booking.event.date)}</time>
                  </div>
                  <h3>{booking.event.name}</h3>
                  <p>{booking.event.venue}</p>
                  <div className="dashboard-booking-total">
                    <span>
                      {booking.tickets} ticket
                      {booking.tickets === 1 ? "" : "s"}
                    </span>
                    <strong>₹{booking.totalPrice}</strong>
                  </div>
                  <Link
                    aria-label={`View ${booking.event.name}`}
                    to={`/events/${booking.event.id}`}
                  >
                    View details →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </DashboardSection>

      <DashboardSection
        eyebrow="Picked for your next plan"
        title="Discover events"
        action={<Link to="/">See All Events →</Link>}
      >
        {events === null && !eventError ? (
          <DashboardLoading label="Loading event recommendations…" />
        ) : eventError ? (
          <p className="dashboard-error" role="alert">
            Unable to load event recommendations
          </p>
        ) : events?.length === 0 ? (
          <DashboardEmpty
            title="No events to recommend"
            message="New experiences will appear here as soon as they are available."
          />
        ) : (
          <div className="dashboard-event-grid">
            {events?.map((event) => (
              <Link
                className="dashboard-event-card"
                to={`/events/${event.id}`}
                key={event.id}
              >
                <EventImage event={event} />
                <div>
                  <span className="badge">{event.category}</span>
                  <h3>{event.name}</h3>
                  <p>{formatDate(event.date)}</p>
                  <p>{event.venue}</p>
                  <strong>From ₹{event.price}</strong>
                </div>
              </Link>
            ))}
          </div>
        )}
      </DashboardSection>

      <DashboardSection eyebrow="Your timeline" title="Recent activity">
        {bookingData === null && !bookingError ? (
          <DashboardLoading label="Loading recent activity…" />
        ) : bookings.length === 0 ? (
          <DashboardEmpty
            title="No recent booking activity"
            message="Your confirmed and cancelled bookings will be recorded here."
          />
        ) : (
          <ol className="dashboard-activity">
            {bookings.slice(0, 5).map((booking) => (
              <li key={booking.id}>
                <span aria-hidden="true" />
                <div>
                  <strong>
                    Booking{" "}
                    {booking.status === "cancelled" ? "cancelled" : "confirmed"}
                  </strong>
                  <p>{booking.event.name}</p>
                </div>
                <time>{formatDate(booking.bookedAt)}</time>
              </li>
            ))}
          </ol>
        )}
      </DashboardSection>

      <p className="dashboard-account">Signed in as {user?.email}</p>
    </main>
  );
}

function DashboardSection({
  eyebrow,
  title,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  action?: import("react").ReactNode;
  children: import("react").ReactNode;
}) {
  return (
    <section className="dashboard-section dashboard-reveal">
      <header>
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        {action && <div className="dashboard-section-action">{action}</div>}
      </header>
      {children}
    </section>
  );
}

function DashboardLoading({ label }: { label: string }) {
  return (
    <div className="state-card dashboard-loading">
      <span className="spinner" /> {label}
    </div>
  );
}

function DashboardEmpty({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="dashboard-empty">
      <span aria-hidden="true">✦</span>
      <div>
        <h3>{title}</h3>
        <p>{message}</p>
      </div>
      <Link className="btn-primary" to="/">
        Discover Events
      </Link>
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
