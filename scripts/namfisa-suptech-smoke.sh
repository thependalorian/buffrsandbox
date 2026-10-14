#!/usr/bin/env bash
# NAMFISA / financial-intelligence SupTech smoke:
#   lifecycle Stage 1 gate -> NAMFISA rubric -> 24-month testing-agreement limit -> progress
#   reports (LATE, submit, accept) -> exit gate -> REGISTRATION_APPLICATION exit;
#   AML case -> ESCALATED -> STR draft -> review -> simulated submission; sanctions screening;
#   microlending conduct check; MoU implementation %; corpus lookup.
# Header-trust mode (local). Role enforcement on STR reads is covered by packages/auth tests.
set -euo pipefail

ORG="${ORG_ID:-a0000000-0000-4000-8000-000000000001}"
LC="${LIFECYCLE_URL:-http://127.0.0.1:3006}"
RISK="${RISK_URL:-http://127.0.0.1:3031}"
FI="${FI_URL:-http://127.0.0.1:3049}"
POLICY="${POLICY_URL:-http://127.0.0.1:3033}"
REGS="${REGULATORS_URL:-http://127.0.0.1:3003}"
RL="${REGLENS_URL:-http://127.0.0.1:3021}"
H=(-H "content-type: application/json" -H "x-org-id: ${ORG}")
j() { python3 -c "import sys,json; d=json.load(sys.stdin); print($1)"; }
fail() { echo "FAIL: $*"; exit 1; }

for url in "$LC/health" "$RISK/health" "$FI/health" "$POLICY/health" "$REGS/health" "$RL/health"; do
  curl -sf "$url" >/dev/null || { echo "skip namfisa-suptech smoke — ${url} not up"; exit 0; }
done

echo "== Stage 1: NAMFISA requirements gate SUBMITTED =="
app=$(curl -sf -X POST "$LC/applications" "${H[@]}" -d '{"title":"Smoke NAMFISA microlending test"}' | j "d['id']")
curl -sf -X POST "$LC/applications/$app/regulators" "${H[@]}" -d '{"regulator_code":"NAMFISA"}' >/dev/null
blocked=$(curl -sf -X POST "$LC/applications/$app/transition" "${H[@]}" -d '{"status":"SUBMITTED"}')
echo "$blocked" | grep -q application_requirements_incomplete || fail "expected requirements gate: $blocked"
reqs=$(curl -sf "$LC/applications/$app/requirements" "${H[@]}" | j "' '.join(d['missing_required'])")
for code in $reqs; do
  curl -sf -X POST "$LC/applications/$app/requirements" "${H[@]}" \
    -d "{\"requirement_code\":\"$code\",\"storage_uri\":\"smoke://$code\"}" >/dev/null
done
curl -sf "$LC/applications/$app/requirements" "${H[@]}" | j "d['complete']" | grep -q True || fail "requirements not complete"
curl -sf -X POST "$LC/applications/$app/transition" "${H[@]}" -d '{"status":"SUBMITTED"}' | grep -q SUBMITTED || fail "submit"
echo "ok Stage 1 gate ($(echo $reqs | wc -w | tr -d ' ') items)"

echo "== Stage 2: NAMFISA rubric (advisory) =="
elig=$(curl -sf -X POST "$LC/applications/$app/eligibility-check?regulator_code=NAMFISA" "${H[@]}" -d '{"scores":{
 "req_duration":80,"req_complexity":80,"req_liquidity":80,"req_reversibility":80,"req_consumer_profile":80,
 "elig_innovation":75,"elig_consumer_benefit":75,"elig_capacity_and_fee":90,"elig_legislative_limitation":85,
 "elig_consumer_numbers":80,"elig_regulator_insight":70}}')
echo "$elig" | j "d['regulator_code']" | grep -q NAMFISA || fail "NAMFISA rubric not used: $elig"
echo "$elig" | j "d['advisory_only']" | grep -q True || fail "advisory flag"
echo "ok NAMFISA rubric passed=$(echo "$elig" | j "d['passed']")"

