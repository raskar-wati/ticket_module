import { CATEGORIES, TICKET_TAGS, TicketStatus } from './tickets';
import { TEAMMATES } from '../lib/aiInbox';

// Ticket reports (PRD R7). The prototype's live tickets are too few to chart,
// so the report reads a generated history of the last 120 days: same category
// tree, teammates and channels as the rest of the prototype, seeded so every
// load shows the same numbers. The metric definitions follow R7.2–R7.5.

export const DAY = 86_400_000;

export interface ReportTicket {
  createdAt: Date;
  /** First time it was solved; a reopen doesn't move it (R7.2). */
  firstSolvedAt: Date | null;
  /** Solved, then reopened and not solved again yet (R7.5). */
  reopened: boolean;
  /** Its status category while unsolved, for "Unsolved by status" (R7.3). */
  openStatus: Exclude<TicketStatus, 'Solved' | 'Closed'>;
  category: [string?, string?, string?];
  assignee: string | null;
  /** Minutes to first response; null when nobody replied (R1.13). */
  firstResponseMins: number | null;
  channel: string;
  source: 'Manual' | 'Rule' | 'API';
  tags: string[];
  /** Left out of every count (R7.2). */
  noActionNeeded?: boolean;
  deleted?: boolean;
}

export const CHANNELS = ['WhatsApp · +1234567890', 'WhatsApp · +918765431290', 'Instagram', 'Messenger'];
export const SOURCES: ReportTicket['source'][] = ['Manual', 'Rule', 'API'];
export const REPORT_TEAMS = ['Sales team', 'Support team'];
const TEAM_OF: Record<string, string> = { 'Ivy Li': 'Support team', 'Chloe Huang': 'Support team', 'Jeff He': 'Sales team', 'Nhi Luong': 'Sales team' };
export const teamOf = (assignee: string | null) => (assignee ? TEAM_OF[assignee] ?? null : null);

/** Mulberry32: a small seeded random, so the history is the same on every load. */
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, xs: readonly T[], weights?: number[]) => {
  if (!weights) return xs[Math.floor(r() * xs.length)];
  const total = weights.reduce((a, b) => a + b, 0);
  let x = r() * total;
  for (let i = 0; i < xs.length; i++) { x -= weights[i]; if (x <= 0) return xs[i]; }
  return xs[xs.length - 1];
};

let cache: { key: string; tickets: ReportTicket[] } | null = null;

/** The report's ticket history up to now. Rebuilt when the category tree changes. */
export function reportTickets(now = new Date()): ReportTicket[] {
  const key = JSON.stringify(CATEGORIES) + now.toDateString();
  if (cache?.key === key) return cache.tickets;
  const r = rng(20261211);
  const l1 = Object.keys(CATEGORIES);
  const out: ReportTicket[] = [];
  const end = new Date(now); end.setHours(23, 59, 59, 999);
  for (let d = 119; d >= 0; d--) {
    const day = new Date(end.getTime() - d * DAY); day.setHours(0, 0, 0, 0);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    // A slow rise over the period, quieter weekends, and a mid-week bump.
    const base = 5 + (119 - d) * 0.05 + (day.getDay() === 3 ? 3 : 0);
    const n = Math.max(1, Math.round((weekend ? base * 0.5 : base) + (r() - 0.5) * 4));
    for (let i = 0; i < n; i++) {
      const createdAt = new Date(day.getTime() + (8 + r() * 11) * 3_600_000);
      if (createdAt > now) continue;
      // Category, filled to the last level of its branch (R5.2); ~8% left uncategorized.
      let category: ReportTicket['category'] = [];
      if (l1.length && r() > 0.08) {
        const c1 = pick(r, l1, l1.map((_, k) => [5, 3, 2, 1, 1][k] ?? 1));
        const l2 = Object.keys(CATEGORIES[c1] ?? {});
        const c2 = l2.length ? pick(r, l2) : undefined;
        const l3 = c2 ? CATEGORIES[c1][c2] ?? [] : [];
        category = [c1, c2, l3.length ? pick(r, l3) : undefined];
      }
      const assignee = r() < 0.07 ? null : pick(r, TEAMMATES, [4, 3, 2, 2]);
      const speed = assignee === 'Jeff He' ? 1.6 : assignee === 'Nhi Luong' ? 1.25 : assignee === 'Chloe Huang' ? 0.85 : 1;
      // Most tickets solve within a day; a long tail takes several.
      const hoursToSolve = (r() < 0.8 ? 0.5 + r() * 10 : 12 + r() * 90) * speed;
      const solveAt = new Date(createdAt.getTime() + hoursToSolve * 3_600_000);
      const solved = solveAt <= now && r() > 0.04;
      out.push({
        createdAt,
        firstSolvedAt: solved ? solveAt : null,
        reopened: solved && r() < 0.03,
        openStatus: pick(r, ['New', 'In progress', 'Waiting on customer', 'Waiting on team'] as const, [2, 4, 3, 2]),
        category,
        assignee,
        firstResponseMins: assignee && r() > 0.05 ? Math.round((r() < 0.85 ? 1 + r() * 14 : 20 + r() * 100) * speed) : null,
        channel: pick(r, CHANNELS, [6, 2, 1, 1]),
        source: pick(r, SOURCES, [6, 3, 1]),
        tags: TICKET_TAGS.length && r() < 0.35 ? [pick(r, TICKET_TAGS)] : [],
        noActionNeeded: r() < 0.03,
        deleted: r() < 0.01,
      });
    }
  }
  cache = { key, tickets: out };
  return out;
}

