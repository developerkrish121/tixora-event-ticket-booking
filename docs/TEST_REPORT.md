# Test report

Date: 12 December 2026 (Asia/Calcutta)

## Strategy

- Server integration tests exercise Express through Supertest and use the real MongoDB Atlas database where persistence or transactions matter.
- Frontend component tests use Vitest, jsdom, and React Testing Library to exercise routes and user-visible behavior.
- Browser QA is required for desktop, tablet, and mobile. Earlier phases produced Chrome evidence, but the Phase 6.5 browser-control runtime failed before opening a window, so no new browser result is claimed.
- Security regression tests cover authentication, authorization, ownership, validation, headers, rate limiting, and injection-shaped input handling.

## Coverage areas

- Authentication: registration, login, hashing, JWT validation, expired/invalid tokens, session restoration, and admin provisioning.
- Events: creation, validation, search, combined filters, updates, archives, seat additions, and permissions.
- Bookings: quantity validation, price snapshot, insufficient capacity, concurrent updates, cancellation, restoration, ownership, and repeat-cancellation protection.
- Frontend: welcome flow, authentication forms, event discovery, featured deck, event details, booking history, dashboard, admin controls, empty/loading/error states, and reduced motion.
- Lifecycle: environment parsing, health/readiness, database connection, startup failures, HTTP shutdown, and database disconnection.

## Verified results

| Command                       | Result            | Notes                                                            |
| ----------------------------- | ----------------- | ---------------------------------------------------------------- |
| `npm test --workspace client` | 59/59 passed      | 11 files passed in 23.00 s                                       |
| `npm test --workspace server` | 131/131 passed    | 10 files passed in 50.83 s against the configured Atlas database |
| `npm run typecheck`           | Passed            | Client and server strict TypeScript                              |
| `npm run lint`                | Passed            | Repository ESLint configuration                                  |
| `npm run build`               | Passed            | Client Vite build and server TypeScript build                    |
| `npm run format:check`        | Passed            | Repository Prettier check                                        |
| `npm audit`                   | 0 vulnerabilities | Live registry audit completed                                    |

The backend suite initially timed out against Atlas and returned `EACCES` when Supertest attempted to use local ephemeral ports inside the managed command sandbox. The same unchanged connectivity paths worked outside that boundary. One real test defect was then exposed: a listing test assumed the shared application database contained no pre-existing active events. The test now records the existing baseline and continues to assert exact ordering, count, exclusions, and pagination while cleaning up only its own records. No backend application logic changed.

## Browser evidence

Historical Chrome evidence is stored in `screenshots/`, including `phase5-final-browser-qa.json` and responsive dashboard captures. It does not verify the current header, Phase 6.5 experience changes, security remediation, or final acceptance state.

During the final acceptance audit an alternate supported browser controller also failed before a browser window opened with `failed to write kernel assets: The system cannot find the path specified. (os error 3)`. Genuine local Chrome and Edge headless attempts in the preceding verification phase also exited without producing a render. Consequently, no current screenshots were captured and the mandatory desktop, tablet, mobile, accessibility, console, network, print, customer, and admin browser checklist remains blocked.

## Limitations

- Atlas-dependent tests require working DNS, network access, valid local credentials, and transaction-capable MongoDB infrastructure. Supertest also requires permission to use ephemeral loopback ports.
- Real-browser Phase 6.5 acceptance remains blocked until the browser-control runtime can initialize and the complete desktop, tablet, mobile, console, and network checklist can be executed.
- Tests do not constitute production deployment or penetration testing.
- Windows signal delivery cannot fully reproduce every production container/orchestrator shutdown condition.
- Rate limiting is process-local and multi-instance deployments require a shared store.
- CSP for separately hosted frontend HTML must be configured by the frontend host.
- No coverage percentage is claimed because coverage instrumentation was not run.