echo "== Stage 2-3: selection and testing agreement limit =="
reg_id=$(curl -sf "$LC/applications/$app" "${H[@]}" | j "d['regulators'][0]['regulator_id']")
curl -sf -X POST "$LC/applications/$app/transition" "${H[@]}" -d '{"status":"UNDER_REVIEW"}' >/dev/null
curl -sf -X POST "$LC/applications/$app/regulators/$reg_id/review" "${H[@]}" -d '{"review_status":"APPROVED","reason":"smoke"}' >/dev/null
curl -sf -X POST "$LC/applications/$app/transition" "${H[@]}" -d '{"status":"SELECTED"}' | grep -q SELECTED || fail "select"
curl -sf -X POST "$LC/applications/$app/transition" "${H[@]}" -d '{"status":"AGREEMENT"}' >/dev/null
too_long=$(curl -sf -X POST "$LC/applications/$app/testing-agreement" "${H[@]}" \
  -d '{"starts_at":"2026-10-01","ends_at":"2028-11-01","consumer_cap":100}')
echo "$too_long" | grep -q testing_period_exceeds_regulator_maximum || fail "25-month period accepted: $too_long"
ok_ta=$(curl -sf -X POST "$LC/applications/$app/testing-agreement" "${H[@]}" \
  -d '{"starts_at":"2026-10-01","ends_at":"2028-10-01","consumer_cap":100,"total_value_cap":250000,"txn_volume_cap":2000,"disclosure_confirmed":true,"kpis":[{"code":"ON_TIME_SETTLEMENT","target":">=90%"}]}')
echo "$ok_ta" | grep -q SIGNED || fail "24-month agreement rejected: $ok_ta"
echo "ok 25 months rejected, 24 months signed"

echo "== Stages 4-6: progress reports =="
curl -sf -X POST "$LC/applications/$app/transition" "${H[@]}" -d '{"status":"TESTING"}' >/dev/null
late=$(curl -sf -X POST "$LC/applications/$app/progress-reports" "${H[@]}" -d '{"report_type_code":"PERIODIC","due_at":"2026-01-01T00:00:00Z"}' | j "d['id']")
curl -sf "$LC/applications/$app/progress-reports" "${H[@]}" | j "d['late_count']" | grep -q 1 || fail "report not marked LATE"
sections='{"KPI_PROGRESS":"x","MILESTONES_STATISTICS":"x","COMPLAINTS_MISCONDUCT":"none","PROPOSED_CHANGES":"none","EMERGING_RISKS":"none","RISKS_MATERIALISED":"none","MITIGATION_APPLIED":"n/a","CHALLENGES":"none","RESOLUTIONS":"n/a"}'
curl -sf -X POST "$LC/progress-reports/$late/submit" "${H[@]}" -d '{"sections":{"KPI_PROGRESS":"x"}}' | grep -q progress_report_sections_missing || fail "missing sections accepted"
curl -sf -X POST "$LC/progress-reports/$late/submit" "${H[@]}" -d "{\"sections\":$sections,\"complaints_count\":0}" | grep -q '"submitted_late":true' || fail "late submit"
curl -sf -X POST "$LC/progress-reports/$late/review" "${H[@]}" -d '{"status":"ACCEPTED"}' | grep -q ACCEPTED || fail "accept periodic"
curl -sf -X POST "$LC/applications/$app/transition" "${H[@]}" -d '{"status":"REPORTING"}' >/dev/null
curl -sf -X POST "$LC/applications/$app/transition" "${H[@]}" -d '{"status":"EXITED"}' | grep -q final_progress_report_not_accepted || fail "exit without final report"
final=$(curl -sf -X POST "$LC/applications/$app/progress-reports" "${H[@]}" -d '{"report_type_code":"FINAL","due_at":"2030-01-01T00:00:00Z"}' | j "d['id']")
curl -sf -X POST "$LC/progress-reports/$final/submit" "${H[@]}" -d "{\"sections\":$sections}" >/dev/null
curl -sf -X POST "$LC/progress-reports/$final/review" "${H[@]}" -d '{"status":"ACCEPTED"}' >/dev/null
curl -sf -X POST "$LC/applications/$app/exit-certificate" "${H[@]}" -d '{"onward_path":"REGISTRATION_APPLICATION"}' | grep -q DRAFT || fail "exit cert REGISTRATION_APPLICATION"
curl -sf -X POST "$LC/applications/$app/transition" "${H[@]}" -d '{"status":"EXITED"}' | grep -q EXITED || fail "exit after final report"
echo "ok LATE -> submitted -> accepted; exit gated on final report; REGISTRATION_APPLICATION path"