// --- Periods ----------------------------------------------------------------------

export type Grain = 'day' | 'week' | 'month';
export interface Period { from: Date; to: Date }

export const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const endOfDay = (d: Date) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };

/** Start of the bucket a date falls in; weeks start on Monday. */
export function bucketStart(d: Date, grain: Grain) {
  const x = startOfDay(d);
  if (grain === 'week') x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  if (grain === 'month') x.setDate(1);
  return x;
}

/** Every bucket in the period, oldest first. */
export function buckets(p: Period, grain: Grain): Date[] {
  const out: Date[] = [];
  let x = bucketStart(p.from, grain);
  while (x <= p.to) {
    out.push(new Date(x));
    if (grain === 'day') x.setDate(x.getDate() + 1);
    else if (grain === 'week') x.setDate(x.getDate() + 7);
    else x.setMonth(x.getMonth() + 1);
  }
  return out;
}

export function bucketLabel(d: Date, grain: Grain) {
  if (grain === 'month') return d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// --- Metrics (R7.2–R7.5) ------------------------------------------------------------

export interface ReportFilters { channel: string | null; team: string | null; source: string | null; tag: string | null }
export const NO_FILTERS: ReportFilters = { channel: null, team: null, source: null, tag: null };

export function filtered(all: ReportTicket[], f: ReportFilters) {
  return all.filter((t) =>
    !t.noActionNeeded && !t.deleted
    && (!f.channel || t.channel === f.channel)
    && (!f.team || teamOf(t.assignee) === f.team)
    && (!f.source || t.source === f.source)
    && (!f.tag || t.tags.includes(f.tag)));
}

const inP = (d: Date | null, p: Period) => !!d && d >= p.from && d <= p.to;

export const createdIn = (ts: ReportTicket[], p: Period) => ts.filter((t) => inP(t.createdAt, p));
/** Counted on the first solve only, so a reopened and re-solved ticket counts once. */
export const solvedIn = (ts: ReportTicket[], p: Period) => ts.filter((t) => inP(t.firstSolvedAt, p));
/** Still unsolved when the period ends. Reopened tickets are unsolved again from today. */
export const unsolvedAt = (ts: ReportTicket[], end: Date) => {
  const today = startOfDay(new Date());
  return ts.filter((t) => t.createdAt <= end && (!t.firstSolvedAt || t.firstSolvedAt > end || (t.reopened && end >= today)));
};

/** Of the tickets created in the period, the share solved or closed now; reopened ones don't count. */
export function solveRate(created: ReportTicket[]) {
  if (!created.length) return null;
  return created.filter((t) => t.firstSolvedAt && !t.reopened).length / created.length;
}

export function avgMedian(xs: number[]): { avg: number; median: number } | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return { avg: xs.reduce((a, b) => a + b, 0) / xs.length, median: s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2 };
}

/** Minutes from creation to first solve, for tickets first solved in the period. */
export const timeToSolve = (solved: ReportTicket[]) =>
  avgMedian(solved.map((t) => (t.firstSolvedAt!.getTime() - t.createdAt.getTime()) / 60_000));

/** Minutes to first response, for tickets created in the period that have one. */
export const firstResponse = (created: ReportTicket[]) =>
  avgMedian(created.filter((t) => t.firstResponseMins != null).map((t) => t.firstResponseMins!));

export function fmtMins(m: number | undefined | null) {
  if (m == null) return '—';
  if (m < 1) return '<1m';
  if (m < 60) return `${Math.round(m)}m`;
  const h = m / 60;
  if (h < 24) return `${Math.floor(h)}h ${String(Math.round(m % 60)).padStart(2, '0')}m`;
  return `${Math.floor(h / 24)}d ${Math.round(h % 24)}h`;
}

export const pct = (x: number | null) => (x == null ? '—' : `${Math.round(x * 100)}%`);
