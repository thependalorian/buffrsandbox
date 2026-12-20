import { hardenEdgeService, corsOptions, createTenantMiddleware, enforceBootGuard, roleViolation, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Param, Headers, Module, ForbiddenException } from '@nestjs/common';
import { averageDays, countByState } from './analytics-honesty.js';

const UPSTREAM_LIFECYCLE = process.env.UPSTREAM_LIFECYCLE || 'http://127.0.0.1:3006';
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';
const UPSTREAM_OIDC = process.env.UPSTREAM_OIDC || 'http://127.0.0.1:3004';
const UPSTREAM_MARKETPLACE = process.env.UPSTREAM_MARKETPLACE || 'http://127.0.0.1:3009';
const UPSTREAM_NAMCLEAR = process.env.UPSTREAM_NAMCLEAR || 'http://127.0.0.1:3026';
const UPSTREAM_NISS = process.env.UPSTREAM_NISS || 'http://127.0.0.1:3027';
const UPSTREAM_IPS = process.env.UPSTREAM_IPS || 'http://127.0.0.1:3029';
const UPSTREAM_SADC = process.env.UPSTREAM_SADC_RTGS || 'http://127.0.0.1:3028';
const UPSTREAM_CARD = process.env.UPSTREAM_CARD || 'http://127.0.0.1:3034';
const UPSTREAM_EMONEY = process.env.UPSTREAM_EMONEY || 'http://127.0.0.1:3035';
const UPSTREAM_CHANNEL = process.env.UPSTREAM_CHANNEL || 'http://127.0.0.1:3036';
const UPSTREAM_NPS_ROADMAP = process.env.UPSTREAM_NPS_ROADMAP || 'http://127.0.0.1:3037';
const UPSTREAM_ECONOMICS = process.env.UPSTREAM_ECONOMICS || 'http://127.0.0.1:3038';
const UPSTREAM_REGULATORS = process.env.UPSTREAM_REGULATORS || 'http://127.0.0.1:3003';
const UPSTREAM_NOTIFICATIONS = process.env.UPSTREAM_NOTIFICATIONS || 'http://127.0.0.1:3013';
const UPSTREAM_RISK = process.env.UPSTREAM_RISK || 'http://127.0.0.1:3031';
const UPSTREAM_FINANCIAL_INTELLIGENCE = process.env.UPSTREAM_FINANCIAL_INTELLIGENCE || 'http://127.0.0.1:3049';

/** G59 — push the case officer the moment a cap breach is actually observed,
 *  instead of leaving cap-breach detection pull-only. Best-effort. */
async function notifyBreach(orgId: string | undefined, applicationId: string, consumerCount: number, cap: number) {
  try {
    await serviceFetch(`${UPSTREAM_NOTIFICATIONS}/send`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': orgId || '' },
      body: JSON.stringify({
        channel: 'EMAIL',
        template: 'breach_alert',
        to: applicationId,
        payload: { application_id: applicationId, consumer_count: consumerCount, consumer_cap: cap },
      }),
    });
  } catch {
    // best-effort
  }
}

async function fetchJson(url: string, orgId?: string): Promise<any> {
  try {
    const r = await serviceFetch(url, { headers: orgId ? { 'x-org-id': orgId } : {} });
    return r.json();
  } catch (e: unknown) {
    return { error: 'upstream_unavailable', detail: e instanceof Error ? e.message : String(e) };
  }
}

/** The Deck is a supervisor and operator view. Innovators do not see it. */
const DECK_ROLES = ['REGULATOR', 'PLATFORM_ADMIN', 'BANK_OPS'];

