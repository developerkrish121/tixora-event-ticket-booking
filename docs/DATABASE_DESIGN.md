# Database design

Tixora uses the single `event_ticket_booking` application database. Tests create uniquely identifiable records and remove only records they own; they do not drop the database or clear shared collections.

```mermaid
erDiagram
  USER ||--o{ BOOKING : creates
  EVENT ||--o{ BOOKING : receives
  USER {
    ObjectId id
    string name
    string email
    string password
    string role
  }
  EVENT {
    ObjectId id
    string eventCode
    string name
    string venue
    string category
    date date
    number price
    number totalSeats
    number availableSeats
    date deletedAt
  }
  BOOKING {
    ObjectId id
    ObjectId user
    ObjectId event
    number tickets
    number totalPrice
    date bookedAt
    string status
  }
```

## User

- `name`: required, trimmed.
- `email`: required, trimmed, lowercased, uniquely indexed, and format validated.
- `password`: required bcrypt hash; excluded from normal queries with `select: false`.
- `role`: `user` or `admin`, default `user`.
- Mongoose timestamps are enabled.

Passwords are hashed by a pre-save hook whenever the password field is modified.

## Event

- `eventCode`: required, trimmed, uppercased, uniquely indexed.
- `name`, `description`, `venue`, and `category`: required event metadata.
- `category`: `concert`, `conference`, `sports`, `theatre`, or `other`.
- `date`: required event time.
- `price`: finite and non-negative.
- `totalSeats`: positive integer.
- `availableSeats`: non-negative integer and never greater than `totalSeats`.
- `deletedAt`: nullable soft-archive timestamp.
- Index: `{ deletedAt: 1, date: 1, _id: 1 }` supports active upcoming listings.

## Booking

- `user` and `event`: required references.
- `tickets`: positive integer.
- `totalPrice`: finite non-negative price snapshot.
- `bookedAt`: defaults to the current time.
- `status`: `confirmed` or `cancelled`, default `confirmed`.
- Indexes: `{ user: 1, bookedAt: -1, _id: -1 }` and `{ event: 1, status: 1 }`.

Booking and cancellation require transaction-capable MongoDB infrastructure, such as an Atlas replica set or sharded cluster.
