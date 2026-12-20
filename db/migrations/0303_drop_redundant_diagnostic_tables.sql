-- Remove the unused diagnostic_* tables from 0300.
-- The health-data-service already uses the health_diagnostic_* tables (G-092).
-- These duplicate tables have no code references and no target-schema rows.
-- Rollback: re-run 0300_health_diagnostics.sql.

DROP TABLE IF EXISTS diagnostic_amendments;
DROP TABLE IF EXISTS diagnostic_critical_result_status_log;
DROP TABLE IF EXISTS diagnostic_critical_results;
DROP TABLE IF EXISTS diagnostic_report_status_log;
DROP TABLE IF EXISTS diagnostic_reports;
DROP TABLE IF EXISTS diagnostic_result_status_log;
DROP TABLE IF EXISTS diagnostic_results;
DROP TABLE IF EXISTS diagnostic_specimen_status_log;
DROP TABLE IF EXISTS diagnostic_specimens;
DROP TABLE IF EXISTS diagnostic_order_status_log;
DROP TABLE IF EXISTS diagnostic_orders;