function requireDeckRole(headers: Record<string, string | string[] | undefined>): void {
  const v = roleViolation(headers, DECK_ROLES);
  if (v) throw new ForbiddenException(v);
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'observation-deck-service', port: 3007 };
  }

  @Get('deck')
  async deck(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    const list = await fetchJson(`${UPSTREAM_LIFECYCLE}/applications`, orgId);
    const applications: Array<{ id: string; status: string }> = list.applications || [];
    const byStatus: Record<string, number> = {};
    for (const app of applications) {
      byStatus[app.status] = (byStatus[app.status] || 0) + 1;
    }
    const activeStatuses = ['SUBMITTED', 'UNDER_REVIEW', 'SELECTED', 'AGREEMENT', 'TESTING', 'REPORTING'];
    const activeTests = applications.filter((a) => activeStatuses.includes(a.status)).length;
    return {
      org_id: orgId || null,
      kpis: {
        total_applications: applications.length,
        active_tests: activeTests,
        by_status: byStatus,
      },
      applications,
    };
  }

  /** Per-cohort KPIs from the lifecycle service: statuses, active tests, testing time against the cohort limit, report status. */
  @Get('deck/cohort-kpis')
  async deckCohortKpis(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    return fetchJson(`${UPSTREAM_LIFECYCLE}/cohort-kpis`, orgId);
  }

  @Get('applications')
  async applications(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    const list = await fetchJson(`${UPSTREAM_LIFECYCLE}/applications`, orgId);
    const applications: Array<{ id: string }> = list.applications || [];
    const detailed = await Promise.all(
      applications.map(async (app) => {
        const detail = await fetchJson(`${UPSTREAM_LIFECYCLE}/applications/${app.id}`, orgId);
        return {
          id: detail.id,
          title: detail.title,
          status: detail.status,
          track: detail.track,
          regulators: detail.regulators || [],
        };
      }),
    );
    return { applications: detailed };
  }

  /** Live technical telemetry — closes docs/PRD.md's "shows regulatory state, not
   *  live technical telemetry" gap. Fans out to bank-simulator-service and
   *  oidc-service (each owns and filters its own api_request_traces rows)
   *  rather than this service reading that table directly. */
  @Get('deck/telemetry')
  async deckTelemetry(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    const [bank, ob, market] = await Promise.all([
      fetchJson(`${UPSTREAM_BANK}/telemetry?limit=50`, orgId),
      fetchJson(`${UPSTREAM_OIDC}/telemetry?limit=50`, orgId),
      fetchJson(`${UPSTREAM_MARKETPLACE}/telemetry?limit=50`, orgId),
    ]);
    const traces = [
      ...(bank.traces || []).map((t: Record<string, unknown>) => ({ ...t, service: 'bank-simulator-service' })),
      ...(ob.traces || []).map((t: Record<string, unknown>) => ({ ...t, service: 'oidc-service' })),
      ...(market.traces || []).map((t: Record<string, unknown>) => ({ ...t, service: 'marketplace-service' })),
    ].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return { org_id: orgId || null, traces, marketplace_summary: market.summary || [] };
  }

  /** FMI + rail health fan-out — HTTP only; no shared SQL across owners. */
  @Get('deck/nps')
  async deckNps(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    const [namclear, niss, ips, sadc, card, emoney, channel, npsRoadmap, economics, fmi] = await Promise.all([
      fetchJson(`${UPSTREAM_NAMCLEAR}/health`, orgId),
      fetchJson(`${UPSTREAM_NISS}/health`, orgId),
      fetchJson(`${UPSTREAM_IPS}/health`, orgId),
      fetchJson(`${UPSTREAM_SADC}/health`, orgId),
      fetchJson(`${UPSTREAM_CARD}/health`, orgId),
      fetchJson(`${UPSTREAM_EMONEY}/health`, orgId),
      fetchJson(`${UPSTREAM_CHANNEL}/health`, orgId),
      fetchJson(`${UPSTREAM_NPS_ROADMAP}/health`, orgId),
      fetchJson(`${UPSTREAM_ECONOMICS}/health`, orgId),
      fetchJson(`${UPSTREAM_REGULATORS}/fmi/compliance-summary`, orgId),
    ]);
    const [accounts, cycles, roadmap] = await Promise.all([
      fetchJson(`${UPSTREAM_NISS}/accounts`, orgId),
      fetchJson(`${UPSTREAM_NAMCLEAR}/cycles`, orgId),
      fetchJson(`${UPSTREAM_SADC}/roadmap`, orgId),
    ]);
    return {
      org_id: orgId || null,
      services: {
        namclear,
        niss,
        ips,
        sadc,
        card,
        emoney,
        channel,
        nps_roadmap: npsRoadmap,
        economics,
      },
      settlement_accounts: accounts.accounts || accounts,
      ach_cycles: cycles.cycles || [],
      sadc_roadmap: roadmap,
      fmi_compliance: fmi,
      note: 'Sandbox FMI fan-out; not live BoN/Namclear/IPS operator',
    };
  }

  /** Cross-cohort analytics view (docs/PRD.md gap #8): fans out to
   *  sandbox-lifecycle-service exit certificates — no shared SQL. */
  @Get('deck/leaderboard')
  async deckLeaderboard(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    const certResp = await fetchJson(`${UPSTREAM_LIFECYCLE}/exit-certificates`, orgId);
    const certificates: Array<{
      status: string;
      onward_path: string | null;
      issued_at: string | null;
      created_at: string;
      application_created_at: string;
    }> = certResp.certificates || [];

    const byStatus = countByState(certificates);
    const byOnwardPath: Record<string, number> = {};
    for (const c of certificates) {
      if (c.onward_path) byOnwardPath[c.onward_path] = (byOnwardPath[c.onward_path] || 0) + 1;
    }
    const avgTimeToExitDays = averageDays(
      certificates.map((c) => ({
        start: c.status === 'ISSUED' ? c.application_created_at : null,
        end: c.status === 'ISSUED' ? c.issued_at : null,
      })),
    );

    return {
      org_id: orgId || null,
      sandbox_exits: {
        total: certificates.length,
        by_status: byStatus,
        by_onward_path: byOnwardPath,
        avg_time_to_exit_days: avgTimeToExitDays,
      },
      missing_measure_policy: 'Absent dates yield null, never zero',
      note: 'Regulator-gated cross-cohort view. Sandbox exit evidence, never a licensing signal.',
    };
  }

  /** Market activity dashboard: fan-out to bank, IPS, NAMCLEAR and marketplace. HTTP only. */
  @Get('deck/market-activity')
  async deckMarketActivity(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    const [bank, ips, namclear, marketplace] = await Promise.all([
      fetchJson(`${UPSTREAM_BANK}/stats`, orgId),
      fetchJson(`${UPSTREAM_IPS}/compliance/summary`, orgId),
      fetchJson(`${UPSTREAM_NAMCLEAR}/cycles`, orgId),
      fetchJson(`${UPSTREAM_MARKETPLACE}/telemetry?limit=5`, orgId),
    ]);
    return {
      org_id: orgId || null,
      market_activity: {
        bank,
        ips_compliance: ips,
        ach_cycles: (namclear.cycles || namclear) ?? [],
        marketplace_summary: marketplace.summary || [],
      },
      note: 'Sandbox aggregates. Not live market data.',
    };
  }

  /** Risk assessment dashboard: fan-out to risk and financial intelligence services. HTTP only. */
  @Get('deck/risk-assessment')
  async deckRiskAssessment(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    const [cases, caseStatuses, screenings, strReports] = await Promise.all([
      fetchJson(`${UPSTREAM_RISK}/cases`, orgId),
      fetchJson(`${UPSTREAM_RISK}/case-statuses`, orgId),
      fetchJson(`${UPSTREAM_FINANCIAL_INTELLIGENCE}/screenings`, orgId),
      fetchJson(`${UPSTREAM_FINANCIAL_INTELLIGENCE}/str-reports`, orgId),
    ]);
    return {
      org_id: orgId || null,
      risk_assessment: {
        cases: cases.cases || cases,
        case_statuses: caseStatuses,
        sanctions_screenings: screenings.screenings || screenings,
        str_reports: strReports.str_reports || strReports,
      },
      note: 'Sandbox risk view. No filing with the FIC occurs.',
    };
  }

  /** Operational activity dashboard: health fan-out across core services. HTTP only. */
  @Get('deck/operational-activity')
  async deckOperationalActivity(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    const targets = [
      'identity', 'bank', 'ledger', 'risk', 'synthetic', 'workspaces', 'lifecycle', 'audit', 'notifications',
    ];
    const results = await Promise.all(
      targets.map(async (name) => {
        const urlMap: Record<string, string> = {
          identity: process.env.UPSTREAM_IDENTITY || 'http://127.0.0.1:3001',
          bank: process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005',
          ledger: process.env.UPSTREAM_LEDGER || 'http://127.0.0.1:3030',
          risk: process.env.UPSTREAM_RISK || 'http://127.0.0.1:3031',
          synthetic: process.env.UPSTREAM_SYNTHETIC || 'http://127.0.0.1:3008',
          workspaces: process.env.UPSTREAM_WORKSPACES || 'http://127.0.0.1:3010',
          lifecycle: process.env.UPSTREAM_LIFECYCLE || 'http://127.0.0.1:3006',
          audit: process.env.UPSTREAM_AUDIT || 'http://127.0.0.1:3012',
          notifications: process.env.UPSTREAM_NOTIFICATIONS || 'http://127.0.0.1:3013',
        };
        const h = await fetchJson(`${urlMap[name]}/health`, orgId);
        return { service: name, health: h };
      }),
    );
    return {
      org_id: orgId || null,
      operational_activity: results,
      note: 'Sandbox service health fan-out. Not production SLA data.',
    };
  }

  @Get('applications/:id/breach-status')
  async breachStatus(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    requireDeckRole(headers);
    const [detail, summary] = await Promise.all([
      fetchJson(`${UPSTREAM_LIFECYCLE}/applications/${id}`, orgId),
      fetchJson(`${UPSTREAM_LIFECYCLE}/applications/${id}/activity-summary`, orgId),
    ]);
    if (detail.error) {
      return detail;
    }
    const ta = detail.testing_agreement || {};
    const cap = ta.consumer_cap ?? null;
    const consumerCount = summary.consumer_count ?? 0;
    const valueCap = ta.total_value_cap != null ? Number(ta.total_value_cap) : null;
    const volumeCap = ta.txn_volume_cap != null ? Number(ta.txn_volume_cap) : null;
    const txnValue = Number(summary.txn_value ?? 0);
    const txnCount = Number(summary.txn_count ?? 0);
    // Testing-agreement safeguards (NAMFISA Guidance Note Stage 3): consumer, value and volume caps.
    const breaches = [
      cap != null && consumerCount > cap ? 'CONSUMER_CAP' : null,
      valueCap != null && txnValue > valueCap ? 'TOTAL_VALUE_CAP' : null,
      volumeCap != null && txnCount > volumeCap ? 'TXN_VOLUME_CAP' : null,
    ].filter((b): b is string => b !== null);
    const breached = breaches.length > 0;
    if (breached) {
      await notifyBreach(orgId, id, consumerCount, cap ?? 0);
    }
    return {
      application_id: id,
      consumer_cap: cap,
      consumer_count: consumerCount,
      total_value_cap: valueCap,
      txn_value: txnValue,
      txn_volume_cap: volumeCap,
      txn_count: txnCount,
      breaches,
      breached,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('observation-deck-service');

async function bootstrap() {
  enforceBootGuard('observation-deck-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenEdgeService(app);
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  const port = Number(process.env.PORT) || 3007;
  await app.listen(port, '0.0.0.0');
  logger.info('listening', { port: port });
}
bootstrap();
