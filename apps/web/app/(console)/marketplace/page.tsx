"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import Link from "next/link";
import {
  Button,
  Callout,
  DataTable,
  EmptyState,
  ErrorBanner,
  KpiGrid,
  Modal,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

type Listing = {
  id?: string;
  title?: string;
  slug?: string;
  status?: string;
  category?: string;
};

type Scorecard = {
  id?: string;
  listing_id?: string;
  status?: string;
  performance_score?: number;
  security_score?: number;
};

type Challenge = {
  id?: string;
  title?: string;
  status?: string;
  brief?: string;
};

type Invoice = {
  id?: string;
  amount?: number;
  currency_code?: string;
  status?: string;
};

type EvaluationInvite = {
  id?: string;
  listing_id?: string;
  vendor_org_id?: string;
  host_org_id?: string;
  workspace_id?: string | null;
  status?: string;
  invite_message?: string;
  decline_reason?: string;
  cancel_reason?: string;
};

export default function MarketplacePage() {
  const { fetchApi, role } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [scorecards, setScorecards] = useState<Scorecard[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [invoicesByListing, setInvoicesByListing] = useState<Record<string, Invoice[]>>({});
  const [invites, setInvites] = useState<EvaluationInvite[]>([]);
  const [inviteVendorOrgId, setInviteVendorOrgId] = useState("");
  const [cancelInviteId, setCancelInviteId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [declineInviteId, setDeclineInviteId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [challengeTitle, setChallengeTitle] = useState("");
  const [note, setNote] = useState<string | null>(null);
  // Journey dead-end fix (docs/DESIGN_SYSTEM.md Section 4.1's host-bank
  // journey, flagged 2026-09-09): "Test in Sandbox" provisions a real
  // workspace via workspace-service, but the UI only ever showed a text
  // note -- no way to actually reach the workspace it just created.
  const [lastWorkspaceId, setLastWorkspaceId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pendingPublish, setPendingPublish] = useState<string | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [l, s, c, ei] = await Promise.all([
      fetchApi("/marketplace/listings"),
      fetchApi("/marketplace/scorecards"),
      fetchApi("/marketplace/challenges"),
      fetchApi("/marketplace/evaluation-invites"),
    ]);
    if (!l.ok) {
      setError(l.error || copy.gatewayDown);
      setListings([]);
    } else {
      setError(null);
      const data = l.data as { listings?: Listing[] };
      const nextListings = Array.isArray(data.listings) ? data.listings : [];
      setListings(nextListings);
      const invoiceResults = await Promise.all(
        nextListings
          .filter((li) => li.id)
          .map((li) => fetchApi(`/marketplace/listings/${li.id}/invoices`)),
      );
      const nextInvoices: Record<string, Invoice[]> = {};
      nextListings.forEach((li, idx) => {
        const r = invoiceResults[idx];
        if (li.id && r?.ok) {
          const d = r.data as { invoices?: Invoice[] };
          nextInvoices[li.id] = Array.isArray(d.invoices) ? d.invoices : [];
        }
      });
      setInvoicesByListing(nextInvoices);
    }
    if (s.ok) {
      const sd = s.data as { scorecards?: Scorecard[] };
      setScorecards(Array.isArray(sd.scorecards) ? sd.scorecards : []);
    }
    if (c.ok) {
      const cd = c.data as { challenges?: Challenge[] };
      setChallenges(Array.isArray(cd.challenges) ? cd.challenges : []);
    }
    if (ei.ok) {
      const eid = ei.data as { invites?: EvaluationInvite[] };
      setInvites(Array.isArray(eid.invites) ? eid.invites : []);
    }
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function createListing() {
    setBusy("createListing");
    const r = await fetchApi("/marketplace/listings", {
      method: "POST",
      body: JSON.stringify({
        title: title || "Demo listing",
        slug: slug || `listing-${Date.now()}`,
        category: "open-banking",
      }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Create failed");
      return;
    }
    setNote("Listing created");
    setTitle("");
    setSlug("");
    load();
  }

  async function testInSandbox(id: string) {
    setBusy(`test-${id}`);
    const r = await fetchApi(`/marketplace/listings/${id}/test-in-sandbox`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Test-in-Sandbox failed");
      return;
    }
    const data = r.data as { workspace?: { id?: string } };
    setLastWorkspaceId(data.workspace?.id || null);
    setNote(`Test in Sandbox started for ${id}`);
  }

  async function transitionListing(id: string, status: string) {
    setBusy(`publish-${id}`);
    const r = await fetchApi(`/marketplace/listings/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Transition failed");
      return;
    }
    load();
  }

  async function confirmPublish() {
    if (!pendingPublish) return;
    const id = pendingPublish;
    setPendingPublish(null);
    await transitionListing(id, "PUBLISHED");
  }

  async function createScorecard() {
    const listingId = selectedListingId || listings[0]?.id;
    if (!listingId) {
      setError("Create a listing first");
      return;
    }
    setBusy("createScorecard");
    const r = await fetchApi("/marketplace/scorecards", {
      method: "POST",
      body: JSON.stringify({
        listing_id: listingId,
        performance_score: 0.8,
        security_score: 0.75,
        compliance_score: 0.7,
        cost_score: 0.6,
      }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Scorecard create failed");
      return;
    }
    setNote("Scorecard draft created");
    load();
  }

  async function requestInvoice(listingId: string) {
    setBusy(`invoice-${listingId}`);
    const r = await fetchApi(`/marketplace/listings/${listingId}/invoice`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Invoice request failed");
      return;
    }
    setNote("Invoice created");
    load();
  }

  async function markInvoicePaid(invoiceId: string) {
    setBusy(`pay-${invoiceId}`);
    const r = await fetchApi(`/marketplace/invoices/${invoiceId}/mark-paid`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Mark paid failed");
      return;
    }
    setNote("Invoice marked paid");
    load();
  }

  async function createInvite(listingId: string) {
    if (!inviteVendorOrgId) {
      setError("Vendor org id is required to invite");
      return;
    }
    setBusy("createInvite");
    const r = await fetchApi(`/marketplace/listings/${listingId}/evaluation-invites`, {
      method: "POST",
      body: JSON.stringify({ vendor_org_id: inviteVendorOrgId }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Invite failed");
      return;
    }
    setInviteVendorOrgId("");
    setNote("Evaluation invite sent");
    load();
  }

  async function acceptInvite(id: string) {
    setBusy(`accept-${id}`);
    const r = await fetchApi(`/marketplace/evaluation-invites/${id}/accept`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Accept failed");
      return;
    }
    setNote("Evaluation invite accepted. Workspace provisioning started.");
    load();
  }

  async function confirmDecline() {
    if (!declineInviteId || !declineReason) return;
    const id = declineInviteId;
    setBusy(`decline-${id}`);
    const r = await fetchApi(`/marketplace/evaluation-invites/${id}/decline`, {
      method: "POST",
      body: JSON.stringify({ reason: declineReason }),
    });
    setBusy(null);
    setDeclineInviteId(null);
    setDeclineReason("");
    if (!r.ok) {
      setError(r.error || "Decline failed");
      return;
    }
    load();
  }

  async function confirmCancel() {
    if (!cancelInviteId || !cancelReason) return;
    const id = cancelInviteId;
    setBusy(`cancel-${id}`);
    const r = await fetchApi(`/marketplace/evaluation-invites/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason: cancelReason }),
    });
    setBusy(null);
    setCancelInviteId(null);
    setCancelReason("");
    if (!r.ok) {
      setError(r.error || "Cancel failed");
      return;
    }
    load();
  }

  async function createChallenge() {
    setBusy("createChallenge");
    const r = await fetchApi("/marketplace/challenges", {
      method: "POST",
      body: JSON.stringify({
        title: challengeTitle || "Corporate challenge",
        brief: "Demo challenge brief",
      }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Challenge create failed");
      return;
    }
    setChallengeTitle("");
    load();
  }

  return (
    <>
      <PageHeader
        title="Marketplace"
        description="Vendor listings, scorecards, corporate challenges, and Test in Sandbox."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {note && lastWorkspaceId ? (
        <Callout title={note} tone="ok">
          <Link href="/workspaces">Open in Workspaces →</Link>
        </Callout>
      ) : note ? (
        <p className="muted">{note}</p>
      ) : null}

      <KpiGrid
        items={[
          {
            label: "Listings",
            value: listings.length,
            hint: "Catalogue size",
          },
          {
            label: "Scorecards",
            value: scorecards.length,
            hint: "Vendor evaluations",
          },
          {
            label: "Challenges",
            value: challenges.length,
            hint: "Open corporate challenges",
          },
        ]}
      />

      <Panel
        title="Create listing"
        description="Draft marketplace entries for discovery and Test in Sandbox."
      >
        <div className="form-row cols-2">
          <div className="field">
            <label htmlFor="lt">Title</label>
            <input
              id="lt"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ls">Slug</label>
            <input
              id="ls"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>
        </div>
        <Button onClick={createListing} disabled={busy === "createListing"}>
          {busy === "createListing" ? "Creating…" : "Publish draft"}
        </Button>
      </Panel>

      <div className="master-detail">
        <div className="master-detail-list">
          <Panel title="Listings" description="Vendor and open-banking discovery rows.">
            {listings.length === 0 ? (
              <EmptyState title="No listings" detail="Create one above." />
            ) : (
              <DataTable
                columns={["Title", "Slug", "Status", "Open"]}
                rows={listings.map((l) => [
                  l.title || "—",
                  l.slug || "—",
                  <StatusBadge key={l.id} status={l.status || "DRAFT"} />,
                  l.id ? (
                    <Button
                      key={`o-${l.id}`}
                      variant={selectedListingId === l.id ? "primary" : "ghost"}
                      onClick={() => setSelectedListingId(String(l.id))}
                    >
                      {selectedListingId === l.id ? "Selected" : "Open"}
                    </Button>
                  ) : (
                    "—"
                  ),
                ])}
              />
            )}
          </Panel>
        </div>

        <div className="master-detail-detail">
          {!selectedListingId ? (
            <Panel title="Listing detail">
              <EmptyState
                title="No listing selected"
                detail="Open a listing from the list to run Test in Sandbox, publish it, or score it."
              />
            </Panel>
          ) : (
            (() => {
              const listing = listings.find((l) => l.id === selectedListingId);
              const listingScorecards = scorecards.filter(
                (s) => s.listing_id === selectedListingId,
              );
              const listingInvoices = invoicesByListing[selectedListingId] || [];
              const hasClearedInvoice = listingInvoices.some(
                (inv) => inv.status === "PAID" || inv.status === "WAIVED",
              );
              const pendingInvoice = listingInvoices.find((inv) => inv.status === "PENDING");
              return (
                <Panel
                  title={listing?.title || selectedListingId}
                  description={`Slug: ${listing?.slug || "—"}`}
                >
                  {!hasClearedInvoice ? (
                    <Callout title="Publishing requires a paid or waived invoice" tone="warn">
                      Request an invoice below before publishing this listing.
                    </Callout>
                  ) : null}
                  <div className="page-header-actions" style={{ marginBottom: "1rem" }}>
                    <Button
                      variant="ghost"
                      onClick={() => testInSandbox(selectedListingId)}
                      disabled={busy === `test-${selectedListingId}`}
                    >
                      {busy === `test-${selectedListingId}` ? "Starting…" : "Test in Sandbox"}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setPendingPublish(selectedListingId)}
                      disabled={busy === `publish-${selectedListingId}` || !hasClearedInvoice}
                    >
                      {busy === `publish-${selectedListingId}` ? "Publishing…" : "Publish"}
                    </Button>
                    <Button
                      onClick={createScorecard}
                      disabled={busy === "createScorecard"}
                    >
                      {busy === "createScorecard" ? "Creating…" : "Create draft scorecard"}
                    </Button>
                  </div>

                  <Panel title="Listing invoice" description="Fee schedule from config. Shows the vendor's commitment, not a hardcoded price.">
                    {listingInvoices.length === 0 ? (
                      <div className="page-header-actions">
                        <Button
                          variant="ghost"
                          onClick={() => requestInvoice(selectedListingId)}
                          disabled={busy === `invoice-${selectedListingId}`}
                        >
                          {busy === `invoice-${selectedListingId}` ? "Requesting…" : "Request invoice"}
                        </Button>
                      </div>
                    ) : (
                      <DataTable
                        columns={["Amount", "Status", "Action"]}
                        rows={listingInvoices.map((inv) => [
                          `${inv.amount ?? "—"} ${inv.currency_code || ""}`,
                          <StatusBadge key={inv.id} status={inv.status || "PENDING"} />,
                          inv.id && inv.status === "PENDING" && role === "PLATFORM_ADMIN" ? (
                            <Button
                              key={`mp-${inv.id}`}
                              variant="ghost"
                              onClick={() => markInvoicePaid(String(inv.id))}
                              disabled={busy === `pay-${inv.id}`}
                            >
                              {busy === `pay-${inv.id}` ? "Marking…" : "Mark paid"}
                            </Button>
                          ) : (
                            "—"
                          ),
                        ])}
                      />
                    )}
                    {pendingInvoice ? (
                      <p className="muted">Pending invoice awaiting payment reconciliation.</p>
                    ) : null}
                  </Panel>
                  {listingScorecards.length === 0 ? (
                    <EmptyState title="No scorecards for this listing" />
                  ) : (
                    <DataTable
                      columns={["ID", "Perf", "Sec", "Status"]}
                      rows={listingScorecards.map((s) => [
                        s.id || "—",
                        String(s.performance_score ?? "—"),
                        String(s.security_score ?? "—"),
                        <StatusBadge key={s.id} status={s.status || "DRAFT"} />,
                      ])}
                    />
                  )}
                </Panel>
              );
            })()
          )}
        </div>
      </div>

      <Panel title="Corporate challenges" description="Challenges open to vendors on the marketplace.">
        <div className="field">
          <label htmlFor="ct">Title</label>
          <input
            id="ct"
            value={challengeTitle}
            onChange={(e) => setChallengeTitle(e.target.value)}
          />
        </div>
        <Button onClick={createChallenge} disabled={busy === "createChallenge"}>
          {busy === "createChallenge" ? "Creating…" : "Create challenge"}
        </Button>
        <div style={{ marginTop: "1rem" }}>
          {challenges.length === 0 ? (
            <EmptyState title="No challenges" />
          ) : (
            <DataTable
              columns={["Title", "Status", "Brief"]}
              rows={challenges.map((c) => [
                c.title || "—",
                <StatusBadge key={c.id} status={c.status || "OPEN"} />,
                (c.brief || "—").slice(0, 60),
              ])}
            />
          )}
        </div>
      </Panel>

      <Panel
        title="Evaluation invites"
        description="Vendor evaluations started by a host. The vendor can decline, and the host can cancel partway through."
      >
        {role === "HOST_OPS" && selectedListingId ? (
          <div className="form-row cols-2" style={{ marginBottom: "1rem" }}>
            <div className="field">
              <label htmlFor="vo">Vendor org id</label>
              <input
                id="vo"
                value={inviteVendorOrgId}
                onChange={(e) => setInviteVendorOrgId(e.target.value)}
              />
            </div>
            <Button
              onClick={() => createInvite(selectedListingId)}
              disabled={busy === "createInvite"}
            >
              {busy === "createInvite" ? "Inviting…" : "Invite vendor to evaluate"}
            </Button>
          </div>
        ) : null}
        {invites.length === 0 ? (
          <EmptyState title="No evaluation invites" />
        ) : (
          <DataTable
            columns={["Listing", "Vendor org", "Status", "Actions"]}
            rows={invites.map((inv) => [
              inv.listing_id || "—",
              inv.vendor_org_id || "—",
              <StatusBadge key={inv.id} status={inv.status || "INVITED"} />,
              <div key={`a-${inv.id}`} className="page-header-actions">
                {inv.status === "INVITED" && role === "VENDOR" ? (
                  <>
                    <Button
                      variant="ghost"
                      onClick={() => inv.id && acceptInvite(inv.id)}
                      disabled={busy === `accept-${inv.id}`}
                    >
                      {busy === `accept-${inv.id}` ? "Accepting…" : "Accept"}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => inv.id && setDeclineInviteId(inv.id)}
                    >
                      Decline
                    </Button>
                  </>
                ) : null}
                {(inv.status === "INVITED" || inv.status === "ACCEPTED") && role === "HOST_OPS" ? (
                  <Button
                    variant="ghost"
                    onClick={() => inv.id && setCancelInviteId(inv.id)}
                  >
                    Cancel
                  </Button>
                ) : null}
              </div>,
            ])}
          />
        )}
      </Panel>

      <Modal
        open={pendingPublish !== null}
        title="Publish listing"
        onClose={() => setPendingPublish(null)}
      >
        <p>
          This makes <strong>{pendingPublish}</strong> visible in the public
          marketplace catalogue. Publish it?
        </p>
        <div className="page-header-actions">
          <Button variant="ghost" onClick={() => setPendingPublish(null)}>
            Cancel
          </Button>
          <Button onClick={confirmPublish}>Publish listing</Button>
        </div>
      </Modal>

      <Modal
        open={declineInviteId !== null}
        title="Decline evaluation invite"
        onClose={() => {
          setDeclineInviteId(null);
          setDeclineReason("");
        }}
      >
        <div className="field">
          <label htmlFor="dr">Reason</label>
          <input id="dr" value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} />
        </div>
        <div className="page-header-actions">
          <Button
            variant="ghost"
            onClick={() => {
              setDeclineInviteId(null);
              setDeclineReason("");
            }}
          >
            Back
          </Button>
          <Button onClick={confirmDecline} disabled={!declineReason}>
            Decline invite
          </Button>
        </div>
      </Modal>

      <Modal
        open={cancelInviteId !== null}
        title="Cancel evaluation"
        onClose={() => {
          setCancelInviteId(null);
          setCancelReason("");
        }}
      >
        <div className="field">
          <label htmlFor="cr">Reason</label>
          <input id="cr" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
        </div>
        <div className="page-header-actions">
          <Button
            variant="ghost"
            onClick={() => {
              setCancelInviteId(null);
              setCancelReason("");
            }}
          >
            Back
          </Button>
          <Button onClick={confirmCancel} disabled={!cancelReason}>
            Cancel evaluation
          </Button>
        </div>
      </Modal>
    </>
  );
}
