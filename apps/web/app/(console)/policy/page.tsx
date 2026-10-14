"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  DataTable,
  ErrorBanner,
  Field,
  PageHeader,
  Panel,
} from "../../../components/ui";

// policy-service (docs/schema.md: policy_definitions, policy_evaluations) had
// no console route until this page. Table+action shape: the definitions
// catalogue is reference data (table), with one real action -- run a test
// evaluation against it, same "at least one primary action" rule as any
// reference/lookup table (docs/DESIGN_SYSTEM.md Section 5).

type PolicyDefinition = {
  id?: string;
  policy_name?: string;
  policy_version?: string;
  family_code?: string;
  status?: string;
};

type EvalResult = {
  id?: string;
  decision_code?: string;
  reason_codes?: string[];
};

type RuleResult = { rule: string; outcome: string; citation: string; reason: string };

type MicrolendingResult = {
  decision_code?: string;
  policy_version?: string;
  results?: RuleResult[];
  note?: string;
};

// Plain labels for rule codes; the reason text itself comes from policy-service.
const RULE_LABELS: Record<string, string> = {
  LOAN_AMOUNT: "Loan amount",
  TERM: "Repayment period",
  FINANCE_CHARGE_CAP: "Finance charge ceiling",
  PENALTY_INTEREST: "Penalty interest",
  NO_FEE_WITHOUT_TRANSACTION: "No fee without a loan",
  EARLY_SETTLEMENT: "Early settlement",
  COOLING_OFF: "Cooling-off",
  BUREAU_NOTICE: "Credit bureau notice",
};

const DEFAULT_TERMS = {
  principal: "1500",
  termDays: "60",
  interest: "150",
  fees: "49",
  penaltyRate: "0.05",
  penaltyMonths: "1",
  feeWithoutLoan: false,
  earlySettlement: "PRO_RATA",
  coolingOffDays: "7",
  bureauNoticeDays: "28",
  primeRate: "",
};

