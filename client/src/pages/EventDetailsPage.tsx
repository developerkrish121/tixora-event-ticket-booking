import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError, apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { EventImage } from "../components/EventImage";
import type { Event } from "../types/event";

export function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState<Event | null>(null);
  const [error, setError] = useState("");
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await apiRequest<{ data: { event: Event } }>(
        `/events/${id}`,
      );
      setEvent(response.data.event);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.body.message
          : "Unable to load event",
      );
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);
  async function book(submission: FormEvent) {
    submission.preventDefault();
    if (!user)
      return void navigate("/login", { state: { from: `/events/${id}` } });
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/events/${id}/book`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
        },
        body: JSON.stringify({ tickets }),
      });
      setSuccess("Booking confirmed");
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.body.message
          : "Unable to book tickets",
      );
    } finally {
      setSubmitting(false);
    }
  }
  if (error && !event)
    return (
      <main className="mx-auto max-w-4xl px-5 py-20">
        <div className="state-card">
          <p role="alert" className="text-[var(--error)]">
            {error}
          </p>
          <button className="btn-secondary mt-5" onClick={() => void load()}>
            Retry
          </button>
        </div>
      </main>
    );
  if (!event)
    return (
      <main className="mx-auto max-w-4xl px-5 py-20">
        <div className="state-card">
          <span className="spinner" /> Loading event…
        </div>
      </main>
    );
  const started = new Date(event.date) <= new Date();
  const soldOut = event.availableSeats === 0;
  const unavailable = started || soldOut;
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyStatus("Event link copied");
    } catch {
      setCopyStatus("Unable to copy event link");
    }
  }
  return (
    <main>
      <section className="bg-[var(--lavender)]">
        <div className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
          <Link
            to="/"
            className="text-sm font-bold text-[var(--brand-contrast)]"
          >
            ← Back to events
          </Link>
          <button
            type="button"
            className="share-event"
            onClick={() => void copyLink()}
          >
            Copy event link
          </button>
          {copyStatus && (
            <p role="status" className="sr-only">
              {copyStatus}
            </p>
          )}
          <EventImage
            event={event}
            priority
            className="mt-8 aspect-[21/8] rounded-2xl"
          />
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
            <div>
              <span className="badge">{event.category}</span>
              <h1 className="mt-5 text-4xl font-black leading-tight sm:text-5xl">
                {event.name}
              </h1>
              <p className="mt-6 max-w-3xl text-lg leading-8 text-[var(--muted)]">
                {event.description}
              </p>
              <dl className="mt-8 grid gap-4 sm:grid-cols-2">
                <Detail label="Date and time" value={formatDate(event.date)} />
                <Detail label="Venue" value={event.venue} />
                <Detail label="Ticket price" value={`₹${event.price}`} />
                <Detail
                  label="Available seats"
                  value={String(event.availableSeats)}
                />
                {event.updatedAt && (
                  <Detail
                    label="Record last updated"
                    value={formatDate(event.updatedAt)}
                  />
                )}
              </dl>
            </div>
            <form onSubmit={book} className="booking-panel panel h-fit p-6">
              <p className="booking-panel-label">Price per ticket</p>
              <p className="booking-panel-price">₹{event.price}</p>
              <label className="label mt-7" htmlFor="ticket-quantity">
                Ticket quantity
              </label>
              <div className="mt-2 grid grid-cols-[3rem_1fr_3rem] overflow-hidden rounded-xl border border-[var(--border)]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={tickets <= 1 || unavailable}
                  onClick={() => setTickets((value) => value - 1)}
                >
                  −
                </button>
                <input
                  id="ticket-quantity"
                  className="min-w-0 border-x border-[var(--border)] bg-[var(--input-bg)] p-3 text-center text-[var(--input-text)]"
                  type="number"
                  min="1"
                  max={event.availableSeats}
                  value={tickets}
                  onChange={(change) => setTickets(Number(change.target.value))}
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={tickets >= event.availableSeats || unavailable}
                  onClick={() => setTickets((value) => value + 1)}
                >
                  +
                </button>
              </div>
              <p className="booking-panel-total">
                <strong>Estimated total: ₹{event.price * tickets}</strong>
              </p>
              <button
                disabled={
                  submitting ||
                  unavailable ||
                  !Number.isInteger(tickets) ||
                  tickets < 1 ||
                  tickets > event.availableSeats
                }
                className="btn-primary w-full"
              >
                {submitting
                  ? "Booking…"
                  : started
                    ? "Event started"
                    : soldOut
                      ? "Sold out"
                      : "Book Tickets"}
              </button>
              {success && (
                <p role="status" className="notice-success mt-4">
                  {success}
                </p>
              )}
              {error && (
                <p role="alert" className="mt-4 text-sm text-[var(--error)]">
                  {error}
                </p>
              )}
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
      <dt className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
        {label}
      </dt>
      <dd className="mt-2 font-bold text-[var(--text)]">{value}</dd>
    </div>
  );
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(value));
}
