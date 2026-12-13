# Tixora security audit

Date: 12 December 2026 (Asia/Calcutta)

## Executive summary

This authorized assessment reviewed the React/Vite client, Express API, JWT authentication, Mongoose models, Atlas-backed transactions, validation, dependencies, build artifacts, and existing integration tests. All 30 requested categories were assessed: 21 were applicable and 9 were not applicable because the corresponding feature does not exist.

One low-severity vulnerability was confirmed and fixed: public event search accepted unbounded `name` and `venue` values before constructing escaped MongoDB regular-expression filters. No critical, high, or medium vulnerability was demonstrated. The result is not proof that the application is invulnerable; deployment controls and browser testing remain outside or blocked in this environment.

## Architecture and attack surface

- Public API: health, readiness, registration, login, event listing, search, and details.
- Authenticated customer API: current profile, booking creation, own booking history, and own booking cancellation.
- Admin API: event creation, update, archival, and seat additions.
- Browser boundary: React rendering, bearer-token storage, API requests, global search, and protected routes.
- Persistence boundary: one Atlas database, Mongoose validation, ownership filters, indexes, and booking/cancellation transactions.
- Operational boundary: environment validation, Helmet, exact-origin CORS, request limits, rate limits, safe errors, structured request logging, startup, and shutdown.

## Category results

|   # | Category                       | Status                                 | Evidence and conclusion                                                                                                                                                                                                                                                    |
| --: | ------------------------------ | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   1 | Broken Access Control          | Applicable — no finding                | Mutating event routes authenticate and authorize `admin`; booking routes authenticate; integration tests reject anonymous and customer access to admin operations.                                                                                                         |
|   2 | IDOR / BOLA                    | Applicable — no finding                | Booking listing filters by `request.user.id`; cancellation queries both booking ID and authenticated owner. Tests verify another customer cannot view or cancel records.                                                                                                   |
|   3 | Exposed API Keys               | Applicable — no finding                | Client build contains no server secret names, source maps, Atlas URI, or private-key pattern. `.env*` is ignored except `.env.example`. Seven current-date organizational commits exist, but no earlier history supports historical-secret conclusions.                    |
|   4 | Price Manipulation             | Applicable — no finding                | Booking price is read from the event inside the transaction and multiplied server-side. Strict request validation rejects client price, total, owner, and status fields.                                                                                                   |
|   5 | Negative Quantity Exploit      | Applicable — no finding                | Booking quantity must be a positive integer; the conditional seat decrement requires sufficient capacity. Tests cover zero, negative, fractional, excessive, and concurrent requests.                                                                                      |
|   6 | Fake Payment                   | Not Applicable                         | No payment provider, payment endpoint, webhook, or payment status exists.                                                                                                                                                                                                  |
|   7 | Coupon & Reward Abuse          | Not Applicable                         | No coupon, discount, reward, or credit feature exists.                                                                                                                                                                                                                     |
|   8 | Privilege Escalation           | Applicable — no finding                | Registration/login schemas are strict and exclude role; admin creation is an explicit CLI path. Authentication reloads the current role from MongoDB instead of trusting a token role claim.                                                                               |
|   9 | Authentication & OTP Bypass    | Applicable — no finding                | Login uses bcrypt and a generic invalid-credential response; protected routes verify a signed, unexpired token and current user. OTP is not implemented, so OTP-specific checks are not applicable.                                                                        |
|  10 | Prompt Injection               | Not Applicable                         | No AI, LLM, agent, prompt, or tool-calling feature exists.                                                                                                                                                                                                                 |
|  11 | Cross-Site Scripting           | Applicable — no finding                | React renders event/user strings as text; no `dangerouslySetInnerHTML`, raw HTML assignment, or script evaluation sink was found. API Helmet policy is restrictive. Frontend-host CSP remains a deployment responsibility.                                                 |
|  12 | Malicious File Upload          | Not Applicable                         | No file upload or user-controlled file storage exists.                                                                                                                                                                                                                     |
|  13 | Environment Variable Exposure  | Applicable — no finding                | Server configuration loads the root environment and validates required values. Vite consumes only `VITE_API_URL`; the built client did not contain server configuration names or source maps.                                                                              |
|  14 | SQL / NoSQL Injection          | Applicable — no finding                | Strict Zod schemas reject unknown keys and operator-shaped query objects. IDs are validated and converted to ObjectIds. Search regex metacharacters are escaped.                                                                                                           |
|  15 | JWT Vulnerabilities            | Applicable — no finding                | Tokens are signed and verified with pinned HS256, expiry and valid ObjectId subject claims. Wrong-secret, expired, malformed, incomplete, and alternate-algorithm tokens are rejected.                                                                                     |
|  16 | Rate Limit Bypass & DoS        | Applicable — fixed low finding         | Auth and general API rate limits, 100 KB JSON limit, pagination limits, bounded seat additions, and health-probe ordering exist. SEC-001 bounded previously unlimited public search text. Proxy trust is explicitly limited to 0–5 hops.                                   |
|  17 | Row-Level Security Bypass      | Not Applicable                         | MongoDB row-level security is not used. Application-level ownership enforcement is assessed under IDOR/BOLA.                                                                                                                                                               |
|  18 | Predictable Security Tokens    | Applicable — no finding                | JWT signatures depend on a production-validated secret; MongoDB IDs are resource identifiers, not credentials. No reset or verification tokens exist.                                                                                                                      |
|  19 | Cross-Site Request Forgery     | Applicable — no finding                | Authentication uses an explicit Authorization bearer header, not ambient cookies, so conventional cookie-CSRF is not exposed. Adding CSRF middleware would not address the actual token model.                                                                             |
|  20 | CORS Misconfiguration          | Applicable — no finding                | Only the configured exact origin receives CORS access; credentials are not enabled; methods and headers are allow-listed. Requests without an Origin remain available to non-browser clients.                                                                              |
|  21 | Server-Side Request Forgery    | Not Applicable                         | No API accepts a URL for server-side retrieval. Event images are fixed client constants.                                                                                                                                                                                   |
|  22 | Insecure Session Management    | Applicable — residual risk             | Tokens expire and are cleared on logout and authenticated 401 responses. `localStorage` increases impact if XSS occurs, and there is no server-side revocation; these are documented architectural risks, not a demonstrated bypass.                                       |
|  23 | OAuth / SSO Vulnerabilities    | Not Applicable                         | No OAuth or SSO integration exists.                                                                                                                                                                                                                                        |
|  24 | Prototype Pollution            | Applicable — no finding                | No recursive merge or unsafe assignment from request objects was found. Strict schemas replace request bodies with parsed allowed fields before controller use.                                                                                                            |
|  25 | Regular Expression DoS         | Applicable — fixed low finding         | Search input is escaped, preventing attacker-controlled regex syntax. SEC-001 adds length limits to bound otherwise avoidable database regex work.                                                                                                                         |
|  26 | WebSocket Hijacking            | Not Applicable                         | No WebSocket or Socket.IO server exists.                                                                                                                                                                                                                                   |
|  27 | Server-Side Template Injection | Not Applicable                         | Express returns JSON and does not compile server-side templates.                                                                                                                                                                                                           |
|  28 | Dependency Vulnerabilities     | Applicable — no finding                | `npm audit` reported 0 vulnerabilities across 521 dependencies. No dependency change was justified.                                                                                                                                                                        |
|  29 | Mass Assignment                | Applicable — no finding                | Strict create/update schemas allow only explicit fields. Controllers set role, owner, available seats, price snapshot, booking status, timestamps, and archival fields server-side.                                                                                        |
|  30 | Security Misconfiguration      | Applicable — residual deployment risks | Helmet, exact CORS, safe errors, redacted logging, environment validation, body limits, rate limits, and controlled lifecycle are present. Production frontend CSP, HTTPS, secret management, and distributed rate limiting must be supplied by deployment infrastructure. |

