-- 0046_decouple_0007_cross_service_fks.sql
-- Drop cross-service FK constraints from the historical 0007_synthetic_core.sql bundle.
-- Columns remain as soft VARCHAR(36) references; ownership validated over HTTP at runtime.
-- KEEP transactions.account_id → bank_accounts (same owner: bank-simulator-service).
-- KEEP bank_account_status_log / transaction_status_log / namqr_transaction_status_log FKs
--   to their parent tables (same-owner companions from 0045).

ALTER TABLE bank_accounts
  DROP CONSTRAINT IF EXISTS bank_accounts_customer_id_fkey;

ALTER TABLE transactions
  DROP CONSTRAINT IF EXISTS transactions_merchant_id_fkey;

ALTER TABLE namqr_transactions
  DROP CONSTRAINT IF EXISTS namqr_transactions_account_id_fkey;
