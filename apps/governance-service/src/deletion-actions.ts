export interface DeletionAction {
  id: string;
  service: string;
  subject: string;
  target_tables: string[];
  action: string;
  status: 'stub' | 'implemented';
}

export const DELETION_ACTIONS: DeletionAction[] = [
  { id: 'DL-1', service: 'identity-service', subject: 'user', target_tables: ['users', 'sessions', 'organizations', 'access_grants'], action: 'DELETE /subjects/user/:id', status: 'stub' },
  { id: 'DL-2', service: 'synthetic-data-service', subject: 'party', target_tables: ['synthetic_parties', 'synthetic_accounts', 'synthetic_transactions'], action: 'DELETE /subjects/party/:id', status: 'implemented' },
  { id: 'DL-3', service: 'bank-simulator-service', subject: 'account', target_tables: ['accounts', 'transactions'], action: 'DELETE /subjects/account/:id', status: 'stub' },
  { id: 'DL-4', service: 'ledger-service', subject: 'ledger', target_tables: ['ledger_entries'], action: 'DELETE /subjects/ledger/:id', status: 'stub' },
  { id: 'DL-5', service: 'emoney-service', subject: 'wallet', target_tables: ['wallets', 'transfers'], action: 'DELETE /subjects/wallet/:id', status: 'stub' },
  { id: 'DL-6', service: 'card-service', subject: 'card', target_tables: ['cards', 'card_authorizations'], action: 'DELETE /subjects/card/:id', status: 'stub' },
  { id: 'DL-7', service: 'dispute-service', subject: 'dispute', target_tables: ['dispute_cases'], action: 'DELETE /subjects/dispute/:id', status: 'stub' },
  { id: 'DL-8', service: 'risk-service', subject: 'risk', target_tables: ['risk_alerts', 'risk_cases'], action: 'DELETE /subjects/risk/:id', status: 'stub' },
  { id: 'DL-9', service: 'consent-service', subject: 'consent', target_tables: ['consents', 'consent_scopes'], action: 'DELETE /subjects/consent/:id', status: 'stub' },
  { id: 'DL-10', service: 'digital-id-service', subject: 'digital-id', target_tables: ['digital_identities'], action: 'DELETE /subjects/digital-id/:id', status: 'stub' },
  { id: 'DL-11', service: 'workspace-service', subject: 'workspace', target_tables: ['workspaces', 'workspace_apps'], action: 'DELETE /subjects/workspace/:id', status: 'stub' },
  { id: 'DL-12', service: 'marketplace-service', subject: 'listing', target_tables: ['marketplace_listings', 'marketplace_orders'], action: 'DELETE /subjects/listing/:id', status: 'stub' },
  { id: 'DL-13', service: 'financial-intelligence-service', subject: 'fi', target_tables: ['fi_*'], action: 'DELETE /subjects/fi/:id', status: 'stub' },
  { id: 'DL-14', service: 'regulator-workflow-service', subject: 'application', target_tables: ['applications', 'decisions'], action: 'DELETE /subjects/application/:id', status: 'stub' },
  { id: 'DL-15', service: 'sandbox-lifecycle-service', subject: 'lifecycle', target_tables: ['lifecycle_*'], action: 'DELETE /subjects/lifecycle/:id', status: 'stub' },
  { id: 'DL-16', service: 'audit-service', subject: 'audit', target_tables: ['audit_events'], action: 'none (append-only; tombstone reference only)', status: 'stub' },
  { id: 'DL-17', service: 'observation-deck-service', subject: 'observation', target_tables: ['observation_views'], action: 'DELETE /subjects/observation/:id', status: 'stub' },
  { id: 'DL-18', service: 'channel-service', subject: 'channel', target_tables: ['channels'], action: 'DELETE /subjects/channel/:id', status: 'stub' },
  { id: 'DL-19', service: 'economics-service', subject: 'economics', target_tables: ['economics_*'], action: 'DELETE /subjects/economics/:id', status: 'stub' },
  { id: 'DL-20', service: 'infrastructure-service', subject: 'infrastructure', target_tables: ['infrastructure_*'], action: 'DELETE /subjects/infrastructure/:id', status: 'stub' },
];
