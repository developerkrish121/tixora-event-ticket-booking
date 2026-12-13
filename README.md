# Tixora — Event Ticket Booking System

Tixora is a full-stack event discovery and ticket booking application built as an npm-workspace monorepo. Customers can discover upcoming events, search and filter listings, book tickets, view their booking history, and cancel eligible bookings. Administrators can create and manage events, archive listings, and add seat capacity through role-protected workflows.

## Live application

| Component | Link |
| --- | --- |
| **Frontend** | [https://tixora-event-ticket-booking.vercel.app](https://tixora-event-ticket-booking.vercel.app) |
| **Backend API** | [https://tixora-api-jc1b.onrender.com](https://tixora-api-jc1b.onrender.com) |
| **API health** | [GET /api/health](https://tixora-api-jc1b.onrender.com/api/health) |
| **Database readiness** | [GET /api/ready](https://tixora-api-jc1b.onrender.com/api/ready) |
| **Source repository** | [GitHub](https://github.com/developerkrish121/tixora-event-ticket-booking) |

Project dashboards:

- [Vercel frontend project](https://vercel.com/developerkrish121s-projects/tixora-event-ticket-booking)
- [Render backend service](https://dashboard.render.com/web/srv-dcf79vbl550s7386tvd0)

The frontend is hosted on Vercel. The Express API is hosted as a Render web service in the Singapore region, and MongoDB Atlas provides persistence. The frontend and backend have separate deployment lifecycles: a client-only change deploys through Vercel, while an API change deploys through Render.

The live frontend deployment includes the Featured Events dark-mode contrast correction from commit \`b6fe6c50c1b702d07670f41fdc26d4b0e41c7f58\`. The backend deployment remains on the previously verified API build. The newer cookie/session/CSRF/Redis security-hardening work described under [Release status](#release-status) is not part of the current public production deployment.

## Features

### Customer experience

- Account registration and login.
- Upcoming event discovery, event details, search, filters, and pagination.
- Ticket booking with server-side availability checks.
- Booking history and eligible booking cancellation.
- Customer dashboard with booking and event information.
- Responsive layouts and light, dark, and system theme preferences.
- Featured event deck, FAQ, privacy choices, reduced-motion support, and accessible feedback states.

### Administrator experience

- Admin account provisioning through an explicit server-side command.
- Role-protected event creation, editing, and soft archival.
- Atomic seat-capacity additions.
- Server-side authorization; the client does not grant administrative privileges.

### Booking and data integrity

- MongoDB transactions for booking and cancellation.
- Conditional seat updates to protect capacity under concurrent requests.
- Booking-time price snapshots.
- Ownership checks for booking history and cancellation.
- Cancellation rejected after an event has started and repeated cancellation prevented.

### Security controls in the currently deployed code

- bcrypt password hashing.
- Signed JWT authentication.
- Persisted user lookup and server-side role checks on protected requests.
- Zod request validation.
- Exact configured frontend-origin CORS policy.
- Helmet security headers.
- JSON request-size limits and separate authentication/general API rate limits.
- Centralized error handling and controlled server shutdown.
- Public liveness and database-readiness endpoints.

## Technology stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router | User interface and client-side routing |
| Backend | Node.js, Express 5, TypeScript | REST API and application lifecycle |
| Database | MongoDB Atlas, Mongoose | Persistence, indexes, and transactions |
| Validation | Zod | Request and environment validation |
| Authentication | bcrypt, JWT | Password hashing and signed credentials |
| HTTP security | Helmet, CORS, express-rate-limit | Security headers, origin policy, and request limits |
| Testing | Vitest, Supertest, React Testing Library, jsdom | Unit, integration, and component tests |
| Code quality | TypeScript, ESLint, Prettier | Type safety and consistent code style |
| Hosting | Vercel, Render | Frontend and API deployment |

## Repository structure

\`\`\`text
.
├── client/
│   ├── public/
│   └── src/
│       ├── api/          # Shared frontend API client
│       ├── auth/         # Authentication context and route protection
│       ├── components/   # Shared UI components
│       ├── pages/        # Route-level pages
│       ├── test/         # Frontend test setup
│       └── types/        # Client-side types
├── server/
│   ├── src/
│   │   ├── config/       # Environment and database configuration
│   │   ├── controllers/  # Request orchestration
│   │   ├── middleware/   # Authentication, validation, and errors
│   │   ├── models/       # Mongoose models
│   │   ├── routes/       # REST route definitions
│   │   ├── services/     # Authentication and domain services
│   │   └── validation/   # Zod schemas
│   └── test/             # Backend tests
├── docs/                 # Architecture, API, database, security, and test reports
├── prompts/              # Assessment AI-usage export inventory
├── screenshots/          # Curated historical screenshot evidence
├── .env.example
├── package.json
└── package-lock.json
\`\`\`

## Getting started

### Requirements

- Node.js 22 or newer.
- npm 10 or newer.
- A MongoDB database named \`event_ticket_booking\`.
- MongoDB deployment with transaction support (replica set or sharded cluster) for booking and cancellation flows.

### Clone and install

Run from PowerShell or another terminal:

\`\`\`powershell
git clone https://github.com/developerkrish121/tixora-event-ticket-booking.git
cd tixora-event-ticket-booking
npm ci
\`\`\`

### Configure the environment

Copy the root example file:

\`\`\`powershell
Copy-Item .env.example .env
\`\`\`

Edit the root \`.env\` and replace the MongoDB URI and JWT secret with your own local values. Never commit \`.env\` or paste its contents into issues, logs, screenshots, or chat.

Generate a random JWT secret with Node.js:

\`\`\`powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64'))"
\`\`\`

The root \`.env.example\` is the canonical list of variables used by the currently deployed code:

| Variable | Purpose | Local guidance |
| --- | --- | --- |
| \`MONGODB_URI\` | MongoDB connection string | Required; use your own local/Atlas database URI |
| \`JWT_SECRET\` | JWT signing secret | Required; use a unique random value of at least 32 characters |
| \`JWT_EXPIRES_IN\` | JWT lifetime | Optional; defaults to \`1h\` |
| \`PORT\` | Backend HTTP port | Optional; defaults to \`3000\` |
| \`CORS_ORIGIN\` | Exact allowed browser origin | Optional locally; production requires the deployed frontend origin |
| \`AUTH_RATE_LIMIT_WINDOW_MS\` | Authentication rate-limit window in milliseconds | Optional; defaults to \`900000\` |
| \`AUTH_RATE_LIMIT_MAX\` | Login/registration limit per IP and window | Optional; defaults to \`20\` |
| \`API_RATE_LIMIT_MAX\` | General API limit per IP and window | Optional; defaults to \`300\` |
| \`TRUST_PROXY_HOPS\` | Number of trusted reverse-proxy hops | Optional; defaults to \`0\`; configure for the hosting topology |
| \`VITE_API_URL\` | Frontend API base URL | Optional locally; defaults to \`http://localhost:3000/api\` |
| \`ADMIN_NAME\` | Name used by the admin provisioning command | Only needed when provisioning an admin |
| \`ADMIN_EMAIL\` | Email used by the admin provisioning command | Only needed when provisioning an admin |
| \`ADMIN_PASSWORD\` | Password used by the admin provisioning command | Only needed when provisioning an admin; keep private |

\`NODE_ENV\` is read by the server and defaults to \`development\`; set it to \`production\` in the Render service environment. Render also supplies the runtime \`PORT\`. Do not add secrets to variables with the \`VITE_\` prefix: Vite embeds frontend variables into browser assets.

### Run locally

Start both workspaces:

\`\`\`powershell
npm run dev
\`\`\`

Or start them separately:

\`\`\`powershell
npm run dev --workspace client
npm run dev --workspace server
\`\`\`

Default local addresses:

- Frontend: [http://localhost:5173](http://localhost:5173)
- API health: [http://localhost:3000/api/health](http://localhost:3000/api/health)
- API readiness: [http://localhost:3000/api/ready](http://localhost:3000/api/ready)

## Environment configuration by host

### Vercel — frontend

The Vercel project is connected to this GitHub repository with the project root set to \`client\` and the Vite framework preset.

Set this frontend build variable in Vercel:

| Variable | Production value |
| --- | --- |
| \`VITE_API_URL\` | \`https://tixora-api-jc1b.onrender.com/api\` |

Vite environment variables are read at build time. Redeploy the frontend after changing \`VITE_API_URL\`.

### Render — backend

The Render web service uses the repository root so npm workspaces and the root lockfile are available.

| Setting | Value |
| --- | --- |
| Service | \`tixora-api\` |
| Runtime | Node.js |
| Region | Singapore |
| Branch | \`master\` |
| Build command | \`npm ci --include=dev && npm run build -w server && npm prune --omit=dev\` |
| Start command | \`npm run start -w server\` |

Configure these private/runtime variables in Render:

- \`MONGODB_URI\`: MongoDB Atlas connection URI.
- \`JWT_SECRET\`: unique random signing secret (at least 32 characters).
- \`NODE_ENV\`: \`production\`.
- \`CORS_ORIGIN\`: \`https://tixora-event-ticket-booking.vercel.app\`.
- \`JWT_EXPIRES_IN\`: token lifetime (currently \`1h\`).
- \`TRUST_PROXY_HOPS\`: set to the value appropriate for the Render proxy topology (currently configured as \`1\`).
- \`PORT\`: supplied by Render.

The backend rate limiter in this public release uses process memory. Multiple API instances do not share counters; a distributed rate-limit store is a future production-hardening requirement.

### MongoDB Atlas

Create a database user with only the permissions required by the application (for example, \`readWrite\` on \`event_ticket_booking\`). Add the Render service's current outbound IP ranges to Atlas Network Access. Do not commit or publish the database URI or password.

MongoDB transaction support is required for booking and cancellation. The \`/api/ready\` endpoint reports whether the API is connected to MongoDB; it is not a substitute for backup and restore planning.

### Admin account provisioning

There is no public admin-registration endpoint. Set \`ADMIN_NAME\`, \`ADMIN_EMAIL\`, and \`ADMIN_PASSWORD\` privately in the command environment or root \`.env\`, then run:

\`\`\`powershell
npm run provision:admin -w server
\`\`\`

The command creates an administrator account and refuses to overwrite an existing account. Do not place admin credentials in source code or commit them.

## REST API

All successful resource responses use JSON and include \`success: true\`. Error responses use a safe message and do not expose internal stack traces. Protected routes in the currently deployed release use:

\`\`\`http
Authorization: Bearer <JWT>
\`\`\`

### Health

| Method | Route | Access | Behavior |
| --- | --- | --- | --- |
| GET | \`/api/health\` | Public | Process liveness |
| GET | \`/api/ready\` | Public | Returns 200 when Mongoose is connected, otherwise 503 |

### Authentication

| Method | Route | Access | Behavior |
| --- | --- | --- | --- |
| POST | \`/api/auth/register\` | Public | Creates a customer account; client-supplied roles are rejected |
| POST | \`/api/auth/login\` | Public | Verifies credentials and returns a safe user plus signed JWT |
| GET | \`/api/auth/me\` | Bearer token | Returns the current persisted user |

Registration requires a name, valid email, and password of 8–72 UTF-8 bytes. Duplicate email addresses return 409. Login uses a generic failure response for unknown email addresses and incorrect passwords. Password hashes are excluded from normal API responses.

### Events

| Method | Route | Access | Behavior |
| --- | --- | --- | --- |
| GET | \`/api/events\` | Public | Upcoming active events with pagination |
| GET | \`/api/events/search\` | Public | Search and combined filters |
| GET | \`/api/events/:id\` | Public | Active event details |
| POST | \`/api/events\` | Admin | Create an event |
| PUT | \`/api/events/:id\` | Admin | Update editable event fields |
| DELETE | \`/api/events/:id\` | Admin | Soft-archive an event |
| POST | \`/api/events/:id/add-seats\` | Admin | Atomically increase event capacity |

Events contain a unique normalized event code, name, description, venue, category, date, price, total seats, and available seats. Supported categories are \`concert\`, \`conference\`, \`sports\`, \`theatre\`, and \`other\`.

Listing and search default to page 1 and limit 10 (maximum 100). Search supports \`name\`, \`venue\`, \`category\`, \`startDate\`, \`endDate\`, \`minPrice\`, \`maxPrice\`, \`page\`, and \`limit\`. Filters use AND logic and exclude past or archived events. Search text is length-limited and regex metacharacters are escaped.

Archiving uses a \`deletedAt\` timestamp instead of physically deleting the event. General event updates cannot reset seat counts; the add-seats endpoint increments total and available capacity without restoring seats that have already been booked.

### Bookings

| Method | Route | Access | Behavior |
| --- | --- | --- | --- |
| POST | \`/api/events/:id/book\` | Authenticated | Book a positive number of tickets |
| GET | \`/api/bookings/me\` | Authenticated | List only the current user's bookings |
| POST | \`/api/bookings/:id/cancel\` | Booking owner | Cancel an eligible booking and restore seats |

Booking and cancellation use MongoDB transactions and conditional seat updates. The booking stores a price snapshot from booking time. Cancellation is rejected after the event starts, and a booking cannot be cancelled twice. Ownership checks prevent users from accessing another user's booking history or cancellation action.

See [docs/API_REFERENCE.md](docs/API_REFERENCE.md) for request details, validation rules, and response behavior.

## Testing and code quality

Run the root workspace commands:

\`\`\`powershell
npm test
npm run build
npm run lint
npm run typecheck
npm run format:check
npm audit --omit=dev
git diff --check
\`\`\`

Backend integration tests use MongoDB Atlas for persistence and transaction coverage. They create unique test records and clean up only records created by the current test; they do not drop the database or clear shared collections. The backend tests also use Supertest and require permission to bind ephemeral loopback ports.

### Recorded verification

The original final-acceptance report records 66/66 frontend tests and 131/131 backend tests against Atlas, with production builds, TypeScript, ESLint, Prettier, and dependency audit passing. Those are recorded baseline results, not a claim that the full suite was rerun against every later public commit.

The isolated production dark-mode correction passed its focused regression tests (3/3) before it was pushed. After the commit was pushed, Vercel reported the production deployment as \`READY\` for commit \`b6fe6c5\`.

A fresh full-suite run should be performed on the exact checkout being evaluated rather than inferring new counts from historical reports.

## UI and screenshots

The interface supports light, dark, and system theme preferences. The Featured Events panel uses a semantic theme-aware surface, so text and controls remain readable in dark mode while the light appearance is preserved. The dark-mode correction is covered by focused theme regression tests and is included in the live Vercel frontend.

The [screenshot index](screenshots/README.md) identifies curated historical screenshots for authentication, event discovery, event details, customer dashboard, bookings, and admin workflows. These are historical captures; they are not claimed as fresh browser evidence for the latest production release. Local-only diagnostics, synthetic-account captures, unverified references, and captures containing third-party photography are excluded from the public screenshot set.

## Release status and known limitations

This README describes the code currently present on the public \`master\` branch and the currently deployed application. Further security-hardening work is being developed separately and is **not yet included in this public release**.

Known limitations in the currently deployed release:

- The browser stores the signed JWT in \`localStorage\`; successful XSS could expose it.
- There is no server-side token/session revocation list before JWT expiry.
- Rate limiting uses process memory and does not coordinate across multiple API instances.
- The API's Helmet CSP applies to API responses; it does not set the document CSP for the separately hosted Vercel frontend.
- MongoDB transactions require transaction-capable Atlas infrastructure.
- Shutdown behavior is tested programmatically; signal delivery differs between Windows development and production containers.
- Event imagery uses category-based Unsplash assets because the event schema does not contain an event image field.
- Comprehensive current browser QA across desktop, tablet, mobile, accessibility, console/network output, and full end-to-end workflows has not been recorded for the current release.
- The Render free web service may spin down after inactivity, so its first request after an idle period can take longer.
- Operational production readiness also requires monitoring, alerting, backup/restore procedures, and a review of deployment network and secret policies.

### Security hardening in development — not yet released

A separate local change set is being prepared for a future release. It includes HttpOnly cookie authentication, MongoDB-backed revocable sessions, CSRF protection, Redis-backed rate limiting, and Vercel frontend CSP configuration. These changes have been tested locally but have not been pushed to the public \`master\` branch or verified against the live Vercel/Render deployment. Do not treat them as active production controls until a release containing those changes is deployed and browser-verified.

## Assessment transparency and AI usage

AI assistants were used for planning, architecture discussion, implementation assistance, debugging, test design, security review, and documentation. The developer reviewed generated suggestions against the repository and used tests and static checks to verify changes. AI assistance did not replace review of authorization, database behavior, test results, security limitations, or deployment outcomes.

The required complete, unedited AI conversation exports or official share links are not currently present in \`prompts/\`. The [prompts inventory](prompts/README.md) records this gap. Reconstructed or summarized transcripts are not represented as original exports; genuine exports must be added after review for credentials and personal information.

The repository's initial submission history was organized into current-date commits and does not independently demonstrate the chronological RED/GREEN/REFACTOR sequence of development. No earlier TDD chronology is claimed based solely on those commits. The standalone original assessment brief is not included in the repository, so compliance beyond the requirements recorded in the project documentation cannot be independently confirmed.

See [docs/ASSESSMENT_COMPLIANCE.md](docs/ASSESSMENT_COMPLIANCE.md) and [docs/FINAL_ACCEPTANCE_REPORT.md](docs/FINAL_ACCEPTANCE_REPORT.md) for assessment evidence and known submission gaps.

## Documentation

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
- [Screenshot index](screenshots/README.md)

## License

No license file is currently present. Public repository visibility does not grant an explicit reuse license. The project owner should select and add a license before granting reuse permissions.
