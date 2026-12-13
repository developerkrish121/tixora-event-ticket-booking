# Architecture

Tixora is an npm-workspace monorepo. The React client calls an Express JSON API, which persists users, events, and bookings in MongoDB through Mongoose.

```mermaid
flowchart LR
  Browser[React client] -->|JSON over HTTP| API[Express API]
  API --> Validation[Zod validation]
  API --> Auth[JWT authentication and role authorization]
  API --> Models[Mongoose models]
  Models --> Atlas[(MongoDB Atlas)]
```

## Responsibilities

- `client/src/pages`: route-level UI, feature state, and API orchestration.
- `client/src/components`: shared presentation and application shell components.
- `client/src/auth`: session restoration and protected/admin route guards.
- `client/src/api`: shared HTTP request and error handling.
- `server/src/routes`: endpoint composition and middleware ordering.
- `server/src/controllers`: request handling and persistence workflows.
- `server/src/services`: password, token, registration, login, and provisioning operations.
- `server/src/models`: persistence schemas, indexes, and model invariants.
- `server/src/validation`: request schemas.
- `server/src/middleware`: authentication, authorization, validation, logging, and errors.

## Request and authentication flow

The client sends JSON requests to `/api`. Public routes can list and inspect events. Registration and login bodies are validated before their controllers run. Login returns a signed JWT and a safe user object. The client stores the token in `localStorage`, restores the user through `/api/auth/me`, and sends the token as `Authorization: Bearer <token>` on protected requests.

Authentication verifies the JWT and loads the referenced user. Authorization middleware then checks the persisted role for admin-only event mutations. Frontend route guards improve navigation, but the API remains authoritative.

## Booking transaction

1. Validate the ticket quantity and event identifier.
2. Start a Mongoose session and MongoDB transaction.
3. Atomically decrement `availableSeats` only when the event is active, in the future, and has sufficient capacity.
4. Create the booking with `totalPrice = event.price × tickets`, preserving the booking-time price.
5. Commit both changes or roll both back.

## Cancellation transaction

1. Find the booking by both booking ID and authenticated user ID.
2. Reject missing, already-cancelled, or started-event bookings.
3. Conditionally change `confirmed` to `cancelled`.
4. Restore exactly the booked ticket count to the event.
5. Commit both updates together.

## Startup and shutdown

`server.ts` validates environment configuration and connects to MongoDB before listening. `lifecycle.ts` stops accepting requests, waits for active HTTP work up to a bounded timeout, and disconnects Mongoose on shutdown. Importing `app.ts` constructs no HTTP listener, which keeps integration tests isolated.
