export type ParsedSchedule =
  | { kind: 'interval'; minutes: number }
  | { kind: 'daily'; minute: number; hour: number };

const CRON_DAILY = /^(\d{1,2})\s+(\d{1,2})\s+\*\s+\*\s+\*$/;

/**
 * Parse a workflow schedule string. Returns null for 'manual', 'on-login',
 * empty, or unrecognized schedules — those are handled elsewhere.
 * Supported timed forms: `every:<minutes>` and `M H * * *` (daily, UTC).
 */
export function parseSchedule(raw: string | undefined | null): ParsedSchedule | null {
  if (!raw || raw === 'manual' || raw === 'on-login') return null;
  if (raw.startsWith('every:')) {
    const n = Number(raw.slice(6));
    return Number.isFinite(n) && n >= 1 ? { kind: 'interval', minutes: n } : null;
  }
  const m = raw.match(CRON_DAILY);
  if (m) {
    const minute = Number(m[1]), hour = Number(m[2]);
    if (minute >= 0 && minute <= 59 && hour >= 0 && hour <= 23) return { kind: 'daily', minute, hour };
    return null;
  }
  return null;
}

/** True when an interval schedule's window is currently open (30 s tick). */
export function intervalDue(minutes: number, nowMs = Date.now()): boolean {
  return nowMs % (minutes * 60_000) < 30_000;
}
