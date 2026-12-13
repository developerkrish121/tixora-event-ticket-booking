import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link } from "react-router-dom";
import { ApiError, apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { EventImage } from "../components/EventImage";
import { ConfirmationDialog } from "../components/ConfirmationDialog";
import type { Event, EventPage } from "../types/event";

const categories = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "other",
] as const;
const emptyFilters = {
  name: "",
  venue: "",
  category: "",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
};

export function EventsPage({ embedded = false }: { embedded?: boolean }) {
  const { loading: authLoading, user } = useAuth();
  const [filters, setFilters] = useState(emptyFilters);
  const [activeFilters, setActiveFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<EventPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [addingSeats, setAddingSeats] = useState<Event | null>(null);
  const [archiving, setArchiving] = useState<Event | null>(null);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const pageRef = useRef<HTMLElement>(null);
  const admin = embedded && user?.role === "admin";

  const load = useCallback(async () => {
    if (authLoading) return;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    const entries = Object.entries(activeFilters).filter(([, value]) => value);
    entries.forEach(([key, value]) => params.set(key, value));
    try {
      const response = await apiRequest<{ data: EventPage }>(
        entries.length ? `/events/search?${params}` : `/events?${params}`,
      );
      setResult(response.data);
      if (!admin && page === 1 && entries.length === 0)
        window.dispatchEvent(
          new CustomEvent("tixora:events-loaded", {
            detail: response.data.events.slice(0, 3),
          }),
        );
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.body.message
          : "Unable to load events",
      );
    } finally {
      setLoading(false);
    }
  }, [activeFilters, authLoading, page]);
  useEffect(() => void load(), [load]);
  function search(submission: FormEvent) {
    submission.preventDefault();
    setPage(1);
    setActiveFilters(filters);
  }
  function clear() {
    setFilters(emptyFilters);
    setActiveFilters(emptyFilters);
    setPage(1);
  }
  function chooseCategory(category: (typeof categories)[number]) {
    const next = { ...filters, category };
    setFilters(next);
    setActiveFilters(next);
    setPage(1);
  }
  async function mutate(
    path: string,
    method: string,
    body?: unknown,
    message = "Event updated",
  ) {
    setError("");
    setSuccess("");
    try {
      await apiRequest(path, {
        method,
        headers: {
          Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      setSuccess(message);
      await load();
      return true;
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? (caught.body.errors?.[0]?.message ?? caught.body.message)
          : "Event operation failed",
      );
      return false;
    }
  }
  async function archive(event: Event) {
    setArchiveBusy(true);
    if (
      await mutate(`/events/${event.id}`, "DELETE", undefined, "Event archived")
    )
      setArchiving(null);
    setArchiveBusy(false);
  }
  const events = result?.events ?? [];
  const featured = !admin ? events[0] : undefined;
  const featuredEvents = !admin ? events.slice(0, 3) : [];
  const showFeaturedDeck =
    featuredEvents.length > 0 &&
    page === 1 &&
    !Object.values(activeFilters).some(Boolean);
  useEffect(() => {
    const pageElement = pageRef.current;
    if (admin || !pageElement) return;
    const elements =
      pageElement.querySelectorAll<HTMLElement>(".scroll-reveal");
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }
    pageElement.classList.add("scroll-motion-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8%", threshold: 0.08 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [admin, events.length, loading]);
  const content = (
    <>
      {!admin && (
        <section className="hero-panel overflow-hidden">
          <div className="cinematic-hero mx-auto max-w-7xl px-5 py-12 lg:px-8">
            <div className="hero-entrance">
              <p className="eyebrow">Live experiences, thoughtfully curated</p>
              <h1
                className="hero-title mt-4 max-w-3xl text-4xl font-black leading-tight sm:text-5xl"
                aria-label="Find Your Next Unforgettable Experience"
              >
                <span>Find Your Next</span>
                <span>Unforgettable Experience</span>
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-white/80">
                Discover live events, explore new experiences and book your next
                great moment with Tixora.
              </p>
              <form onSubmit={search} className="hero-search mt-7">
                <label className="sr-only" htmlFor="hero-event-search">
                  Search all events
                </label>
                <input
                  id="hero-event-search"
                  type="search"
                  placeholder="Search events by name"
                  value={filters.name}
                  onChange={(event) =>
                    setFilters({ ...filters, name: event.target.value })
                  }
                />
                <button type="submit">Search events</button>
              </form>
              <div className="hero-actions mt-5 flex flex-wrap gap-3">
                <a href="#upcoming" className="btn-primary inline-flex">
                  Explore Events <span aria-hidden="true">→</span>
                </a>
                <a className="hero-secondary" href="#how-it-works">
                  Discover How It Works
                </a>
              </div>
              <nav aria-label="Event categories" className="category-nav mt-8">
                {categories.map((category) => (
                  <button
                    type="button"
                    key={category}
                    aria-label={`Browse ${category} events`}
                    onClick={() => chooseCategory(category)}
                    aria-pressed={activeFilters.category === category}
                    className={`category-pill ${activeFilters.category === category ? "is-active" : ""}`}
                  >
                    {category}
                  </button>
                ))}
              </nav>
            </div>
            <div
              className="hero-media"
              role="group"
              aria-label="Homepage event spotlight"
            >
              {featured ? (
                <>
                  <EventImage event={featured} priority />
                  <div className="hero-spotlight-card">
                    <p className="hero-spotlight-kicker">Featured experience</p>
                    <h2>{featured.name}</h2>
                    <div className="hero-spotlight-meta">
                      <span>{featured.venue}</span>
                      <time dateTime={featured.date}>
                        {formatDate(featured.date)}
                      </time>
                    </div>
                    <Link
                      to={`/events/${featured.id}`}
                      className="hero-spotlight-link"
                      aria-label={`Open ${featured.name} details`}
                    >
                      Event details <span aria-hidden="true">↗</span>
                    </Link>
                  </div>
                </>
              ) : (
                <div className="hero-media-fallback">
                  <img
                    src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=80"
                    alt="Concert crowd at a live event"
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
              )}
            </div>
          </div>
        </section>
      )}
      {!admin && (
        <section id="how-it-works" className="discovery-steps scroll-reveal">
          <div>
            <p className="eyebrow">A clearer way to book</p>
            <h2>From discovery to your confirmed seat.</h2>
          </div>
          <ol>
            <li>
              <strong>01</strong>
              <span>Explore real upcoming events</span>
            </li>
            <li>
              <strong>02</strong>
              <span>Check live seat availability</span>
            </li>
            <li>
              <strong>03</strong>
              <span>Book and manage your tickets</span>
            </li>
          </ol>
        </section>
      )}
      <section
        id="upcoming"
        className={admin ? "" : "mx-auto max-w-7xl px-5 py-12 lg:px-8"}
      >
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">
              {admin ? "Event operations" : "Find your crowd"}
            </p>
            <h2 className="mt-2 text-3xl font-black">
              {admin ? "Manage events" : "Upcoming events"}
            </h2>
          </div>
          {admin && (
            <button
              onClick={() => setShowCreate((value) => !value)}
              className="btn-primary"
            >
              {showCreate ? "Close form" : "Create event"}
            </button>
          )}
        </div>
        {admin && showCreate && (
          <EventForm
            title="Create event"
            submitLabel="Create event"
            onCancel={() => setShowCreate(false)}
            onSubmit={async (body) => {
              if (await mutate("/events", "POST", body, "Event created"))
                setShowCreate(false);
            }}
          />
        )}
        <form
          onSubmit={search}
          className="event-filter-panel panel scroll-reveal mt-8 p-4 sm:p-6"
        >
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Field
              label="Event name"
              value={filters.name}
              placeholder="Event name"
              onChange={(name) => setFilters({ ...filters, name })}
            />
            <Field
              label="Venue"
              value={filters.venue}
              placeholder="City or venue"
              onChange={(venue) => setFilters({ ...filters, venue })}
            />
            <label className="label">
              Category
              <select
                className="field mt-2"
                value={filters.category}
                onChange={(change) =>
                  setFilters({ ...filters, category: change.target.value })
                }
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <div className="flex items-end gap-3">
              <button className="btn-primary flex-1">Search</button>
              <button type="button" onClick={clear} className="btn-secondary">
                Clear filters
              </button>
            </div>
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold text-[var(--brand-contrast)]">
              More filters
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field
                label="Start date"
                type="date"
                value={filters.startDate}
                onChange={(startDate) => setFilters({ ...filters, startDate })}
              />
              <Field
                label="End date"
                type="date"
                value={filters.endDate}
                onChange={(endDate) => setFilters({ ...filters, endDate })}
              />
              <Field
                label="Minimum price"
                type="number"
                value={filters.minPrice}
                onChange={(minPrice) => setFilters({ ...filters, minPrice })}
              />
              <Field
                label="Maximum price"
                type="number"
                value={filters.maxPrice}
                onChange={(maxPrice) => setFilters({ ...filters, maxPrice })}
              />
            </div>
          </details>
        </form>
        {success && (
          <p role="status" className="notice-success mt-6">
            {success}
          </p>
        )}
        {loading && (
          <div className="state-card loading-shimmer mt-8">
            <span className="spinner" /> Loading events…
          </div>
        )}
        {error && (
          <div className="state-card mt-8">
            <p role="alert" className="text-[var(--error)]">
              {error}
            </p>
            <button onClick={() => void load()} className="btn-secondary mt-4">
              Retry
            </button>
          </div>
        )}
        {!loading && !error && events.length === 0 && (
          <div className="state-card mt-8">
            <h3 className="text-xl font-bold">No upcoming events found</h3>
            <p className="mt-2 text-[var(--muted)]">
              Try adjusting or clearing your filters.
            </p>
            <button onClick={clear} className="btn-secondary mt-5">
              Clear filters
            </button>
          </div>
        )}
        {showFeaturedDeck && <FeaturedDeck events={featuredEvents} />}
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {events
            .slice(showFeaturedDeck ? featuredEvents.length : 0)
            .map((event, index) => (
              <EventCard
                key={event.id}
                event={event}
                index={index}
                admin={Boolean(admin)}
                onEdit={() => setEditing(event)}
                onArchive={() => setArchiving(event)}
                onAddSeats={() => setAddingSeats(event)}
              />
            ))}
        </div>
        {result && result.pagination.totalPages > 0 && (
          <nav
            aria-label="Event pages"
            className="scroll-reveal mt-10 flex items-center justify-center gap-4"
          >
            <button
              className="btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              Previous
            </button>
            <span className="text-sm text-[var(--muted)]">
              Page {page} of {result.pagination.totalPages}
            </span>
            <button
              className="btn-secondary"
              disabled={page >= result.pagination.totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              Next
            </button>
          </nav>
        )}
        {editing && (
          <EventForm
            title={`Edit ${editing.name}`}
            initial={editing}
            submitLabel="Save changes"
            onCancel={() => setEditing(null)}
            onSubmit={async (body) => {
              const { totalSeats: _seats, eventCode: _code, ...update } = body;
              void _seats;
              void _code;
              if (
                await mutate(
                  `/events/${editing.id}`,
                  "PUT",
                  update,
                  "Event updated",
                )
              )
                setEditing(null);
            }}
          />
        )}
        {addingSeats && (
          <AddSeatsForm
            event={addingSeats}
            onCancel={() => setAddingSeats(null)}
            onSubmit={async (seats) => {
              if (
                await mutate(
                  `/events/${addingSeats.id}/add-seats`,
                  "POST",
                  { seats },
                  "Seats added",
                )
              )
                setAddingSeats(null);
            }}
          />
        )}
        {archiving && (
          <ConfirmationDialog
            title={`Archive ${archiving.name}`}
            description="This removes the event from public discovery. Existing booking history is preserved."
            confirmLabel="Archive event"
            busy={archiveBusy}
            onCancel={() => setArchiving(null)}
            onConfirm={() => void archive(archiving)}
          />
        )}
      </section>
    </>
  );
  return embedded ? content : <main ref={pageRef}>{content}</main>;
}

function FeaturedDeck({ events }: { events: Event[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeEvent = events[activeIndex] ?? events[0];
  const select = (index: number) => setActiveIndex(index);
  const previous = () =>
    setActiveIndex((index) => (index - 1 + events.length) % events.length);
  const next = () => setActiveIndex((index) => (index + 1) % events.length);

  useEffect(() => {
    if (activeIndex >= events.length) setActiveIndex(0);
  }, [activeIndex, events.length]);

  if (!activeEvent) return null;

  return (
    <section
      className="featured-deck scroll-reveal mt-8"
      aria-label="Featured event deck"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          previous();
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          next();
        }
      }}
    >
      <div className="featured-deck-heading">
        <div>
          <span className="badge">Featured events</span>
          <h3 className="mt-3 text-2xl font-black">Choose your next moment</h3>
        </div>
        <div className="deck-controls" aria-label="Featured event controls">
          <button
            type="button"
            onClick={previous}
            disabled={events.length < 2}
            aria-label="Previous event"
          >
            <span aria-hidden="true">←</span>
          </button>
          <span aria-live="polite">
            {activeIndex + 1} / {events.length}
          </span>
          <button
            type="button"
            onClick={next}
            disabled={events.length < 2}
            aria-label="Next event"
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
      <div className="featured-deck-layout">
        <div className="deck-stack" role="group" aria-label="Featured events">
          {events.map((event, index) => {
            const position =
              (index - activeIndex + events.length) % events.length;
            return (
              <button
                type="button"
                key={event.id}
                className={`deck-card deck-position-${position} ${index === activeIndex ? "is-active" : ""}`}
                aria-label={`Select ${event.name}`}
                aria-pressed={index === activeIndex}
                onClick={() => select(index)}
              >
                <EventImage
                  event={event}
                  className="deck-card-image"
                  priority={index === 0}
                />
                <span className="deck-card-caption">
                  <span className="badge">{event.category}</span>
                  <strong>{event.name}</strong>
                  <span>{event.venue}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="deck-details" aria-live="polite" key={activeEvent.id}>
          <p className="eyebrow">Now in focus</p>
          <h3>{activeEvent.name}</h3>
          <p>{activeEvent.description}</p>
          <dl>
            <div>
              <dt>Date</dt>
              <dd>{formatDate(activeEvent.date)}</dd>
            </div>
            <div>
              <dt>Venue</dt>
              <dd>{activeEvent.venue}</dd>
            </div>
            <div>
              <dt>Availability</dt>
              <dd>{activeEvent.availableSeats} seats</dd>
            </div>
          </dl>
          <Link
            className="btn-primary mt-7 inline-flex"
            to={`/events/${activeEvent.id}`}
            aria-label={`View ${activeEvent.name}`}
          >
            View event details <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function EventCard({
  event,
  index,
  admin,
  onEdit,
  onArchive,
  onAddSeats,
}: {
  event: Event;
  index: number;
  admin: boolean;
  onEdit(): void;
  onArchive(): void;
  onAddSeats(): void;
}) {
  const soldOut = event.availableSeats === 0;
  return (
    <article
      className="event-card scroll-reveal group flex flex-col overflow-hidden"
      style={{ transitionDelay: `${Math.min(index, 5) * 55}ms` }}
    >
      <EventImage event={event} className="aspect-[16/10]" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="badge">{event.category}</span>
          <span
            className={
              soldOut
                ? "text-sm font-bold text-[var(--error)]"
                : "text-sm text-[var(--brand-contrast)]"
            }
          >
            {soldOut ? "Sold out" : `${event.availableSeats} seats`}
          </span>
        </div>
        <h3 className="mt-5 text-xl font-black">
          <Link
            className="hover:text-[var(--brand-contrast)]"
            to={`/events/${event.id}`}
          >
            {event.name}
          </Link>
        </h3>
        <p className="mt-3 text-sm text-[var(--muted)]">
          {formatDate(event.date)}
        </p>
        <p className="mt-1 text-sm text-[var(--text)]">{event.venue}</p>
        <div className="mt-auto flex items-end justify-between gap-4 pt-6">
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--muted)]">
              From
            </p>
            <p className="text-2xl font-black">₹{event.price}</p>
          </div>
          <Link
            className={soldOut ? "btn-secondary" : "btn-primary"}
            to={`/events/${event.id}`}
          >
            {soldOut ? "View details" : "Book tickets"}
          </Link>
        </div>
        {admin && (
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-4">
            <button className="admin-action" onClick={onEdit}>
              Edit
            </button>
            <button className="admin-action" onClick={onAddSeats}>
              Add seats
            </button>
            <button
              className="admin-action text-[var(--error)]"
              onClick={onArchive}
            >
              Archive
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
function Field({
  label,
  value,
  type = "text",
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  type?: string;
  placeholder?: string;
  onChange(value: string): void;
}) {
  return (
    <label className="label">
      {label}
      <input
        className="field mt-2"
        type={type}
        min={type === "number" ? "0" : undefined}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
type Values = {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  date: string;
  price: string;
  totalSeats: string;
};
function EventForm({
  title,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  title: string;
  initial?: Event;
  submitLabel: string;
  onSubmit(body: Record<string, unknown>): Promise<void>;
  onCancel?(): void;
}) {
  const [values, setValues] = useState<Values>({
    eventCode: initial?.eventCode ?? "",
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    venue: initial?.venue ?? "",
    category: initial?.category ?? "concert",
    date: initial ? toLocalDate(initial.date) : "",
    price: initial ? String(initial.price) : "",
    totalSeats: initial ? String(initial.totalSeats) : "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (Object.values(values).some((value) => !value.trim()))
      return void setError("All fields are required");
    const date = new Date(values.date);
    const price = Number(values.price);
    const totalSeats = Number(values.totalSeats);
    if (
      Number.isNaN(date.getTime()) ||
      price < 0 ||
      !Number.isInteger(totalSeats) ||
      totalSeats < 1
    )
      return void setError("Enter a valid date, price, and seat count");
    setSubmitting(true);
    setError("");
    await onSubmit({ ...values, date: date.toISOString(), price, totalSeats });
    setSubmitting(false);
  }
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[rgba(40,35,45,.72)] p-4"
    >
      <form
        onSubmit={submit}
        className="my-8 w-full max-w-3xl rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-2xl"
      >
        <div className="flex justify-between">
          <h2 id="event-form-title" className="text-2xl font-black">
            {title}
          </h2>
          {onCancel && (
            <button
              type="button"
              aria-label="Close event form"
              onClick={onCancel}
            >
              ×
            </button>
          )}
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field
            label="Event code"
            value={values.eventCode}
            onChange={(eventCode) => setValues({ ...values, eventCode })}
          />
          <Field
            label="Event name"
            value={values.name}
            onChange={(name) => setValues({ ...values, name })}
          />
          <label className="label sm:col-span-2">
            Description
            <textarea
              className="field mt-2 min-h-28"
              value={values.description}
              onChange={(event) =>
                setValues({ ...values, description: event.target.value })
              }
            />
          </label>
          <Field
            label="Venue"
            value={values.venue}
            onChange={(venue) => setValues({ ...values, venue })}
          />
          <label className="label">
            Category
            <select
              className="field mt-2"
              value={values.category}
              onChange={(event) =>
                setValues({ ...values, category: event.target.value })
              }
            >
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>
          <Field
            label="Date and time"
            type="datetime-local"
            value={values.date}
            onChange={(date) => setValues({ ...values, date })}
          />
          <Field
            label="Ticket price"
            type="number"
            value={values.price}
            onChange={(price) => setValues({ ...values, price })}
          />
          <Field
            label="Total seats"
            type="number"
            value={values.totalSeats}
            onChange={(totalSeats) => setValues({ ...values, totalSeats })}
          />
        </div>
        {error && (
          <p role="alert" className="mt-4 text-[var(--error)]">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          {onCancel && (
            <button type="button" onClick={onCancel} className="btn-secondary">
              Cancel
            </button>
          )}
          <button disabled={submitting} className="btn-primary">
            {submitting ? "Saving…" : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
function AddSeatsForm({
  event,
  onSubmit,
  onCancel,
}: {
  event: Event;
  onSubmit(seats: number): Promise<void>;
  onCancel(): void;
}) {
  const [seats, setSeats] = useState("1");
  const [submitting, setSubmitting] = useState(false);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="seat-title"
      className="fixed inset-0 z-50 grid place-items-center bg-[rgba(40,35,45,.72)] p-4"
    >
      <form
        onSubmit={async (submission) => {
          submission.preventDefault();
          const count = Number(seats);
          if (!Number.isInteger(count) || count < 1) return;
          setSubmitting(true);
          await onSubmit(count);
          setSubmitting(false);
        }}
        className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6"
      >
        <h2 id="seat-title" className="text-2xl font-black">
          Add seats
        </h2>
        <p className="mt-2 text-[var(--muted)]">{event.name}</p>
        <div className="mt-5">
          <Field
            label="Seats to add"
            type="number"
            value={seats}
            onChange={setSeats}
          />
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button disabled={submitting} className="btn-primary">
            {submitting ? "Adding…" : "Add seats"}
          </button>
        </div>
      </form>
    </div>
  );
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
function toLocalDate(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}
