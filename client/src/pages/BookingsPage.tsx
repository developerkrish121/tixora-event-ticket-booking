import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, apiRequest } from "../api/client";
import type { Booking } from "../types/booking";
import { ConfirmationDialog } from "../components/ConfirmationDialog";

export function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [pendingCancellation, setPendingCancellation] = useState<string | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  useEffect(() => {
    setLoading(true);
    apiRequest<{
      data: { bookings: Booking[]; pagination: { totalPages: number } };
    }>(`/bookings/me?page=${page}&limit=10`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
      },
    })
      .then((response) => {
        setBookings(response.data.bookings);
        setTotalPages(response.data.pagination.totalPages);
      })
      .catch((caught) =>
        setError(
          caught instanceof ApiError
            ? caught.body.message
            : "Unable to load bookings",
        ),
      )
      .finally(() => setLoading(false));
  }, [page]);
  async function cancel(id: string) {
    setCancelling(id);
    setError("");
    setSuccess("");
    try {
      const response = await apiRequest<{ data: { booking: Booking } }>(
        `/bookings/${id}/cancel`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          },
        },
      );
      setBookings((current) =>
        current.map((booking) =>
          booking.id === id ? response.data.booking : booking,
        ),
      );
      setSuccess("Booking cancelled");
      setPendingCancellation(null);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.body.message
          : "Unable to cancel booking",
      );
    } finally {
      setCancelling(null);
    }
  }
  if (loading)
    return (
      <main className="mx-auto max-w-5xl px-5 py-16">
        <div className="state-card">
          <span className="spinner" /> Loading bookings…
        </div>
      </main>
    );
  return (
    <main className="mx-auto max-w-5xl px-5 py-12 lg:px-8">
      <p className="eyebrow">Your tickets</p>
      <h1 className="mt-2 text-4xl font-black">My Bookings</h1>
      <p className="mt-3 text-[var(--muted)]">
        Review upcoming plans and manage eligible reservations.
      </p>
      {error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)] p-4 text-[var(--error)]"
        >
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="notice-success mt-6">
          {success}
        </p>
      )}
      {!error && bookings.length === 0 && (
        <div className="state-card mt-8">
          <h2 className="text-xl font-black">No bookings yet</h2>
          <p className="mt-2 text-[var(--muted)]">
            Your future event bookings will appear here.
          </p>
          <Link className="btn-primary mt-5 inline-flex" to="/">
            Discover events
          </Link>
        </div>
      )}
      <div className="mt-8 grid gap-4">
        {bookings.map((booking) => {
          const canCancel =
            booking.status === "confirmed" &&
            new Date(booking.event.date) > new Date();
          return (
            <article
              key={booking.id}
              className="panel overflow-hidden p-5 sm:p-6"
            >
              <div className="booking-card-header">
                <div>
                  <span
                    className={
                      booking.status === "confirmed"
                        ? "badge"
                        : "badge opacity-60"
                    }
                  >
                    {booking.status}
                  </span>
                  <h2 className="mt-4 text-xl font-black">
                    <Link
                      className="hover:text-[var(--brand-contrast)]"
                      to={`/events/${booking.event.id}`}
                    >
                      {booking.event.name}
                    </Link>
                  </h2>
                </div>
                <p className="booking-card-price">
                  <span>Total paid</span>
                  <strong>₹{booking.totalPrice}</strong>
                </p>
              </div>
              <dl className="booking-card-facts">
                <div>
                  <dt>Venue</dt>
                  <dd>{booking.event.venue}</dd>
                </div>
                <div>
                  <dt>Event date</dt>
                  <dd>{new Date(booking.event.date).toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Tickets</dt>
                  <dd>
                    {booking.tickets} ticket
                    {booking.tickets === 1 ? "" : "s"}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Booked {new Date(booking.bookedAt).toLocaleString()}
              </p>
              {canCancel && (
                <button
                  disabled={cancelling === booking.id}
                  onClick={() => setPendingCancellation(booking.id)}
                  className="btn-secondary mt-5"
                >
                  {cancelling === booking.id ? "Cancelling…" : "Cancel booking"}
                </button>
              )}
            </article>
          );
        })}
      </div>
      {totalPages > 1 && (
        <nav
          aria-label="Booking pages"
          className="mt-8 flex items-center justify-center gap-4"
        >
          <button
            className="btn-secondary"
            disabled={page === 1}
            onClick={() => setPage((value) => value - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            className="btn-secondary"
            disabled={page === totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </button>
        </nav>
      )}
      {pendingCancellation && (
        <ConfirmationDialog
          title="Cancel booking"
          description="This cancellation cannot be undone. The reserved seats will be returned to the event."
          confirmLabel="Cancel booking"
          busy={cancelling === pendingCancellation}
          onCancel={() => setPendingCancellation(null)}
          onConfirm={() => void cancel(pendingCancellation)}
        />
      )}
    </main>
  );
}
