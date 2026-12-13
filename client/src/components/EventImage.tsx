import type { Event } from "../types/event";

const categoryImages: Record<Event["category"], string> = {
  concert:
    "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=80",
  conference:
    "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=80",
  sports:
    "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1400&q=80",
  theatre:
    "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1400&q=80",
  other:
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1400&q=80",
};

export function EventImage({
  event,
  className = "",
  priority = false,
}: {
  event: Pick<Event, "category" | "name">;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={`event-image ${className}`}>
      <img
        src={categoryImages[event.category]}
        alt={`Illustrative ${event.category} image for ${event.name}`}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
      />
      <span>Illustrative {event.category} image</span>
    </div>
  );
}