## Confirmed finding

### SEC-001 — Unbounded public event-search text

- Category: Rate Limit Bypass & DoS / Regular Expression DoS
- Severity: Low
- Component: `GET /api/events/search`
- Preconditions: Network access to the public search endpoint.
- Safe reproduction: Request a `name` longer than 200 characters or a `venue` longer than 300 characters.
- Actual result before remediation: HTTP 200 and a database regex query.
- Expected result: HTTP 400 before database work.
- Impact: Repeated oversized search values could create unnecessary parsing and database regex workload. Regex syntax injection was not possible because metacharacters were already escaped.
- Root cause: Search strings had minimum-length validation but no maximum length.
- Fix: Added model-aligned maximum lengths of 200 and 300 characters.
- Regression: Atlas-backed API assertions cover both boundaries alongside existing NoSQL operator-injection checks.
- Verification: Focused event suite 54/54 passed; complete server suite 131/131 passed.

## Severity breakdown

| Severity                      | Open | Fixed |
| ----------------------------- | ---: | ----: |
| Critical                      |    0 |     0 |
| High                          |    0 |     0 |
| Medium                        |    0 |     0 |
| Low                           |    0 |     1 |
| Informational / residual risk |    4 |     0 |

## Residual risks

- A successful XSS would expose the bearer token stored in `localStorage`; no XSS path was demonstrated.
- JWTs cannot be centrally revoked before expiry. Current-user lookup does invalidate deleted accounts and prevents stale role claims.
- Rate limiting is process-local and requires a shared store for multi-instance deployment.
- The frontend hosting layer must provide HTTPS and a restrictive CSP for the HTML application.
- Browser-level verification was blocked because the Windows browser controller failed before launch with a kernel-assets path error.
- The seven current-date organizational commits cannot prove that secrets were never exposed during earlier development.

## Assessment

The reviewed code is suitable for assessment use after remediation, with no demonstrated critical, high, or medium vulnerability. Production security sign-off remains conditional on deployment controls, secret rotation practices, a shared rate-limit store where horizontally scaled, and completing browser-level security verification in a working browser environment.