echo "== Financial intelligence: AML case -> STR draft -> review -> simulated submission =="
case_id=$(curl -sf -X POST "$RISK/alerts" "${H[@]}" -d '{"case_type_code":"AML","create_case":true,"account_id":"smoke-acct-001","rule_hits":["third_party_repayment"]}' | j "d['case_id']")
curl -sf -X POST "$RISK/cases/$case_id/str-draft" "${H[@]}" -d '{}' | grep -q case_must_be_escalated_aml || fail "STR from non-escalated case"
curl -sf -X POST "$RISK/cases/$case_id/transition" "${H[@]}" -d '{"status":"ESCALATED","reason":"smoke"}' >/dev/null
str=$(curl -sf -X POST "$RISK/cases/$case_id/str-draft" "${H[@]}" -d '{"ground_codes":["UNEXPLAINED_THIRD_PARTY_FUNDS"],"narrative":"Repayments from an account not in the member name."}')
str_id=$(echo "$str" | j "d['id']")
echo "$str" | grep -q '"subject_ref":"smoke-acct-001"' || fail "subject not taken from alert: $str"
curl -s -X POST "$FI/str-reports/$str_id/transition" "${H[@]}" -d '{"status":"SUBMITTED_SIMULATED"}' | grep -q invalid_transition || fail "skip-ahead transition allowed"
curl -sf -X POST "$FI/str-reports/$str_id/transition" "${H[@]}" -d '{"status":"READY"}' >/dev/null
curl -s -X POST "$FI/str-reports/$str_id/transition" "${H[@]}" -d '{"status":"HITL_APPROVED"}' | grep -q review_reason_required || fail "approval without reason"
curl -sf -X POST "$FI/str-reports/$str_id/transition" "${H[@]}" -d '{"status":"HITL_APPROVED","reason":"grounds verified"}' >/dev/null
sub=$(curl -sf -X POST "$FI/str-reports/$str_id/transition" "${H[@]}" -d '{"status":"SUBMITTED_SIMULATED"}')
echo "$sub" | grep -q 'SIM-STR-' || fail "simulated reference: $sub"
curl -sf "$FI/str-reports/$str_id/export" "${H[@]}" | grep -q 'to be confirmed against FIC reporting guidance' || fail "export note"
curl -sf -X POST "$RISK/cases/$case_id/transition" "${H[@]}" -d '{"status":"CLOSED","reason":"smoke"}' >/dev/null
curl -sf -X POST "$RISK/cases/$case_id/transition" "${H[@]}" -d '{"status":"OPEN"}' | grep -q invalid_transition || fail "closed case reopened"
echo "ok STR $str_id simulated; closed case cannot reopen"

echo "== Sanctions screening (synthetic list) =="
curl -sf -X POST "$FI/screenings" "${H[@]}" -d '{"subject_ref":"smoke-1","name":"Mr Sandbox Fixture Person Alpha"}' | grep -q POTENTIAL_MATCH || fail "fixture not matched"
curl -sf -X POST "$FI/screenings" "${H[@]}" -d '{"subject_ref":"smoke-2","name":"Jane Customer"}' | grep -q '"status":"CLEAR"' || fail "false match"
echo "ok potential match and clear"

echo "== Microlending conduct check =="
bad=$(curl -sf -X POST "$POLICY/microlending/product-checks" "${H[@]}" -d '{"principal":1000,"term_days":90,
 "finance_charges":{"interest":100,"fees":250},"penalty":{"monthly_rate":0.05,"max_months":4},
 "fee_when_no_transaction":true,"early_settlement_method":"FULL_CHARGES","cooling_off_business_days":2,"bureau_notice_business_days":20}')
echo "$bad" | j "d['decision_code']" | grep -q DENY || fail "non-compliant product allowed: $bad"
fails=$(echo "$bad" | j "len([r for r in d['results'] if r['outcome']=='FAIL'])")
[[ "$fails" -eq 6 ]] || fail "expected 6 FAILs, got $fails"
echo "ok DENY with $fails failed rules"

echo "== MoU implementation (CRAN KPI) and corpus =="
curl -sf "$REGS/mous/c0000001-0048-4000-8000-000000000002/implementation" "${H[@]}" | j "d['counted_total']" | grep -q 6 || fail "NAMFISA-CRAN commitments"
curl -sf "$RL/corpus/provisions?citation=GN-571-2018-p2a" "${H[@]}" | grep -q '30 percent of the principal debt' || fail "corpus citation"
echo "ok MoU implementation computed; corpus citation resolves"

echo "namfisa-suptech smoke PASSED"
