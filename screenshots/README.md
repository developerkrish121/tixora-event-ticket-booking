# Screenshot index

This directory preserves browser captures created during earlier implementation and QA phases. The table below identifies the curated public submission set. Additional original evidence remains available locally for traceability but is excluded from Git as described below.

These are historical captures. They do not verify the current compact header, Phase 6.5 experience changes, security remediation, or final acceptance build. The mandatory current browser pass was blocked because available browser controllers failed before rendering the application; no replacement images were fabricated.

| Area               | Desktop                                                  | Responsive                                             |
| ------------------ | -------------------------------------------------------- | ------------------------------------------------------ |
| Authentication     | `login-desktop.png`, `phase5-final-registration.png`     | `phase4-register-tablet.png`                           |
| Event discovery    | `phase4-events-desktop.png`, `events-error-state.png`    | `phase4-events-tablet.png`, `phase4-events-mobile.png` |
| Event details      | `event-details-desktop.png`, `phase4-event-booking.png`  | —                                                      |
| My bookings        | `phase5-final-my-bookings.png`, `phase4-my-bookings.png` | —                                                      |
| Customer dashboard | `dashboard-desktop-1440.png`                             | `dashboard-tablet-768.png`, `dashboard-mobile-390.png` |
| Admin events       | `phase5-final-admin.png`, `phase4-admin-events.png`      | —                                                      |
| Browser QA         | Described in `docs/TEST_REPORT.md`                       | Current final browser verification remains blocked     |

Raw browser-QA JSON files remain available locally for traceability but are excluded from public Git publication because they contain localhost URLs, synthetic account identifiers, event codes, and historical diagnostics that are not required to run or review the application.

The `reference-*` images remain local design references and are excluded from public Git publication unless their publication rights are confirmed. `dashboard-authenticated.png` and `phase4-login-mobile.png` are also kept locally but excluded because they visibly contain synthetic QA email addresses.

Historical homepage, welcome, deck, login-background, and registration-transition captures that visibly embed Unsplash-derived event photography are retained locally but excluded from public Git publication. This avoids assuming redistribution approval for captured third-party imagery. The application source still references the remote image URLs used at runtime.

No original evidence was deleted or altered.

No screenshot is presented as database-integration proof unless accompanied by corresponding test or browser evidence.
