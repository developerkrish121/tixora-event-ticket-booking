import { EventsPage } from "./EventsPage";

export function AdminPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
      <div className="mb-8 rounded-2xl bg-[var(--brand-deep)] p-6 text-white">
        <p className="eyebrow">Administration</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">
          Admin workspace
        </h1>
        <p className="mt-2 text-white/75">
          Create, update, archive, and manage capacity for live events.
        </p>
      </div>
      <EventsPage embedded />
    </main>
  );
}
