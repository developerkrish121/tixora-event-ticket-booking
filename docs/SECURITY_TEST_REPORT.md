# Security test report

Date: 12 December 2026 (Asia/Calcutta)

## Environment

- Node.js/npm workspace on Windows.
- Real configured MongoDB Atlas `event_ticket_booking` database.
- Integration cleanup is restricted to IDs created by the current tests; no database or shared collection was dropped or cleared.
- Backend verification requires Atlas network access and permission to use ephemeral loopback ports for Supertest.

## Test coverage

- Authentication: invalid credentials, strict login/registration input, bcrypt behavior, role escalation, invalid/expired/tampered/alternate-algorithm JWTs, deleted users, user/admin authorization.
- Events: anonymous and customer mutation denial, strict field allow-lists, NoSQL-shaped query rejection, bounded search input, escaped regex search, pagination, archive behavior, and seat mutations.
- Bookings: positive integer quantity, capacity enforcement, server-owned price, owner isolation, post-start cancellation denial, repeat/concurrent cancellation, and concurrent oversell prevention.
- Infrastructure: exact-origin CORS, Helmet headers, request and authentication rate limits, malformed/oversized JSON, safe errors, query-redacted request logging, production environment validation, health/readiness separation, and graceful lifecycle.
- Client: protected routes, unauthorized token clearing, React text rendering, existing customer/admin flows, and production bundle inspection.

## RED / GREEN evidence

| Stage             | Command                                                    | Result                                                  |
| ----------------- | ---------------------------------------------------------- | ------------------------------------------------------- |
| RED               | `npm test --workspace server -- --run test/events.test.ts` | 53 passed, 1 failed: overlong search returned 200       |
| GREEN             | Same focused command after remediation                     | 54/54 passed in 13.05 s                                 |
| Complete frontend | `npm test --workspace client`                              | 59/59 passed in 22.79 s                                 |
| Complete backend  | `npm test --workspace server`                              | 131/131 passed in 51.53 s                               |
| Production builds | `npm run build`                                            | Client and server passed; client transformed 62 modules |
| Strict TypeScript | `npm run typecheck`                                        | Client and server passed                                |
| ESLint            | `npm run lint`                                             | Passed                                                  |
| Prettier          | `npm run format:check`                                     | Passed after formatting the changed files               |
| Dependency audit  | `npm audit`                                                | 0 vulnerabilities; 521 dependencies                     |

## Artifact and secret checks

- Client production build contains five output files and no source maps.
- No Atlas URI or private-key pattern was found outside the ignored local environment file.
- No `MONGODB_URI`, `JWT_SECRET`, or `ADMIN_PASSWORD` name was found in client build output.
- `.gitignore` excludes `.env*` while retaining `.env.example`.
- The repository's seven current-date organizational commits do not establish earlier secret history, so historical-secret assertions cannot be made beyond the reviewed files and new commit sequence.

## Blocked checks

Browser-level security testing was attempted using the prescribed Windows controller. Initialization failed before a browser opened, and failed again after a clean reset:

```text
failed to write kernel assets: The system cannot find the path specified. (os error 3)
```

No browser security result, console/network result, or screenshot is claimed.

## Limitations

- This is a focused application assessment, not proof of absence of vulnerabilities or a production infrastructure penetration test.
- No destructive load test, third-party attack, real payment, customer-account test, or secret exfiltration was performed.
- Deployment TLS, frontend CSP headers, managed secret storage, database network policy, monitoring, backups, and multi-instance rate-limit behavior were not independently verified.
- No coverage percentage is claimed because coverage instrumentation was not run.
