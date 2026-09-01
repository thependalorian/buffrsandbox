"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  KpiGrid,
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

export default function MarketplacePage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [scorecards, setScorecards] = useState<Scorecard[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [challengeTitle, setChallengeTitle] = useState("");
  const [scoreListingId, setScoreListingId] = useState("");
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [l, s, c] = await Promise.all([
      fetchApi("/marketplace/listings"),
      fetchApi("/marketplace/scorecards"),
      fetchApi("/marketplace/challenges"),
    ]);
    if (!l.ok) {
      setError(l.error || copy.gatewayDown);
      setListings([]);
    } else {
      setError(null);
      const data = l.data as { listings?: Listing[] };
      setListings(Array.isArray(data.listings) ? data.listings : []);
    }
    if (s.ok) {
      const sd = s.data as { scorecards?: Scorecard[] };
      setScorecards(Array.isArray(sd.scorecards) ? sd.scorecards : []);
    }
    if (c.ok) {
      const cd = c.data as { challenges?: Challenge[] };
      setChallenges(Array.isArray(cd.challenges) ? cd.challenges : []);
    }
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function createListing() {
    const r = await fetchApi("/marketplace/listings", {
      method: "POST",
      body: JSON.stringify({
        title: title || "Demo listing",
        slug: slug || `listing-${Date.now()}`,
        category: "open-banking",
      }),
    });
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
    const r = await fetchApi(`/marketplace/listings/${id}/test-in-sandbox`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    if (!r.ok) {
      setError(r.error || "Test-in-Sandbox failed");
      return;
    }
    setNote(`Test in Sandbox started for ${id}`);
  }

  async function transitionListing(id: string, status: string) {
    const r = await fetchApi(`/marketplace/listings/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
    if (!r.ok) {
      setError(r.error || "Transition failed");
      return;
    }
    load();
  }

  async function createScorecard() {
    const listingId = scoreListingId || listings[0]?.id;
    if (!listingId) {
      setError("Create a listing first");
      return;
    }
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
    if (!r.ok) {
      setError(r.error || "Scorecard create failed");
      return;
    }
    setNote("Scorecard draft created");
    load();
  }

  async function createChallenge() {
    const r = await fetchApi("/marketplace/challenges", {
      method: "POST",
      body: JSON.stringify({
        title: challengeTitle || "Corporate challenge",
        brief: "Demo challenge brief",
      }),
    });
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
        description="marketplace_listings, vendor_scorecards, corporate_challenges, Test in Sandbox."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted">{note}</p> : null}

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
            hint: "vendor_scorecards",
          },
          {
            label: "Challenges",
            value: challenges.length,
            hint: "corporate_challenges",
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
        <Button onClick={createListing}>Publish draft</Button>
      </Panel>

      <Panel title="Listings" description="vendor and open-banking discovery rows">
        {listings.length === 0 ? (
          <EmptyState title="No listings" detail="Create one above." />
        ) : (
          <DataTable
            columns={["Title", "Slug", "Status", "Action"]}
            rows={listings.map((l) => [
              l.title || "—",
              l.slug || "—",
              <StatusBadge key={l.id} status={l.status || "DRAFT"} />,
              l.id ? (
                <div key={`t-${l.id}`} className="page-header-actions">
                  <Button
                    variant="ghost"
                    onClick={() => testInSandbox(String(l.id))}
                  >
                    Test in Sandbox
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      transitionListing(String(l.id), "PUBLISHED")
                    }
                  >
                    Publish
                  </Button>
                </div>
              ) : (
                "—"
              ),
            ])}
          />
        )}
      </Panel>

      <Panel title="Scorecards" description="vendor_scorecards">
        <div className="form-row cols-2">
          <div className="field">
            <label htmlFor="sl">Listing id</label>
            <input
              id="sl"
              value={scoreListingId}
              onChange={(e) => setScoreListingId(e.target.value)}
              placeholder="defaults to first listing"
            />
          </div>
        </div>
        <Button onClick={createScorecard}>Create draft scorecard</Button>
        <div style={{ marginTop: "1rem" }}>
          {scorecards.length === 0 ? (
            <EmptyState title="No scorecards" />
          ) : (
            <DataTable
              columns={["ID", "Listing", "Perf", "Sec", "Status"]}
              rows={scorecards.map((s) => [
                s.id || "—",
                s.listing_id || "—",
                String(s.performance_score ?? "—"),
                String(s.security_score ?? "—"),
                <StatusBadge key={s.id} status={s.status || "DRAFT"} />,
              ])}
            />
          )}
        </div>
      </Panel>

      <Panel title="Corporate challenges" description="corporate_challenges">
        <div className="field">
          <label htmlFor="ct">Title</label>
          <input
            id="ct"
            value={challengeTitle}
            onChange={(e) => setChallengeTitle(e.target.value)}
          />
        </div>
        <Button onClick={createChallenge}>Create challenge</Button>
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
    </>
  );
}
