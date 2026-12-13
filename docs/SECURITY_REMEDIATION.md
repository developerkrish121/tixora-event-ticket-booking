# Security remediation

Date: 12 December 2026 (Asia/Calcutta)

## SEC-001 — Unbounded public event-search text

- Severity: Low
- Root cause: `eventSearchSchema` accepted `name` and `venue` strings of unlimited length. Although regex metacharacters were escaped, oversized values could still produce unnecessary database work.
- RED evidence: The Atlas-backed API test sent a 201-character `name`; the endpoint returned HTTP 200 instead of 400.
- Fix: `name` is limited to 200 characters and `venue` to 300 characters, matching the event input boundaries.
- Files changed:
  - `server/src/validation/event.ts`
  - `server/test/events.test.ts`
- Regression test: The existing injection-shaped query test now also asserts HTTP 400 for a 201-character name and 301-character venue.
- GREEN evidence: Focused event suite passed 54/54; complete backend suite passed 131/131 against the configured Atlas database.

No dependency or API-contract change was required. No backend authorization, transaction, booking, authentication, or database cleanup behavior changed.

## Deliberately not migrated

- Bearer-token storage was not replaced with cookies because no authentication bypass or XSS execution path was demonstrated. Such a migration would change the authentication and CSRF architecture.
- Frontend CSP was not hardcoded into the Vite document because production API origins and hosting policy are deployment-specific. The production host should send the policy as an HTTP header.
- A distributed rate-limit store was not introduced because the repository represents a single-process application and no deployment store is configured.
