-- workspace-ingress-service is the authenticated way into workspace apps (editor, terminal, notebook). Like every service it carries
-- electronic data messages, so it joins the ELECTRONIC_RECORDS_AND_EVIDENCE basis beside workspace-service and egress-proxy-service.
-- Each app session it serves starts from a ticket issued by POST /workspaces/:id/app-session, a write that the evidence interceptor records.
-- Config only. Rollback: set "services" back to the list without workspace-ingress-service.
UPDATE type_definition SET metadata = metadata || '{"services":["audit-service","sandbox-lifecycle-service","regulator-workflow-service","observation-deck-service","reglens-service","policy-service","marketplace-service","workspace-service","egress-proxy-service","workspace-ingress-service","api-gateway"]}'::jsonb, updated_at = now() WHERE domain = 'electronic_transaction_basis' AND code = 'ELECTRONIC_RECORDS_AND_EVIDENCE';
