"use client";

import { failureMessage, LoadGate, type LoadState } from "../../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../../lib/api";
import { copy } from "../../../../lib/copy";
import { Button, Callout, DataTable, ErrorBanner, Field, PageHeader, Panel } from "../../../../components/ui";

type Approval = { id?: string; study_name?: string; status_code?: string };

export default function HealthResearchPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [items, setItems] = useState<Approval[]>([]);
  const [study, setStudy] = useState("");
  const [state, setState] = useState<LoadState>("ready");

  const create = async () => {
    if (!study.trim()) return;
    setError(null);
    setSuccess(null);
    const r = await fetchApi("/health/research/approvals", {
      method: "POST",
      body: JSON.stringify({ study_name: study.trim(), purpose: "research" }),
    });
    if (r.ok) {
      setSuccess("Approval request created.");
      setStudy("");
    } else setError(failureMessage(r));
  };
  const decide = async (id: string, decision: string) => {
    setError(null);
    setSuccess(null);
    const r = await fetchApi(`/health/research/approvals/${id}/decide`, {
      method: "POST",
      body: JSON.stringify({ decision }),
    });
    if (r.ok) setSuccess(`Decision ${decision} recorded.`);
    else setError(failureMessage(r));
  };

  return (
    <>
      <PageHeader
        title="Research governance (simulation)"
        description="Synthetic study applications, minimisation and disclosure review. Invented data only."
      />
      {error && <ErrorBanner message={error} />}
      {success && <Callout title="Done" tone="ok">{success}</Callout>}
      <Panel title="New study application">
        <Field id="study" label="Study name">
          <input id="study" value={study} onChange={(e) => setStudy(e.target.value)} />
        </Field>
        <Button onClick={create} disabled={!study.trim()}>
          Submit
        </Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <Panel title="Approvals">
          {items.length === 0 ? (
            <p>No approvals loaded. Submit a study application above.</p>
          ) : (
            <DataTable
              caption="Research approvals"
              columns={["ID", "Study", "Status", "Action"]}
              rows={items.map((a) => [
                a.id || "—",
                a.study_name || "—",
                a.status_code || "—",
                a.id ? (
                  <Button key="a" onClick={() => decide(String(a.id), "APPROVED")}>
                    Approve
                  </Button>
                ) : (
                  "—"
                ),
              ])}
            />
          )}
        </Panel>
      </LoadGate>
    </>
  );
}