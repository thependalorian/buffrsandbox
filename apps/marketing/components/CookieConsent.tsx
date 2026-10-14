"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "buffr-cookie-consent";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (!stored) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  function choose(value: "accepted" | "declined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // localStorage unavailable — hide the banner for this session only.
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="cookie-banner" role="region" aria-live="polite" aria-label="Cookie consent">
      <p>
        We use essential cookies and aggregate analytics cookies. See our{" "}
        <a href="/privacy">privacy policy</a> for details.
      </p>
      <div className="cookie-banner-actions">
        <button type="button" onClick={() => choose("declined")}>
          Decline
        </button>
        <button type="button" className="cookie-accept" onClick={() => choose("accepted")}>
          Accept
        </button>
      </div>
    </div>
  );
}
