import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Param, Headers, Module } from '@nestjs/common';

const UPSTREAM_LIFECYCLE = process.env.UPSTREAM_LIFECYCLE || 'http://127.0.0.1:3006';
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';
const UPSTREAM_OB = process.env.UPSTREAM_OB || 'http://127.0.0.1:3004';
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

async function fetchJson(url: string, orgId?: string): Promise<any> {
  try {
    const r = await fetch(url, { headers: orgId ? { 'x-org-id': orgId } : {} });
    return r.json();
  } catch (e: unknown) {
    return { error: 'upstream_unavailable', detail: e instanceof Error ? e.message : String(e) };
  }
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'observation-deck-service', port: 3007 };
  }

  @Get('deck')
  async deck(@Headers('x-org-id') orgId?: string) {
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

  @Get('applications')
  async applications(@Headers('x-org-id') orgId?: string) {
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

  /** Live technical telemetry — closes docs/prd.md's "shows regulatory state, not
   *  live technical telemetry" gap. Fans out to bank-simulator-service and
   *  open-banking-service (each owns and filters its own api_request_traces rows)
   *  rather than this service reading that table directly. */
  @Get('deck/telemetry')
  async deckTelemetry(@Headers('x-org-id') orgId?: string) {
    const [bank, ob] = await Promise.all([
      fetchJson(`${UPSTREAM_BANK}/telemetry?limit=50`, orgId),
      fetchJson(`${UPSTREAM_OB}/telemetry?limit=50`, orgId),
    ]);
    const traces = [
      ...(bank.traces || []).map((t: Record<string, unknown>) => ({ ...t, service: 'bank-simulator-service' })),
      ...(ob.traces || []).map((t: Record<string, unknown>) => ({ ...t, service: 'open-banking-service' })),
    ].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return { org_id: orgId || null, traces };
  }

  /** FMI + rail health fan-out — HTTP only; no shared SQL across owners. */
  @Get('deck/nps')
  async deckNps(@Headers('x-org-id') orgId?: string) {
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

  @Get('applications/:id/breach-status')
  async breachStatus(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const [detail, summary] = await Promise.all([
      fetchJson(`${UPSTREAM_LIFECYCLE}/applications/${id}`, orgId),
      fetchJson(`${UPSTREAM_LIFECYCLE}/applications/${id}/activity-summary`, orgId),
    ]);
    if (detail.error) {
      return detail;
    }
    const cap = detail.testing_agreement?.consumer_cap ?? null;
    const consumerCount = summary.consumer_count ?? 0;
    const breached = cap != null && consumerCount > cap;
    return {
      application_id: id,
      consumer_cap: cap,
      consumer_count: consumerCount,
      breached,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  await app.listen(3007, '0.0.0.0');
  console.log('observation-deck-service listening on 3007');
}
bootstrap();
