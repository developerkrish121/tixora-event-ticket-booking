import { useState } from "react";

const consentKey = "tixora_cookie_consent";
type Consent = "accepted" | "rejected";

export function CookieConsent() {
  const [visible, setVisible] = useState(
    () => localStorage.getItem(consentKey) === null,
  );

  function choose(value: Consent) {
    localStorage.setItem(consentKey, value);
    setVisible(false);
  }

  if (!visible)
    return (
      <button
        className="privacy-reopen"
        type="button"
        onClick={() => setVisible(true)}
      >
        Privacy settings
      </button>
    );

  return (
    <section
      className="cookie-banner"
      role="region"
      aria-label="Privacy choices"
    >
      <div>
        <strong>Your privacy choices</strong>
        <p>
          Tixora uses essential browser storage for sign-in, preferences, and
          consent. No analytics or advertising trackers are installed.
        </p>
      </div>
      <div className="cookie-actions">
        <button
          className="btn-secondary"
          type="button"
          onClick={() => choose("rejected")}
        >
          Reject non-essential
        </button>
        <button
          className="btn-primary"
          type="button"
          onClick={() => choose("accepted")}
        >
          Accept
        </button>
      </div>
    </section>
  );
}