export default function PolicyPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [definitions, setDefinitions] = useState<PolicyDefinition[]>([]);
  const [subjectRef, setSubjectRef] = useState("sandbox-subject-001");
  const [amount, setAmount] = useState("1000");
  const [result, setResult] = useState<EvalResult | null>(null);
  const [terms, setTerms] = useState(DEFAULT_TERMS);
  const [mlResult, setMlResult] = useState<MicrolendingResult | null>(null);
  const [mlRunning, setMlRunning] = useState(false);

  const setTerm = (key: keyof typeof DEFAULT_TERMS) => (value: string | boolean) =>
    setTerms((prev) => ({ ...prev, [key]: value }));

  async function runMicrolendingCheck() {
    setMlRunning(true);
    const num = (v: string) => (v.trim() === "" ? undefined : Number(v));
    const r = await fetchApi("/policy/microlending/product-checks", {
      method: "POST",
      body: JSON.stringify({
        subject_ref: "console-microlending-check",
        principal: num(terms.principal),
        term_days: num(terms.termDays),
        finance_charges: { interest: num(terms.interest) ?? 0, fees: num(terms.fees) ?? 0 },
        penalty: { monthly_rate: num(terms.penaltyRate), max_months: num(terms.penaltyMonths) },
        fee_when_no_transaction: terms.feeWithoutLoan,
        early_settlement_method: terms.earlySettlement,
        cooling_off_business_days: num(terms.coolingOffDays),
        bureau_notice_business_days: num(terms.bureauNoticeDays),
        prime_rate: num(terms.primeRate),
      }),
    });
    setMlRunning(false);
    if (!r.ok) {
      setError(r.error || "Microlending check failed");
      setMlResult(null);
      return;
    }
    const data = r.data as MicrolendingResult & { error?: string };
    if (data.error) {
      setError(data.error.replace(/_/g, " "));
      setMlResult(null);
      return;
    }
    setError(null);
    setMlResult(data);
  }

  const load = useCallback(async () => {
    const r = await fetchApi("/policy/definitions");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setDefinitions([]);
      return;
    }
    setError(null);
    const data = r.data as { definitions?: PolicyDefinition[] };
    setDefinitions(Array.isArray(data.definitions) ? data.definitions : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function runEvaluation() {
    const r = await fetchApi("/policy/evaluations", {
      method: "POST",
      body: JSON.stringify({ subject_ref: subjectRef, amount: Number(amount) || undefined }),
    });
    if (!r.ok) {
      setError(r.error || "Evaluation failed");
      return;
    }
    setResult(r.data as EvalResult);
  }

  return (
    <>
      <PageHeader title={copy.nav.policy} description="Policy-as-code definitions and evaluations. PIS soft-calls this before presenting a quote." />
      {error ? <ErrorBanner message={error} /> : null}
      <DataTable
        columns={["Policy", "Version", "Family", "Status"]}
        rows={definitions.map((d) => [
          d.policy_name || "—",
          d.policy_version || "—",
          d.family_code || "—",
          d.status || "—",
        ])}
      />
      <Panel title="Run test evaluation" description="policy-service /evaluations">
        <Field id="subject-ref" label="Subject ref">
          <input id="subject-ref" value={subjectRef} onChange={(e) => setSubjectRef(e.target.value)} />
        </Field>
        <Field id="amount" label="Amount (NAD)">
          <input id="amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Button onClick={runEvaluation}>Evaluate</Button>
        {result ? (
          <Callout title={`Decision: ${result.decision_code || "—"}`} tone={result.decision_code === "DENY" ? "warn" : "ok"}>
            {(result.reason_codes || []).join(", ") || "No reason codes"}
          </Callout>
        ) : null}
      </Panel>
      <Panel title={copy.microlending.title} description={copy.microlending.help}>
        <div className="form-row cols-2">
          <Field id="ml-principal" label="Loan amount (NAD)">
            <input id="ml-principal" inputMode="decimal" value={terms.principal} onChange={(e) => setTerm("principal")(e.target.value)} />
          </Field>
          <Field id="ml-term" label="Days until final repayment">
            <input id="ml-term" inputMode="numeric" value={terms.termDays} onChange={(e) => setTerm("termDays")(e.target.value)} />
          </Field>
          <Field id="ml-interest" label="Interest (NAD)">
            <input id="ml-interest" inputMode="decimal" value={terms.interest} onChange={(e) => setTerm("interest")(e.target.value)} />
          </Field>
          <Field id="ml-fees" label="All other fees the borrower pays (NAD)">
            <input id="ml-fees" inputMode="decimal" value={terms.fees} onChange={(e) => setTerm("fees")(e.target.value)} />
          </Field>
          <Field id="ml-penalty-rate" label="Penalty interest per month (0.05 = 5%)">
            <input id="ml-penalty-rate" inputMode="decimal" value={terms.penaltyRate} onChange={(e) => setTerm("penaltyRate")(e.target.value)} />
          </Field>
          <Field id="ml-penalty-months" label="Penalty charged for up to (months)">
            <input id="ml-penalty-months" inputMode="numeric" value={terms.penaltyMonths} onChange={(e) => setTerm("penaltyMonths")(e.target.value)} />
          </Field>
          <Field id="ml-cooling" label="Cooling-off (business days)">
            <input id="ml-cooling" inputMode="numeric" value={terms.coolingOffDays} onChange={(e) => setTerm("coolingOffDays")(e.target.value)} />
          </Field>
          <Field id="ml-notice" label="Notice before bureau listing (business days)">
            <input id="ml-notice" inputMode="numeric" value={terms.bureauNoticeDays} onChange={(e) => setTerm("bureauNoticeDays")(e.target.value)} />
          </Field>
          <Field id="ml-early" label="Early settlement">
            <select id="ml-early" value={terms.earlySettlement} onChange={(e) => setTerm("earlySettlement")(e.target.value)}>
              <option value="PRO_RATA">Interest reduced pro rata</option>
              <option value="FULL_CHARGES">Full charges still due</option>
              <option value="PENALTY">Early settlement penalty</option>
            </select>
          </Field>
          <Field id="ml-prime" label="Prime rate, for terms over five months (0.1125 = 11.25%)">
            <input id="ml-prime" inputMode="decimal" value={terms.primeRate} onChange={(e) => setTerm("primeRate")(e.target.value)} />
          </Field>
        </div>
        <label className="muted" style={{ display: "flex", gap: "0.5rem", alignItems: "center", margin: "0.5rem 0 1rem" }}>
          <input type="checkbox" checked={terms.feeWithoutLoan} onChange={(e) => setTerm("feeWithoutLoan")(e.target.checked)} />
          Charges a fee in a month or case with no loan (application fee, membership fee with no spend)
        </label>
        <Button onClick={runMicrolendingCheck} disabled={mlRunning}>
          {mlRunning ? "Checking…" : "Run check"}
        </Button>
        {mlResult ? (
          <>
            <Callout
              title={`Result: ${mlResult.decision_code || "—"} (rule pack ${mlResult.policy_version || "—"})`}
              tone={mlResult.decision_code === "ALLOW" ? "ok" : "warn"}
            >
              {mlResult.decision_code === "DENY"
                ? "At least one rule failed. The reasons below say which terms to change."
                : mlResult.decision_code === "REVIEW"
                  ? "Some rules had missing inputs. Fill them in and run the check again."
                  : "Every rule passed on the terms entered."}
            </Callout>
            <DataTable
              columns={["Rule", "Outcome", "Citation", "Why"]}
              rows={(mlResult.results || []).map((r) => [
                RULE_LABELS[r.rule] || r.rule,
                r.outcome,
                r.citation || "—",
                r.reason,
              ])}
            />
          </>
        ) : null}
      </Panel>
    </>
  );
}
