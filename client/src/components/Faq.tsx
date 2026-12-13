import { useState } from "react";

const questions = [
  [
    "How do I book tickets?",
    "Open an active event, choose an available quantity, sign in, and confirm the booking.",
  ],
  [
    "Where can I view my bookings?",
    "Sign in and open My Bookings to see your booking history and current status.",
  ],
  [
    "How do I cancel a booking?",
    "A confirmed booking can be cancelled from My Bookings before the event starts. Cancelled seats are restored.",
  ],
  [
    "How does seat availability work?",
    "Availability comes from the event record and is checked again atomically when a booking is created.",
  ],
] as const;

export function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="faq" aria-labelledby="faq-title">
      <p className="eyebrow">Helpful answers</p>
      <h2 id="faq-title">Frequently asked questions</h2>
      <div>
        {questions.map(([question, answer], index) => {
          const expanded = open === index;
          return (
            <article key={question}>
              <h3>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : index)}
                >
                  {question}
                  <span aria-hidden="true">{expanded ? "−" : "+"}</span>
                </button>
              </h3>
              {expanded && <p>{answer}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
