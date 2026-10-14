#!/usr/bin/env bash
# DigiNam PKI smoke: accredit → issue (reject without ACCREDITED) → ADVANCED sign → verify
set -euo pipefail

ORG="${ORG_ID:-a0000000-0000-4000-8000-000000000001}"
PKI="${PKI_URL:-http://127.0.0.1:3041}"
CERT="${CERT_URL:-http://127.0.0.1:3042}"
ESIG="${ESIG_URL:-http://127.0.0.1:3043}"
H=(-H "content-type: application/json" -H "x-org-id: ${ORG}")

for url in "$PKI/health" "$CERT/health" "$ESIG/health"; do
  if ! curl -sf "$url" >/dev/null; then
    echo "skip diginam smoke — ${url} not up"
    exit 0
  fi
done

echo "== DigiNam: issue without accreditation must fail =="
no_accred=$(curl -sf -X POST "$CERT/certificates" "${H[@]}" \
  -d '{"subject_name":"Smoke No Accred"}' || true)
echo "$no_accred" | grep -q 'csp_accreditation_id_required' \
  || { echo "FAIL expected csp_accreditation_id_required: $no_accred"; exit 1; }
echo "ok reject without accreditation"

echo "== DigiNam: apply + accredit CSP =="
apply=$(curl -sf -X POST "$PKI/accreditations" "${H[@]}" -d '{
  "applicant_name":"Smoke CSP Applicant",
  "accreditation_class":"PROVIDER",
  "product_or_service_name":"Smoke DigiNam CSP",
  "purpose":"sandbox smoke accreditation"
}')
accred_id=$(echo "$apply" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")
accredit=$(curl -sf -X POST "$PKI/accreditations/${accred_id}/accredit" "${H[@]}" -d '{}')
echo "$accredit" | grep -q ACCREDITED || { echo "FAIL accredit: $accredit"; exit 1; }
echo "ok accredited $accred_id"

echo "== DigiNam: issue certificate under ACCREDITED CSP =="
issued=$(curl -sf -X POST "$CERT/certificates" "${H[@]}" -d "{
  \"subject_name\":\"Smoke DigiNam Subject\",
  \"csp_accreditation_id\":\"${accred_id}\"
}")
serial=$(echo "$issued" | python3 -c "import sys,json; print(json.load(sys.stdin)['serial_number'])")
echo "$issued" | grep -q ISSUED || { echo "FAIL issue: $issued"; exit 1; }
echo "ok issued serial=$serial"

echo "== DigiNam: ADVANCED signature + verify =="
sig=$(curl -sf -X POST "$ESIG/signatures" "${H[@]}" -d "{
  \"signer_name\":\"Smoke Signer\",
  \"document_reference\":\"smoke://diginam/doc\",
  \"signature_level\":\"ADVANCED\",
  \"certificate_serial\":\"${serial}\"
}")
sig_id=$(echo "$sig" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")
verify=$(curl -sf -X POST "$ESIG/signatures/${sig_id}/verify" "${H[@]}" -d '{}')
echo "$verify" | grep -q VALID || { echo "FAIL verify: $verify"; exit 1; }
echo "ok ADVANCED signature verified ($sig_id)"

echo "== DigiNam: owner evidence-check endpoints (unbundle) =="
ev_sig=$(curl -sf "$ESIG/signatures/${sig_id}/evidence-check" "${H[@]}")
echo "$ev_sig" | grep -q '"ok": true\|"ok":true' || { echo "FAIL sig evidence-check: $ev_sig"; exit 1; }
ev_cert=$(curl -sf "$CERT/certificates/${serial}/evidence-check" "${H[@]}")
echo "$ev_cert" | grep -q '"ok": true\|"ok":true' || { echo "FAIL cert evidence-check: $ev_cert"; exit 1; }
echo "ok evidence-check endpoints"

echo "== DigiNam: unsuspend / lifecycle smoke =="
curl -sf -X POST "$PKI/accreditations/${accred_id}/suspend" "${H[@]}" \
  -d '{"reason":"smoke_suspend"}' | grep -q SUSPENDED_90_DAY
curl -sf -X POST "$PKI/accreditations/${accred_id}/unsuspend" "${H[@]}" \
  -d '{"reason":"smoke_unsuspend"}' | grep -q ACCREDITED
echo "ok suspend/unsuspend"

echo "diginam smoke passed"
