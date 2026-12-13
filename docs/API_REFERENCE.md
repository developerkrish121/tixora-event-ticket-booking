# API reference

Responses use JSON. Successful resource responses include `success: true`; failures use `{ "success": false, "message": "..." }`. Protected endpoints require `Authorization: Bearer <JWT>`.

## Health

| Method | Route         | Access | Result                                            |
| ------ | ------------- | ------ | ------------------------------------------------- |
| GET    | `/api/health` | Public | `200` process liveness message                    |
| GET    | `/api/ready`  | Public | `200` when Mongoose is connected; otherwise `503` |

## Authentication

| Method | Route                | Access        | Input                                                          | Success                       |
| ------ | -------------------- | ------------- | -------------------------------------------------------------- | ----------------------------- |
| POST   | `/api/auth/register` | Public        | `name` 2–100 chars, valid `email`, `password` 8–72 UTF-8 bytes | `201`, safe user              |
| POST   | `/api/auth/login`    | Public        | valid `email`, non-empty password up to 72 bytes               | `200`, safe user and JWT      |
| GET    | `/api/auth/me`       | Authenticated | None                                                           | `200`, current persisted user |

Registration bodies are strict and cannot include `role`. Duplicate emails return `409`. Invalid bodies return `400`; invalid or expired credentials return `401`.

## Events

| Method | Route                       | Access | Input or query                                                                                              | Success                               |
| ------ | --------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| GET    | `/api/events`               | Public | `page` (default 1), `limit` (1–100, default 10)                                                             | Upcoming active events and pagination |
| GET    | `/api/events/search`        | Public | Pagination plus `name` (1–200), `venue` (1–300), `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` | Filtered events and pagination        |
| GET    | `/api/events/:id`           | Public | Event ObjectId                                                                                              | Active event                          |
| POST   | `/api/events`               | Admin  | Event creation body below                                                                                   | `201`, created event                  |
| PUT    | `/api/events/:id`           | Admin  | One or more editable fields                                                                                 | Updated event                         |
| DELETE | `/api/events/:id`           | Admin  | Event ObjectId                                                                                              | Soft-archives event                   |
| POST   | `/api/events/:id/add-seats` | Admin  | `{ "seats": integer 1..1000000 }`                                                                           | Updated capacity                      |

Creation requires `eventCode`, `name`, `description`, `venue`, `category`, future ISO `date`, non-negative numeric `price`, and positive integer `totalSeats`. Updates accept a non-empty subset excluding seat capacity. Search ranges must be ordered correctly. Invalid identifiers or validation return `400`; missing resources return `404`; duplicate codes return `409`; missing authentication returns `401`; insufficient role returns `403`.

## Bookings

| Method | Route                      | Access        | Input or query                    | Success                                |
| ------ | -------------------------- | ------------- | --------------------------------- | -------------------------------------- |
| POST   | `/api/events/:id/book`     | Authenticated | `{ "tickets": positive integer }` | `201`, confirmed booking               |
| GET    | `/api/bookings/me`         | Authenticated | `page` and `limit` (1–100)        | Current user's bookings and pagination |
| POST   | `/api/bookings/:id/cancel` | Owner         | Booking ObjectId                  | Cancelled booking and restored seats   |

Booking returns `409` for archived or started events and insufficient seats. Cancellation returns `404` when the authenticated user does not own the booking, preventing booking enumeration, and `409` when cancellation is no longer valid.

## Rate limiting and validation

When configured, all `/api` routes use the general limiter and registration/login use an additional authentication limiter. Limit violations return `429`. JSON bodies are limited to 100 KB. Unknown routes return `404`; unexpected failures are handled centrally without returning internal stack traces.
