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

type AppRow = {
  id?: string;
  title?: string;
  status?: string;
  track?: string;
};

export default function LifecyclePage() {
  const { fetchApi } = useApi();
  const [apps, setApps] = useState<AppRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [nextStatus, setNextStatus] = useState("SUBMITTED");
  const [message, setMessage] = useState<string | null>(null);
  const [regulatorCode, setRegulatorCode] = useState("BON");
  const [railCode, setRailCode] = useState("AIS");
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [activity, setActivity] = useState<unknown>(null);
  const [exitPack, setExitPack] = useState<unknown>(null);
  const [evidencePacks, setEvidencePacks] = useState<
    Array<{ id?: string; title?: string; status?: string; capability_code?: string }>
  >([]);

  const load = useCallback(async () => {
    const [appsR, evidR] = await Promise.all([
      fetchApi("/lifecycle/applications"),
      fetchApi("/lifecycle/evidence-packs"),
    ]);
    if (!appsR.ok) {
      setError(appsR.error || copy.gatewayDown);
      setApps([]);
      return;
    }
    setError(null);
    const data = appsR.data as { applications?: AppRow[] };
    setApps(Array.isArray(data.applications) ? data.applications : []);
    if (evidR.ok) {
      const e = evidR.data as {
        packs?: Array<{ id?: string; title?: string; status?: string; capability_code?: string }>;
      };
      setEvidencePacks(Array.isArray(e.packs) ? e.packs : []);
    }
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function loadDetail(id: string) {
    setSelected(id);
    const [app, act, pack] = await Promise.all([
      fetchApi(`/lifecycle/applications/${id}`),
      fetchApi(`/lifecycle/applications/${id}/activity-summary`),
      fetchApi(`/lifecycle/applications/${id}/exit-pack`),
    ]);
    setDetail(app.ok ? (app.data as Record<string, unknown>) : null);
    setActivity(act.ok ? act.data : null);
    setExitPack(pack.ok ? pack.data : null);
  }

  async function transition() {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/transition`, {
      method: "POST",
      body: JSON.stringify({ status: nextStatus, reason: "demo UI" }),
    });
    if (!r.ok) {
      setError(r.error || "Transition failed");
      return;
    }
    setMessage(`Transitioned ${selected} → ${nextStatus}`);
    load();
    loadDetail(selected);
  }

  async function exitCert() {
    if (!selected) return;
    const r = await fetchApi(
      `/lifecycle/applications/${selected}/exit-certificate`,
      {
        method: "POST",
        body: JSON.stringify({ onward_path: "PILOT" }),
      },
    );
    if (!r.ok) {
      setError(r.error || "Exit certificate failed");
      return;
    }
    setMessage(`Exit certificate issued for ${selected}`);
    loadDetail(selected);
  }

  async function createEvidencePack() {
    const r = await fetchApi("/lifecycle/evidence-packs", {
      method: "POST",
      body: JSON.stringify({
        title: `Sandbox pack ${new Date().toISOString().slice(0, 10)}`,
        capability_code: "NPS_FMI",
        nps_2030_theme_code: "TRUST_RESILIENCE",
        legal_basis_summary: "Sandbox human-review evidence. Never a licence",
        items: [
          {
            kind_code: "LEGAL_BASIS",
            title: "Payment System Determination 6 authorisation is outside sandbox auto-approve",
            body: "Exit / evidence packs do not grant PSO/PSP licence",
          },
        ],
      }),
    });
    if (!r.ok) {
      setError(r.error || "Evidence pack create failed");
      return;
    }
    setMessage("Evidence pack DRAFT created (human review required before APPROVED)");
    load();
  }

  async function assignRegulator() {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/regulators`, {
      method: "POST",
      body: JSON.stringify({ regulator_code: regulatorCode }),
    });
    if (!r.ok) {
      setError(r.error || "Assign regulator failed");
      return;
    }
    setMessage(`Assigned ${regulatorCode}`);
    loadDetail(selected);
  }

  async function attachRail() {
    if (!selected) return;
    const r = await fetchApi(
      `/lifecycle/applications/${selected}/rail-products`,
      {
        method: "POST",
        body: JSON.stringify({ rail_code: railCode }),
      },
    );
    if (!r.ok) {
      setError(r.error || "Attach rail failed");
      return;
    }
    setMessage(`Attached rail ${railCode}`);
    loadDetail(selected);
  }

  async function eligibility() {
    if (!selected) return;
    const r = await fetchApi(
      `/lifecycle/applications/${selected}/eligibility-check`,
      {
        method: "POST",
        body: JSON.stringify({
          scores: { risk: 0.8, readiness: 0.7, compliance: 0.75 },
        }),
      },
    );
    if (!r.ok) {
      setError(r.error || "Eligibility check failed");
      return;
    }
    setMessage(`Eligibility: ${JSON.stringify(r.data)}`);
  }

  async function testingAgreement() {
    if (!selected) return;
    const r = await fetchApi(
      `/lifecycle/applications/${selected}/testing-agreement`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    );
    if (!r.ok) {
      setError(r.error || "Testing agreement failed");
      return;
    }
    setMessage("Testing agreement recorded");
    loadDetail(selected);
  }

  async function logActivity() {
    if (!selected) return;
    const r = await fetchApi(`/lifecycle/applications/${selected}/activity`, {
      method: "POST",
      body: JSON.stringify({
        activity_type: "DEMO_NOTE",
        payload: { source: "web" },
      }),
    });
    if (!r.ok) {
      setError(r.error || "Activity log failed");
      return;
    }
    setMessage("Activity logged");
    loadDetail(selected);
  }

  return (
    <>
      <PageHeader
        title="Lifecycle"
        description="sandbox_applications through exit packs. Dual Bank of Namibia and NAMFISA review; Communications Regulatory Authority when rails apply."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {message ? <p className="muted">{message}</p> : null}

      <KpiGrid
        items={[
          {
            label: "Applications",
            value: apps.length,
            hint: "Lifecycle queue",
          },
          {
            label: "In testing",
            value: apps.filter((a) => /TEST/i.test(a.status || "")).length,
            hint: "Active governed tests",
          },
          {
            label: "Selected",
            value: selected ? "1" : "0",
            hint: "Action target",
          },
        ]}
      />

      <Panel
        title="Applications"
        description="Click Open to load regulators, activity, and exit pack."
      >
        {apps.length === 0 ? (
          <EmptyState
            title="No applications"
            detail="Create one under Apply, then refresh."
          />
        ) : (
          <DataTable
            columns={["ID", "Title", "Track", "Status", "Open"]}
            rows={apps.map((a) => [
              a.id || "—",
              a.title || "—",
              a.track || "—",
              <StatusBadge key={a.id} status={a.status || "UNKNOWN"} />,
              a.id ? (
                <Button
                  key={`o-${a.id}`}
                  variant="ghost"
                  onClick={() => loadDetail(String(a.id))}
                >
                  Open
                </Button>
              ) : (
                "—"
              ),
            ])}
          />
        )}
      </Panel>

      <Panel
        title="Actions"
        description="Transitions are append-only. Exit never auto-licences."
      >
        <div className="form-row cols-2">
          <div className="field">
            <label htmlFor="appId">Application id</label>
            <input
              id="appId"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              placeholder="paste id or Open a row"
            />
          </div>
          <div className="field">
            <label htmlFor="status">Next status</label>
            <select
              id="status"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            >
              {[
                "SUBMITTED",
                "UNDER_REVIEW",
                "SELECTED",
                "AGREEMENT",
                "TESTING",
                "REPORTING",
                "EXITED",
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="page-header-actions">
          <Button onClick={transition}>Transition status</Button>
          <Button variant="ghost" onClick={exitCert}>
            Issue exit certificate
          </Button>
          <Button variant="ghost" onClick={eligibility}>
            Eligibility check
          </Button>
          <Button variant="ghost" onClick={testingAgreement}>
            Testing agreement
          </Button>
          <Button variant="ghost" onClick={logActivity}>
            Log activity
          </Button>
        </div>
        <div className="form-row cols-2" style={{ marginTop: "1rem" }}>
          <div className="field">
            <label htmlFor="reg">Assign regulator</label>
            <select
              id="reg"
              value={regulatorCode}
              onChange={(e) => setRegulatorCode(e.target.value)}
            >
              {["BON", "NAMFISA", "CRAN"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rail">Attach rail</label>
            <input
              id="rail"
              value={railCode}
              onChange={(e) => setRailCode(e.target.value)}
            />
          </div>
        </div>
        <div className="page-header-actions">
          <Button variant="ghost" onClick={assignRegulator}>
            Assign regulator
          </Button>
          <Button variant="ghost" onClick={attachRail}>
            Attach rail product
          </Button>
        </div>
      </Panel>

      {selected ? (
        <Panel title="Detail" description={`Application ${selected}`}>
          <pre className="muted" style={{ whiteSpace: "pre-wrap", fontSize: "0.8rem" }}>
            {JSON.stringify({ detail, activity, exit_pack: exitPack }, null, 2)}
          </pre>
        </Panel>
      ) : null}

      <Panel
        title="Evidence packs (B10)"
        description="Human-review gate artefacts. APPROVED is never a Bank of Namibia, NAMFISA, or Communications Regulatory Authority licence"
      >
        <div className="page-header-actions" style={{ marginBottom: "0.75rem" }}>
          <Button onClick={createEvidencePack}>Create DRAFT pack</Button>
        </div>
        {evidencePacks.length === 0 ? (
          <EmptyState title="No evidence packs" detail="Create a DRAFT pack for financial market infrastructure release gate." />
        ) : (
          <DataTable
            columns={["ID", "Title", "Capability", "Status"]}
            rows={evidencePacks.map((p) => [
              p.id || "—",
              p.title || "—",
              p.capability_code || "—",
              <StatusBadge key={p.id} status={p.status || "UNKNOWN"} />,
            ])}
          />
        )}
      </Panel>
    </>
  );
}
