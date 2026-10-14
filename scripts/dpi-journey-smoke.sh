#!/usr/bin/env bash
# DPI stitched journey smoke: digital-id → consent share → DigiNam ADVANCED signature
set -euo pipefail

ORG="${ORG_ID:-a0000000-0000-4000-8000-000000000001}"
DID="${DIGITAL_ID_URL:-http://127.0.0.1:3047}"
CONSENT="${CONSENT_URL:-http://127.0.0.1:3048}"
PKI="${PKI_URL:-http://127.0.0.1:3041}"
CERT="${CERT_URL:-http://127.0.0.1:3042}"
ESIG="${ESIG_URL:-http://127.0.0.1:3043}"
H=(-H "content-type: application/json" -H "x-org-id: ${ORG}")

for url in "$DID/health" "$CONSENT/health" "$PKI/health" "$CERT/health" "$ESIG/health"; do
  if ! curl -sf "$url" >/dev/null; then
    echo "skip dpi journey smoke — ${url} not up"
    exit 0
  fi
done

echo "== DPI: digital-id verification =="
# Prefer a doc number that synthetically VERIFIES (last sha256 byte % 10 != 0)
ver=$(curl -sf -X POST "$DID/verifications" "${H[@]}" -d '{
  "applicant_ref":"dpi-smoke-applicant",
  "full_name":"DPI Smoke Applicant",
  "document_type":"NAMIBIAN_E_ID",
  "document_number":"DPI-SMOKE-784512",
  "method":"DOCUMENT"
}')
ver_id=$(echo "$ver" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")
ver_status=$(echo "$ver" | python3 -c "import sys,json; print(json.load(sys.stdin)['status'])")
echo "$ver" | grep -q '"status"' || { echo "FAIL verify: $ver"; exit 1; }
if [[ "$ver_status" != "VERIFIED" ]]; then
  echo "note: synthetic outcome was $ver_status — retrying alternate document number"
  ver=$(curl -sf -X POST "$DID/verifications" "${H[@]}" -d '{
    "applicant_ref":"dpi-smoke-applicant-2",
    "full_name":"DPI Smoke Applicant",
    "document_type":"NAMIBIAN_E_ID",
    "document_number":"DPI-SMOKE-111111",
    "method":"DOCUMENT"
  }')
  ver_id=$(echo "$ver" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")
  ver_status=$(echo "$ver" | python3 -c "import sys,json; print(json.load(sys.stdin)['status'])")
fi
[[ "$ver_status" == "VERIFIED" ]] || { echo "FAIL expected VERIFIED: $ver"; exit 1; }
echo "ok verification $ver_id"

echo "== DPI: consent request/grant/share (pulls digital-id) =="
creq=$(curl -sf -X POST "$CONSENT/consents" "${H[@]}" -d "{
  \"subject_ref\":\"${ver_id}\",
  \"grantee_org_id\":\"${ORG}\",
  \"scope_code\":\"ID_VERIFICATION_RESULT\",
  \"purpose\":\"dpi journey smoke\"
}")
cid=$(echo "$creq" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")
curl -sf -X POST "$CONSENT/consents/${cid}/grant" "${H[@]}" -d '{}' | grep -q GRANTED
share=$(curl -sf -X POST "$CONSENT/consents/${cid}/share" "${H[@]}" -d "{
  \"shared_resource_type\":\"ID_VERIFICATION_RESULT\",
  \"shared_resource_ref\":\"${ver_id}\"
}")
echo "$share" | grep -q shared_at || { echo "FAIL share: $share"; exit 1; }
echo "ok consent share under $cid"

echo "== DPI: DigiNam ADVANCED signature under ACCREDITED CSP =="
# Prefer existing ACCREDITED (seed CRAN-ROOT-CA-0001) else apply+accredit
accred_id=$(curl -sf "$PKI/accreditations" | python3 -c "
import sys,json
rows=json.load(sys.stdin).get('accreditations') or []
for r in rows:
  if r.get('status')=='ACCREDITED':
    print(r['id']); break
")
if [[ -z "$accred_id" ]]; then
  apply=$(curl -sf -X POST "$PKI/accreditations" "${H[@]}" -d '{
    "applicant_name":"DPI Journey CSP",
    "accreditation_class":"PROVIDER",
    "product_or_service_name":"DPI smoke",
    "purpose":"dpi journey smoke"
  }')
  accred_id=$(echo "$apply" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")
  curl -sf -X POST "$PKI/accreditations/${accred_id}/accredit" "${H[@]}" -d '{}' >/dev/null
fi
issued=$(curl -sf -X POST "$CERT/certificates" "${H[@]}" -d "{
  \"subject_name\":\"DPI Smoke Subject\",
  \"csp_accreditation_id\":\"${accred_id}\"
}")
serial=$(echo "$issued" | python3 -c "import sys,json; print(json.load(sys.stdin)['serial_number'])")
sig=$(curl -sf -X POST "$ESIG/signatures" "${H[@]}" -d "{
  \"signer_name\":\"DPI Smoke Signer\",
  \"document_reference\":\"dpi://smoke/${cid}\",
  \"signature_level\":\"ADVANCED\",
  \"certificate_serial\":\"${serial}\"
}")
sig_id=$(echo "$sig" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")
echo "ok DigiNam evidence electronic_signature_id=$sig_id certificate_serial=$serial"
echo "dpi journey smoke passed"
