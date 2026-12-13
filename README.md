# Tixora — Event Ticket Booking System

## Live deployment

| Component | URL |
| --- | --- |
| **Live frontend** | [https://tixora-event-ticket-booking.vercel.app](https://tixora-event-ticket-booking.vercel.app) |
| **Backend API base** | [https://tixora-api-jc1b.onrender.com/api](https://tixora-api-jc1b.onrender.com/api) |
| **API health check** | [GET /api/health](https://tixora-api-jc1b.onrender.com/api/health) |
| **Database readiness** | [GET /api/ready](https://tixora-api-jc1b.onrender.com/api/ready) |
| **Source repository** | [GitHub — tixora-event-ticket-booking](https://github.com/developerkrish121/tixora-event-ticket-booking) |

Deployment dashboards:

- [Vercel frontend project](https://vercel.com/developerkrish121s-projects/tixora-event-ticket-booking)
- [Render backend service](https://dashboard.render.com/web/srv-dcf79vbl550s7386tvd0)

The frontend is deployed on Vercel and the Express API is deployed as a Render web service in Singapore. MongoDB Atlas provides the database. The API exposes separate liveness and database-readiness endpoints so the service and its database connection can be checked independently.

Tixora is a full-stack event discovery and ticket booking assessment built as an npm-workspace monorepo. Customers can discover events, book and cancel eligible tickets, review booking history, and use a personalized dashboard. Administrators manage event details, availability, and archival through role-protected interfaces and APIs.

## Key features

**Customers:** registration and login, responsive event discovery, combined search filters, event details, transactional ticket booking, booking history, cancellation, and a dashboard backed by real booking and event data.

**Administrators:** explicit CLI provisioning plus role-protected event creation, updates, soft archival, and atomic seat additions.

**Security and reliability:** bcrypt password hashing, signed JWTs, persisted role checks, strict Zod validation, ownership enforcement, MongoDB transactions, conditional seat updates, rate limiting, Helmet, CORS restrictions, health/readiness probes, and controlled shutdown.

**Current experience:** system/light/dark themes with persistence, centralized semantic contrast tokens, readable form and feedback states, a cinematic event-discovery hero, privacy choices, debounced global event search, keyboard-aware mobile navigation, scroll progress and back-to-top controls, accessible cancellation and archive confirmations, FAQ content, copy-link feedback, reduced-motion support, and print styles. These enhancements reuse the existing event, authentication, booking, and administration flows.

## Stack

| Layer               | Technology                                          | Purpose                                             |
| ------------------- | --------------------------------------------------- | --------------------------------------------------- |
| Client              | React, TypeScript, Vite, Tailwind CSS, React Router | Responsive routes and user workflows                |
| API                 | Node.js, Express, TypeScript                        | HTTP API and application lifecycle                  |
| Persistence         | MongoDB Atlas, Mongoose                             | Models, indexes, transactions, and atomic updates   |
| Validation/security | Zod, bcrypt, JWT, Helmet, CORS, express-rate-limit  | Input, identity, authorization, and HTTP protection |
| Testing             | Vitest, Supertest, React Testing Library, jsdom     | Server integration and frontend behavior tests      |
| Quality             | ESLint, Prettier, strict TypeScript                 | Static verification and consistent formatting       |

Detailed references:

- [Architecture](docs/ARCHITECTURE.md)
- [API reference](docs/API_REFERENCE.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [Test report](docs/TEST_REPORT.md)
- [Assessment compliance](docs/ASSESSMENT_COMPLIANCE.md)
- [Security audit](docs/SECURITY_AUDIT.md)
- [Security remediation](docs/SECURITY_REMEDIATION.md)
- [Security test report](docs/SECURITY_TEST_REPORT.md)
- [Final acceptance report](docs/FINAL_ACCEPTANCE_REPORT.md)
- [Submission checklist](docs/SUBMISSION_CHECKLIST.md)
- [Final submission report](docs/FINAL_SUBMISSION_REPORT.md)

## Security assessment

The current application has been reviewed across 30 security categories. One low-severity unbounded-search issue was confirmed, fixed with strict input limits, and covered by an Atlas-backed regression test. No critical, high, or medium vulnerability was demonstrated. Review the security documents above for evidence, applicable and non-applicable categories, residual risks, and blocked browser checks. A clean assessment does not prove that the application is invulnerable.

## Setup

Requirements: Node.js 22+, npm 10+, and access to the `event_ticket_booking` MongoDB database.

```bash
npm install
```

Clone the public repository and install its workspace dependencies from the repository root:

```powershell
git clone https://github.com/developerkrish121/tixora-event-ticket-booking.git
cd tixora-event-ticket-booking
npm install
```

Copy `.env.example` to `.env`. Never commit real credentials.

| Variable                    | Purpose                                                                 |
| --------------------------- | ----------------------------------------------------------------------- |
| `MONGODB_URI`               | MongoDB connection string (required)                                    |
| `JWT_SECRET`                | Random JWT signing secret of at least 32 characters (required)          |
| `JWT_EXPIRES_IN`            | Token duration such as `1h` (default `1h`)                              |
| `PORT`                      | API port (default `3000`)                                               |
| `CORS_ORIGIN`               | Exact browser origin; required when `NODE_ENV=production`               |
| `AUTH_RATE_LIMIT_WINDOW_MS` | Rate-limit window in milliseconds (default `900000`)                    |
| `AUTH_RATE_LIMIT_MAX`       | Registration/login attempts per IP and window (default `20`)            |
| `API_RATE_LIMIT_MAX`        | Requests to `/api` per IP and window (default `300`)                    |
| `TRUST_PROXY_HOPS`          | Trusted reverse-proxy hop count; keep `0` unless deployment requires it |
| `VITE_API_URL`              | Browser API base URL                                                    |

Run both applications with `npm run dev`. The client defaults to port 5173 and the API to port 3000.

To run them separately:

```powershell
npm run dev --workspace client
npm run dev --workspace server
```

## Authentication API

| Method | Path                 | Access       | Behavior                                          |
| ------ | -------------------- | ------------ | ------------------------------------------------- |
| `POST` | `/api/auth/register` | Public       | Creates a user account; client roles are rejected |
| `POST` | `/api/auth/login`    | Public       | Returns a safe user and signed JWT                |
| `GET`  | `/api/auth/me`       | Bearer token | Returns the current database-backed user profile  |

Send protected requests with `Authorization: Bearer <token>`. Authentication verifies the signature, expiry, subject, and that the user still exists. Authorization middleware supports `user` and `admin`; event mutation routes enforce the admin role on the server.

Passwords are limited to 8–72 UTF-8 bytes and hashed with bcrypt. Login failures use the same response for unknown emails and incorrect passwords. Password hashes are excluded from normal queries and API responses.

## Admin provisioning

There is no public admin-registration endpoint. Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the command environment, then explicitly run:

```bash
npm run provision:admin -w server
```

The command creates one admin and refuses to overwrite an existing account.

## Application structure

The repository uses a small layer-based structure rather than duplicating each feature across several folders:

- `client/src/pages` owns route-level UI and data loading.
- `client/src/components` contains UI shared by multiple pages.
- `client/src/auth` owns session state and route authorization.
- `client/src/api` contains the shared HTTP client; `client/src/types` contains API-facing types.
- `server/src/routes` maps HTTP endpoints, controllers coordinate requests, services contain authentication operations, models own persistence, and validation contains Zod schemas.
- `client/src/test` and `server/test` contain test setup and integration coverage.

Add new behavior to the narrowest existing layer. Create a shared component, service, or utility only when more than one caller benefits from it.

## Frontend authentication

The client provides `/register`, `/login`, a protected customer dashboard, booking history, and an admin workspace. It restores the current user through `/api/auth/me`, removes invalid tokens, and supports logout. Dashboard statistics, recommendations, and activity are derived from the existing event and booking APIs.

The JWT is stored in `localStorage` for this assessment's simple bearer-token flow. This persists across reloads but is accessible to JavaScript and therefore does not protect the token from XSS. A production system should evaluate an `HttpOnly`, `Secure`, same-site cookie design together with CSRF protections.

## Event management

Events contain a unique normalized `eventCode`, name, description, venue, category, date, numeric price, total seats, and available seats. Categories are `concert`, `conference`, `sports`, `theatre`, and `other`.

| Method   | Path                        | Access | Purpose                                  |
| -------- | --------------------------- | ------ | ---------------------------------------- |
| `GET`    | `/api/events`               | Public | Upcoming events with pagination          |
| `GET`    | `/api/events/search`        | Public | Search and combined filtering            |
| `GET`    | `/api/events/:id`           | Public | Active event details                     |
| `POST`   | `/api/events`               | Admin  | Create an event                          |
| `PUT`    | `/api/events/:id`           | Admin  | Update editable event details            |
| `DELETE` | `/api/events/:id`           | Admin  | Archive an event                         |
| `POST`   | `/api/events/:id/add-seats` | Admin  | Atomically add total and available seats |

Listing and search default to page 1 and limit 10, allow limits up to 100, and sort by date then ID. Search accepts `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `page`, and `limit`. Text search is case-insensitive and escapes regex syntax. All filters use AND logic and exclude past or archived events.

Deletion is a minimal soft archive using `deletedAt`. Archived records retain stable ObjectIds for future booking history but disappear from public listing, search, and details. Seat counts cannot be changed through general updates; the add-seats endpoint atomically increments both counts without resetting already unavailable seats.

The frontend exposes `/events` and `/events/:id`. Admins see create, update, archive, and add-seat controls; backend authorization remains authoritative.

## Booking

Authenticated users can book available seats with `POST /api/events/:id/book`, view only their own history with `GET /api/bookings/me`, and cancel an eligible booking with `POST /api/bookings/:id/cancel`. Booking and cancellation use MongoDB transactions, conditional seat updates, and price snapshots. Cancellation restores seats exactly once and is rejected at or after the event start time.

MongoDB Atlas must provide transaction support (a replica set or sharded cluster). The API exposes `/api/health` for process liveness and `/api/ready` for database readiness.

## Deployment configuration

The deployed setup uses these production settings:

| Setting | Production value / purpose |
| --- | --- |
| Frontend hosting | Vercel, project root `client` |
| Backend hosting | Render, Node.js web service, Singapore region |
| Backend build command | `npm ci --include=dev && npm run build -w server && npm prune --omit=dev` |
| Backend start command | `npm run start -w server` |
| Frontend API variable | `VITE_API_URL=https://tixora-api-jc1b.onrender.com/api` |
| Backend CORS origin | `https://tixora-event-ticket-booking.vercel.app` |
| MongoDB database | `event_ticket_booking` |

Configure the following private values in the hosting provider's environment-variable settings; never put their values in this README or commit them:

- `MONGODB_URI`: MongoDB Atlas connection string for the application database.
- `JWT_SECRET`: unique random signing secret of at least 32 characters.

The Render service also uses `NODE_ENV=production`, `JWT_EXPIRES_IN=1h`, and `TRUST_PROXY_HOPS=1`. Set the service port using Render's configured `PORT` value. In MongoDB Atlas, allow the current outbound IP ranges shown by the Render service and give the application database user only the required `readWrite` access to `event_ticket_booking`.

For a deployed smoke check, open the [API health endpoint](https://tixora-api-jc1b.onrender.com/api/health) and [database readiness endpoint](https://tixora-api-jc1b.onrender.com/api/ready). The readiness endpoint should return HTTP 200 only when Mongoose is connected. The Render free web-service plan may spin down after inactivity, so the first request after an idle period can take longer.

## Production notes

Build with `npm run build`, then start the API with `npm run start -w server` and serve `client/dist` with a production web server. Use a strong, unique JWT secret, HTTPS, an exact `CORS_ORIGIN`, and the correct `TRUST_PROXY_HOPS` value for the deployment topology. The built-in rate limiter uses process memory; multi-instance deployments need a shared rate-limit store.

Liveness and readiness probes are intentionally outside the general API rate limiter so deployment health checks remain reliable. Authentication and business endpoints remain rate limited.

Helmet applies a restrictive API response policy, including same-origin scripts, disabled objects and framing, the configured API origin, and the application's Unsplash image host. The frontend's production host must send an equivalent `Content-Security-Policy` header because API response headers cannot enforce policy on a separately hosted HTML document.

Startup reports port collisions without a stack trace and disconnects MongoDB after connection, listen, or shutdown failures. SIGINT and SIGTERM stop accepting connections, allow active work up to a bounded timeout, and disconnect once even if shutdown is requested repeatedly.

The client currently stores bearer tokens in `localStorage`. This is simple and persistent but exposes tokens to any successful XSS. A higher-assurance deployment should consider `HttpOnly`, `Secure`, same-site cookies with appropriate CSRF protection.

## Verification

```bash
npm test
npm run build
npm run lint
npm run typecheck
npm run format:check
npm audit --omit=dev
```

The frontend uses Vitest's threads pool with file-level parallelism disabled. Running the jsdom files sequentially prevents Windows resource contention without weakening assertions or extending test timeouts.

Backend persistence tests use the real Atlas database, generate unique records, and delete only IDs created by the current test. They never drop the database or clear shared collections.

Do not treat historical counts in this document as verification. Run the commands above in the target environment and review their actual output.

Current final-acceptance verification: frontend 66/66 tests and backend 131/131 tests passed. The backend suite required unrestricted access to Atlas and ephemeral loopback ports. Strict TypeScript, ESLint, Prettier, client/server production builds, `npm audit`, and `git diff --check` also passed. See the [test report](docs/TEST_REPORT.md) and [final acceptance report](docs/FINAL_ACCEPTANCE_REPORT.md) for exact results, submission blockers, and limitations.

## Screenshots

The curated public [screenshot index](screenshots/README.md) covers authentication, event discovery, details, booking history, the customer dashboard, the admin interface, and responsive layouts. Additional historical captures remain local-only where they contain synthetic account identifiers, raw diagnostics, unverified design references, or third-party event photography.

No new Phase 6.5 screenshots are claimed. The Phase 6.5 browser-control runtime failed before opening a browser, so the captures below remain historical evidence from earlier phases rather than verification of the latest experience changes.

| View          | Evidence                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------- |
| Dashboard     | [Desktop](screenshots/dashboard-desktop-1440.png), [mobile](screenshots/dashboard-mobile-390.png) |
| Event details | [Desktop](screenshots/event-details-desktop.png)                                                  |
| My bookings   | [Desktop](screenshots/phase5-final-my-bookings.png)                                               |
| Admin         | [Event management](screenshots/phase5-final-admin.png)                                            |

## My AI Usage

AI assistants were used throughout the assessment for planning, architecture review, TypeScript and React implementation assistance, backend API and transaction design, test design, debugging, security review, browser-QA orchestration, and documentation. Suggestions were reviewed against the repository, narrowed to the requested phase, and verified through focused tests, complete suites, strict type checking, linting, formatting, production builds, real MongoDB Atlas integration when connectivity was available, and historical Chrome QA during earlier phases. The current final browser pass remains blocked and is not represented as complete.

Important decisions were not accepted solely because an AI suggested them. Database cleanup was limited to test-owned records, server authorization remained authoritative, security limitations were retained in the documentation, and test failures were reported rather than hidden. The Vitest threads-pool change, for example, was adopted only after the same unchanged test file improved from 81.04 seconds with timeouts to 5.34 seconds with all tests passing.

The mandatory complete conversation-export requirement is **not yet satisfied**. The [prompts inventory](prompts/README.md) records that zero genuine exports are currently present. Official complete exports or public share links must be supplied by the user; reconstructed transcripts will not be created.

## Known limitations

- JWTs are stored in `localStorage` and are exposed to successful client-side script injection; there is no server-side token revocation list.
- Rate limits use process memory and do not coordinate across API instances.
- The API's CSP does not protect HTML served by a separate frontend host; that host must provide its own CSP header.
- Booking transactions require transaction-capable MongoDB infrastructure and working Atlas connectivity. Backend integration tests also require permission to open local ephemeral ports used by Supertest.
- Shutdown behavior is tested programmatically, but Windows signal delivery is not identical to a production container or orchestrator.
- Event imagery uses category-based Unsplash assets because the event schema has no image field.
- Current real-browser coverage remains outstanding because both supported Windows browser-control initialization paths failed with a missing kernel-assets path; responsive layout, visual contrast, console/network output, print preview, and end-to-end interaction workflows were not reverified in a browser during the final audit.
- The repository began with zero commits. The seven current-date, AI-co-authored organizational commits created for submission do not demonstrate earlier RED/GREEN sequencing.

## Future improvements

Potential work, not implemented in this assessment, includes secure cookie-based sessions with CSRF protection, shared distributed rate limiting, deployment-managed frontend CSP, token rotation/revocation, and dedicated event image storage.

## License

No license file is present. No ownership or reuse license is implied; the project owner must choose one before public distribution.
