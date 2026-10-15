-- 0114_retire_frozen_tables.sql
-- M5: retire the ten tables frozen by the M3 merges and their eight compatibility views. Every service reads and
-- writes the surviving tables (consent_records, rail_participants, synthetic_parties, access_grants and their logs);
-- the merge tests proved the rows were copied with the same ids before the freeze.
DROP VIEW IF EXISTS consent_requests_compat;
DROP VIEW IF EXISTS open_banking_consents_compat;
DROP VIEW IF EXISTS namclear_participants_compat;
DROP VIEW IF EXISTS niss_participants_compat;
DROP VIEW IF EXISTS ips_participants_compat;
DROP VIEW IF EXISTS sadc_rtgs_participants_compat;
DROP VIEW IF EXISTS synthetic_customers_compat;
DROP VIEW IF EXISTS break_glass_grant_compat;
DROP TABLE IF EXISTS open_banking_consent_status_log;
DROP TABLE IF EXISTS open_banking_consents;
DROP TABLE IF EXISTS consent_requests;
DROP TABLE IF EXISTS namclear_participants;
DROP TABLE IF EXISTS niss_participants;
DROP TABLE IF EXISTS ips_participants;
DROP TABLE IF EXISTS sadc_rtgs_participants;
DROP TABLE IF EXISTS synthetic_customers;
DROP TABLE IF EXISTS break_glass_grant_status_log;
DROP TABLE IF EXISTS break_glass_grant;
