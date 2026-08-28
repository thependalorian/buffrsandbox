"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { APP_URL } from "../lib/urls";

export function ApplyFocusCard() {
  const titleId = useId();
  const [open, setOpen] = useState(true);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  if (!open) {
    return (
      <div className="section-block">
        <h2>Ready when you are</h2>
        <p>
          Applications are created in the product app. Assigned supervisors
          review independently. Buffr records and enforces the track your
          regulator assigns.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setOpen(true)}
        >
          Open apply steps
        </button>
      </div>
    );
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-card-header">
          <button
            ref={closeRef}
            type="button"
            className="modal-close"
            aria-label="Close"
            onClick={() => setOpen(false)}
          >
            Close
          </button>
          <h2 id={titleId}>Apply to Buffr Sandbox</h2>
        </div>
        <div className="modal-card-body">
          <p className="modal-lead">
            Continue in the product app. After you submit, assigned supervisors
            (Bank of Namibia and NAMFISA by default; Communications Regulatory
            Authority when rails require) review independently.
          </p>
          <ul className="prose-list">
            <li>Create a sandbox application and choose rails</li>
            <li>
              Regulators review — track is their assignment, not a Buffr score
            </li>
            <li>On selection: Testing Agreement, workspace, Deck visibility</li>
            <li>Exit pack with evidence for onward paths</li>
          </ul>
          <div className="hero-cta">
            <a className="btn btn-primary" href={`${APP_URL}/apply`}>
              Continue to app apply
            </a>
            <Link className="btn btn-ghost" href="/eligibility">
              Read eligibility
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
