/**
 * Pure rules of the governance records: notification clocks, the closing rule and review dates. No database, no clock of its own (the caller passes `now`).
 * The numbers come from configuration rows (type_definition domain incident_clock, incident_event_type), never from this file.
 */
export type ClockRow = {
  code: string;
  label: string;
  metadata: { hours?: unknown; from?: unknown; strength?: unknown; requirement?: unknown; applies_to?: unknown } | null;
};

export type ClockView = {
  code: string;
  label: string;
  requirement: string;
  strength: string;
  applies_to: string;
  hours: number;
  from: 'DETECTED' | 'CLASSIFIED';
  /** null until the incident is classified, for a clock counted from classification */
  due_at: string | null;
  state: 'pending' | 'overdue' | 'waiting_for_classification';
};

/** The due time of every clock for one incident. A clock counted from classification has no due time until a CLASSIFICATION event exists. */
export function clocksFor(detectedAt: Date, classifiedAt: Date | null, rows: ClockRow[], now: Date): ClockView[] {
  const out: ClockView[] = [];
  for (const r of rows) {
    const hours = Number(r.metadata?.hours);
    const from = r.metadata?.from === 'CLASSIFIED' ? 'CLASSIFIED' : r.metadata?.from === 'DETECTED' ? 'DETECTED' : null;
    if (!Number.isFinite(hours) || hours <= 0 || !from) continue; // a malformed row never invents a deadline
    const base = from === 'DETECTED' ? detectedAt : classifiedAt;
    const base_ok = base && !Number.isNaN(base.getTime());
    const due = base_ok ? new Date(base.getTime() + hours * 3_600_000) : null;
    out.push({
      code: r.code,
      label: r.label,
      requirement: String(r.metadata?.requirement ?? ''),
      strength: String(r.metadata?.strength ?? ''),
      applies_to: String(r.metadata?.applies_to ?? ''),
      hours,
      from,
      due_at: due ? due.toISOString() : null,
      state: !due ? 'waiting_for_classification' : due.getTime() < now.getTime() ? 'overdue' : 'pending',
    });
  }
  return out;
}

/** Event types an incident still needs before it may close (standard IR-12: lessons learned at closure). */
export function closeBlockers(requiredToClose: string[], recordedEventTypes: string[]): string[] {
  const have = new Set(recordedEventTypes);
  return requiredToClose.filter((t) => !have.has(t));
}

/** A review date must be a real date, in the future, and not further out than the standard's yearly review allows plus a month. */
export function reviewDateProblem(raw: unknown, now: Date): string | null {
  if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return 'review_due_at must be a date like 2027-02-10';
  const d = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) return 'review_due_at is not a real date';
  if (d.getTime() <= now.getTime()) return 'review_due_at must be in the future';
  if (d.getTime() > now.getTime() + 400 * 86_400_000) return 'review_due_at is more than 400 days away; reviews are at least yearly (VD-5)';
  return null;
}

/** Statuses that move a vendor entry, close an incident, finish or refuse a data request, or complete a disposition task are strong-authentication actions. */
export function needsStepUp(domain: 'incident_status' | 'vendor_register_status' | 'data_request_status' | 'disposition_task_status', to: string): boolean {
  return (
    (domain === 'incident_status' && to === 'CLOSED') ||
    (domain === 'vendor_register_status' && (to === 'APPROVED' || to === 'WITHDRAWN')) ||
    (domain === 'data_request_status' && (to === 'COMPLETED' || to === 'REFUSED')) ||
    (domain === 'disposition_task_status' && to === 'COMPLETED')
  );
}

/** When a data request falls due: the days come from the request type's configuration row, counted from the moment it was received. */
export function requestDueAt(receivedAt: Date, dueDays: unknown): Date | null {
  const days = Number(dueDays);
  if (!Number.isFinite(days) || days <= 0 || days > 366) return null; // a malformed row never invents a deadline
  return new Date(receivedAt.getTime() + days * 86_400_000);
}

/** A request is overdue when it is still open past its due time. A completed or refused request is never overdue. */
export function requestState(status: string, dueAt: Date, now: Date): 'open' | 'overdue' | 'closed' {
  if (status === 'COMPLETED' || status === 'REFUSED') return 'closed';
  return dueAt.getTime() < now.getTime() ? 'overdue' : 'open';
}

export type TaskRow = { status: string; disposition_code: string };

/** A deletion request finishes only when it has at least one disposition task and every one of them is completed. Other request types have no such rule. */
export function completionProblem(requestTypeCode: string, tasks: TaskRow[]): string | null {
  if (requestTypeCode !== 'DELETION') return null;
  if (tasks.length === 0) return 'a deletion request needs a disposition task before it can be completed';
  const open = tasks.filter((t) => t.status !== 'COMPLETED').length;
  return open > 0 ? `${open} disposition task${open === 1 ? '' : 's'} not completed` : null;
}
