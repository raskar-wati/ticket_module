import React, { useMemo, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis,
} from 'recharts';
import {
  CalendarDays, ChevronDown, ChevronRight, Download, Filter, Info, X,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import { showSuccessToast } from './HarmonyToast';
import {
  CHANNELS, DAY, Grain, NO_FILTERS, Period, REPORT_TEAMS, ReportFilters, ReportTicket, SOURCES,
  bucketLabel, bucketStart, buckets, createdIn, endOfDay, filtered, firstResponse, fmtMins, pct, reportTickets,
  solveRate, solvedIn, startOfDay, timeToSolve, unsolvedAt,
} from '../data/ticketReports';
import { TICKET_TAGS } from '../data/tickets';
import iconInbox from '../../assets/analytics/inbox-analytics.svg';
import iconWebchat from '../../assets/analytics/webchat.svg';
import iconSales from '../../assets/analytics/sales.svg';
import iconCalls from '../../assets/analytics/calls.svg';
import iconChatbot from '../../assets/analytics/chatbot.svg';
import iconCx from '../../assets/analytics/cx.svg';

// Analytics (rail): the Dashboard navigation from "Design – Inbox analytics",
// with Tickets added as the fourth page under Inbox Analytics. Only Tickets is
// built here; it shows the ticket reports from PRD R7. Charts follow the
// Overview page's cards, tiles and legends.

// --- Navigation ---------------------------------------------------------------------

type NavItem = { id: string; label: string; pill?: 'New' | 'Beta' };
const NAV: { id: string; label: string; icon: string; pill?: 'New' | 'Beta'; children?: NavItem[] }[] = [
  {
    id: 'inbox', label: 'Inbox Analytics', icon: iconInbox, children: [
      { id: 'overview', label: 'Overview' },
      { id: 'operators', label: 'Operator Performance' },
      { id: 'messages', label: 'Message Insights' },
      { id: 'tickets', label: 'Tickets', pill: 'New' },
    ],
  },
  { id: 'webchat', label: 'WebChat Insights', icon: iconWebchat, pill: 'New' },
  { id: 'sales', label: 'Sales', icon: iconSales },
  { id: 'calls', label: 'WhatsApp Calls Analytics', icon: iconCalls },
  { id: 'chatbot', label: 'Chatbot Analytics', icon: iconChatbot, pill: 'Beta' },
  {
    id: 'cx', label: 'CX Intelligence', icon: iconCx, children: [
      { id: 'cx-dashboard', label: 'Dashboard' },
      { id: 'topics', label: 'Topic Insights', pill: 'New' },
      { id: 'cx-operators', label: 'Operator Insights', pill: 'New' },
    ],
  },
];
const labelOf = (id: string) => NAV.flatMap((n) => [n, ...(n.children ?? [])]).find((n) => n.id === id)?.label ?? '';

function Pill({ children }: React.PropsWithChildren) {
  return <span className="ml-auto shrink-0 rounded-[4px] bg-[var(--wati-surface-error-subtle)] px-[6px] py-[1px] text-[12px] font-medium text-[var(--wati-text-error-default)]">{children}</span>;
}

function DashboardNav({ page, onPage }: { page: string; onPage: (id: string) => void }) {
  return (
    <nav aria-label="Dashboard" className="w-[232px] shrink-0 overflow-y-auto border-r border-[var(--wati-border-default)] px-[16px] py-[18px]">
      <p className="px-[2px] pb-[16px] text-[16px] font-medium text-[var(--wati-text-title)]">Dashboard</p>
      <div className="flex flex-col gap-[6px]">
        {NAV.map((n) => (
          <div key={n.id}>
            <button type="button" onClick={() => !n.children && onPage(n.id)}
              className={`flex w-full items-center gap-[10px] rounded-[6px] px-[6px] py-[7px] text-left text-[14px] font-medium text-[var(--wati-text-title)] ${n.children ? 'cursor-default' : page === n.id ? 'bg-[var(--wati-surface-hover)]' : 'hover:bg-[var(--wati-surface-subtle)]'}`}>
              <img src={n.icon} alt="" className="size-[18px] shrink-0" />
              <span className="min-w-0 leading-[17px]">{n.label}</span>
              {n.pill && <Pill>{n.pill}</Pill>}
            </button>
            {n.children && (
              <div className="ml-[15px] flex flex-col gap-[2px] border-l border-[var(--wati-border-disabled)] py-[2px] pl-[8px]">
                {n.children.map((c) => (
                  <button key={c.id} type="button" onClick={() => onPage(c.id)} aria-current={page === c.id ? 'page' : undefined}
                    className={`flex items-center gap-2 rounded-[6px] px-[10px] py-[8px] text-left text-[14px] text-[var(--wati-text-title)] ${page === c.id ? 'bg-[var(--wati-surface-hover)]' : 'hover:bg-[var(--wati-surface-subtle)]'}`}>
                    <span className="min-w-0 leading-[17px]">{c.label}</span>
                    {c.pill && <Pill>{c.pill}</Pill>}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}

// --- Shared pieces ------------------------------------------------------------------

const PALETTE = ['#7c6fd6', '#4a8580', '#e67e22', '#e8689a', '#4a8fdc', '#f0b323', '#4a9a5d', '#f2a47c', '#a3a8a5'];
const UNCATEGORIZED = 'var(--wati-surface-disabled)';
const STATUS_COLORS: Record<string, string> = {
  New: '#4a8fdc', 'In progress': '#f0b323', 'Waiting on customer': '#7c6fd6', 'Waiting on team': '#e8689a',
};
const AXIS = { fontSize: 12, fill: 'var(--wati-text-caption)', fontFamily: 'Inter' };

function Hint({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={text} className="text-[var(--wati-text-disabled)] hover:text-[var(--wati-text-subtitle)]"><Info className="size-[15px]" /></button>
      </TooltipTrigger>
      <TooltipContent className="max-w-[280px] text-[12px] leading-[17px]">{text}</TooltipContent>
    </Tooltip>
  );
}

function Card({ title, hint, action, children, className = '' }: React.PropsWithChildren<{ title: string; hint?: string; action?: React.ReactNode; className?: string }>) {
  return (
    <section className={`rounded-[8px] border border-[var(--wati-border-default)] bg-white p-[18px] ${className}`}>
      <div className="mb-[14px] flex min-h-[28px] items-center gap-[8px]">
        <h3 className="text-[14px] font-medium text-[var(--wati-text-title)]">{title}</h3>
        {hint && <Hint text={hint} />}
        <div className="ml-auto flex items-center gap-2">{action}</div>
      </div>
      {children}
    </section>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-[8px] border border-[var(--wati-border-default)] bg-[var(--wati-surface-subtle)] p-[3px]">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={`rounded-[6px] px-[10px] py-[4px] text-[12px] ${value === o.id ? 'bg-white font-medium text-[var(--wati-text-title)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]' : 'text-[var(--wati-text-caption)] hover:text-[var(--wati-text-title)]'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function ChartTip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color?: string; fill?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-[8px] border border-[var(--wati-border-default)] bg-white px-3 py-2 text-[12px] shadow-md">
      <p className="mb-1 font-medium text-[var(--wati-text-title)]">{label}</p>
      {payload.filter((p) => p.value).map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-[var(--wati-text-subtitle)]">
          <span className="size-[8px] rounded-[2px]" style={{ background: p.color ?? p.fill }} />
          {p.name}<span className="ml-auto pl-3 tabular-nums text-[var(--wati-text-title)]">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

// --- Period and filters (R7.1) ------------------------------------------------------

type Range = 'today' | 'week' | 'month' | 'custom';

function periodFor(range: Range, custom: Period, now: Date): Period {
  if (range === 'today') return { from: startOfDay(now), to: now };
  if (range === 'week') return { from: bucketStart(now, 'week'), to: now };
  if (range === 'month') return { from: bucketStart(now, 'month'), to: now };
  return custom;
}

/** YYYY-MM-DD in the account's local time, for file names. */
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmtDay = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function FilterMenu({ filters, onChange }: { filters: ReportFilters; onChange: (f: ReportFilters) => void }) {
  const active = Object.values(filters).filter(Boolean).length;
  const row = (key: keyof ReportFilters, label: string, options: string[]) => (
    <div className="flex flex-col gap-1">
      <span className="text-[12px] font-medium text-[var(--wati-text-subtitle)]">{label}</span>
      <Select value={filters[key] ?? 'all'} onValueChange={(v) => onChange({ ...filters, [key]: v === 'all' ? null : v })}>
        <SelectTrigger className="h-8 text-[14px]" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="flex h-[34px] items-center gap-[6px] rounded-[8px] border border-[var(--wati-border-default)] px-[12px] text-[14px] text-[var(--wati-text-body)] hover:bg-[var(--wati-surface-subtle)]">
          <Filter className="size-[15px]" /> Filters{active ? ` · ${active}` : ''}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-[260px] flex-col gap-3">
        {row('channel', 'Channel and number', CHANNELS)}
        {row('team', 'Team', REPORT_TEAMS)}
        {row('source', 'Source', SOURCES)}
        {row('tag', 'Ticket tag', TICKET_TAGS)}
        {active > 0 && (
          <button type="button" onClick={() => onChange(NO_FILTERS)} className="self-start text-[12px] text-[var(--wati-text-primary-default)] hover:underline">Clear filters</button>
        )}
      </PopoverContent>
    </Popover>
  );
}

// --- Sections -----------------------------------------------------------------------

function Tile({ color, label, value, sub, hint }: { color: string; label: string; value: string; sub?: string; hint: string }) {
  return (
    <div className="min-w-0 rounded-[8px] bg-[var(--wati-surface-subtle)] px-[13px] py-[11px]">
      <p className="flex items-center gap-[8px] text-[12px] text-[var(--wati-text-subtitle)]">
        <span className="size-[10px] shrink-0 rounded-[2px]" style={{ background: color }} />
        <span className="truncate">{label}</span>
        <span className="ml-auto"><Hint text={hint} /></span>
      </p>
      <p className="mt-[6px] text-[20px] font-semibold leading-[26px] text-[var(--wati-text-title)] tabular-nums">{value}</p>
      <p className="h-[16px] text-[12px] text-[var(--wati-text-caption)] tabular-nums">{sub}</p>
    </div>
  );
}

/** One point per bucket: created and solved in it, and unsolved at its end. */
function trendData(ts: ReportTicket[], p: Period, grain: Grain | 'hour') {
  if (grain === 'hour') {
    return Array.from({ length: 24 }, (_, h) => {
      const from = new Date(p.from); from.setHours(h, 0, 0, 0);
      const to = new Date(from.getTime() + 3_600_000 - 1);
      const q = { from, to: to > p.to ? p.to : to };
      return { label: `${String(h).padStart(2, '0')}:00`, Created: createdIn(ts, q).length, Solved: solvedIn(ts, q).length, Unsolved: from > p.to ? 0 : unsolvedAt(ts, q.to).length };
    });
  }
  return buckets(p, grain).map((b, i, all) => {
    const next = all[i + 1] ?? new Date(p.to.getTime() + 1);
    const q = { from: b < p.from ? p.from : b, to: new Date(Math.min(next.getTime() - 1, p.to.getTime())) };
    return { label: bucketLabel(b, grain), Created: createdIn(ts, q).length, Solved: solvedIn(ts, q).length, Unsolved: unsolvedAt(ts, q.to).length };
  });
}

const SERIES = [
  { key: 'Created', color: '#7c6fd6' },
  { key: 'Solved', color: '#4a9a5d' },
  { key: 'Unsolved', color: '#e67e22' },
] as const;

function Overview({ ts, period, grain }: { ts: ReportTicket[]; period: Period; grain: Grain | 'hour' }) {
  const created = createdIn(ts, period);
  const solved = solvedIn(ts, period);
  const unsolved = unsolvedAt(ts, period.to);
  const tts = timeToSolve(solved);
  const fr = firstResponse(created);
  const [shown, setShown] = useState<Set<string>>(new Set(['Created', 'Solved']));
  const data = useMemo(() => trendData(ts, period, grain), [ts, period, grain]);

  return (
    <>
      <div className="grid grid-cols-6 gap-[12px]">
        <Tile color="#7c6fd6" label="Created" value={String(created.length)} hint="Tickets created in this period." />
        <Tile color="#4a9a5d" label="Solved" value={String(solved.length)} hint="Tickets solved for the first time in this period. A ticket reopened and solved again counts once." />
        <Tile color="#e67e22" label="Unsolved" value={String(unsolved.length)} sub="at period end" hint="Tickets still not solved at the end of this period." />
        <Tile color="#4a8580" label="Solve rate" value={pct(solveRate(created))} sub="of tickets created" hint="Of the tickets created in this period, the share solved or closed now. Recent periods look lower because more tickets are still open." />
        <Tile color="#4a8fdc" label="Time to solve" value={fmtMins(tts?.avg)} sub={tts ? `Median ${fmtMins(tts.median)}` : undefined} hint="From creation to first solve, for tickets first solved in this period. The average is pulled up by a few long tickets; the median is the typical ticket." />
        <Tile color="#e8689a" label="First response" value={fmtMins(fr?.avg)} sub={fr ? `Median ${fmtMins(fr.median)}` : undefined} hint="Time to the first reply to the customer, for tickets that have one." />
      </div>

      <Card title="Created and solved" hint="Tickets created and first solved in each period, and how many were still unsolved at its end.">
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <defs>
                {SERIES.map((s) => (
                  <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={s.color} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke="var(--wati-border-subtle)" />
              <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTip />} />
              {SERIES.filter((s) => shown.has(s.key)).map((s) => (
                <Area key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} fill={`url(#g-${s.key})`} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-[10px] flex justify-center gap-[10px]">
          {SERIES.map((s) => (
            <label key={s.key} className="flex cursor-pointer items-center gap-[8px] rounded-[6px] border border-[var(--wati-border-default)] px-[9px] py-[4px] text-[12px] text-[var(--wati-text-body)]">
              <span className="size-[10px] rounded-[2px]" style={{ background: s.color }} />
              {s.key}
              <input type="checkbox" className="accent-[var(--wati-surface-primary-default)]" checked={shown.has(s.key)}
                onChange={(e) => setShown((x) => { const y = new Set(x); if (e.target.checked) y.add(s.key); else y.delete(s.key); return y; })} />
            </label>
          ))}
        </div>
      </Card>
    </>
  );
}

const LEVELS = [{ id: '1', label: 'Category' }, { id: '2', label: 'Subcategory' }, { id: '3', label: 'Issue type' }] as const;
type Level = (typeof LEVELS)[number]['id'];

/** A ticket's name at a level; shorter branches use their last level. */
const nameAt = (t: ReportTicket, level: number) => {
  const path = t.category.filter(Boolean) as string[];
  return path.length ? path[Math.min(level, path.length) - 1] : null;
};

function CategoryTrend({ ts, period, grain }: { ts: ReportTicket[]; period: Period; grain: Grain }) {
  const [level, setLevel] = useState<Level>('1');
  const created = createdIn(ts, period);
  const counts = new Map<string, number>();
  created.forEach((t) => { const n = nameAt(t, +level); if (n) counts.set(n, (counts.get(n) ?? 0) + 1); });
  // Level 1 shows every category; levels 2 and 3 show the top 8 and group the rest (R7.6).
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  const top = level === '1' ? ranked : ranked.slice(0, 8);
  const keys = [...top, ...(ranked.length > top.length ? ['Other'] : []), 'Uncategorized'];
  const data = buckets(period, grain).map((b, i, all) => {
    const next = all[i + 1] ?? new Date(period.to.getTime() + 1);
    const inB = created.filter((t) => t.createdAt >= b && t.createdAt < next);
    const row: Record<string, string | number> = { label: bucketLabel(b, grain) };
    keys.forEach((k) => (row[k] = 0));
    inB.forEach((t) => {
      const n = nameAt(t, +level);
      const k = !n ? 'Uncategorized' : top.includes(n) ? n : 'Other';
      row[k] = (row[k] as number) + 1;
    });
    return row;
  });
  const color = (k: string, i: number) => (k === 'Uncategorized' ? UNCATEGORIZED : k === 'Other' ? 'var(--wati-text-disabled)' : PALETTE[i % (PALETTE.length - 1)]);

  return (
    <Card title="New tickets by category" hint="Tickets created in each period, split by category. Subcategory and issue type show the top 8; the rest are grouped as Other."
      action={<Segmented label="Category level" value={level} onChange={setLevel} options={LEVELS.map((l) => ({ id: l.id, label: l.label }))} />}>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke="var(--wati-border-subtle)" />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
            <ChartTooltip content={<ChartTip />} cursor={{ fill: 'var(--wati-surface-subtle)' }} />
            {keys.map((k, i) => <Bar key={k} dataKey={k} stackId="c" fill={color(k, i)} radius={i === keys.length - 1 ? [3, 3, 0, 0] : 0} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-[10px] flex flex-wrap justify-center gap-x-[14px] gap-y-[6px]">
        {keys.map((k, i) => (
          <span key={k} className="flex items-center gap-[6px] text-[12px] text-[var(--wati-text-subtitle)]">
            <span className="size-[10px] rounded-[2px]" style={{ background: color(k, i) }} />{k}
          </span>
        ))}
      </div>
    </Card>
  );
}

function CategoryShare({ ts, period }: { ts: ReportTicket[]; period: Period }) {
  const created = createdIn(ts, period);
  const total = created.length;
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (k: string) => setOpen((s) => { const x = new Set(s); if (x.has(k)) x.delete(k); else x.add(k); return x; });

  const group = (list: ReportTicket[], level: number) => {
    const m = new Map<string, ReportTicket[]>();
    list.forEach((t) => { const n = t.category[level]; if (n) m.set(n, [...(m.get(n) ?? []), t]); });
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  };
  const row = (name: string, list: ReportTicket[], level: number, path: string, color: string): React.ReactNode => {
    const kids = level < 2 ? group(list, level + 1) : [];
    const expanded = open.has(path);
    const share = total ? list.length / total : 0;
    return (
      <React.Fragment key={path}>
        <button type="button" disabled={!kids.length} onClick={() => toggle(path)} aria-expanded={kids.length ? expanded : undefined}
          className="grid w-full grid-cols-[minmax(0,1fr)_120px_44px_40px] items-center gap-3 rounded-[6px] py-[7px] pr-2 text-left text-[14px] hover:bg-[var(--wati-surface-subtle)] disabled:hover:bg-transparent"
          style={{ paddingLeft: 4 + level * 20 }}>
          <span className="flex min-w-0 items-center gap-[6px] text-[var(--wati-text-title)]">
            {kids.length ? (expanded ? <ChevronDown className="size-[14px] shrink-0 text-[var(--wati-text-caption)]" /> : <ChevronRight className="size-[14px] shrink-0 text-[var(--wati-text-caption)]" />) : <span className="w-[14px] shrink-0" />}
            <span className="truncate">{name}</span>
          </span>
          <span className="h-[6px] overflow-hidden rounded-full bg-[var(--wati-surface-subtle)]"><span className="block h-full rounded-full" style={{ width: `${share * 100}%`, background: color }} /></span>
          <span className="text-right tabular-nums text-[var(--wati-text-title)]">{list.length}</span>
          <span className="text-right tabular-nums text-[var(--wati-text-caption)]">{Math.round(share * 100)}%</span>
        </button>
        {expanded && kids.map(([n, l]) => row(n, l, level + 1, `${path}›${n}`, color))}
      </React.Fragment>
    );
  };
  const uncategorized = created.filter((t) => !t.category[0]);

  return (
    <Card title="By category" hint="Share of the tickets created in this period. Click a category to see its subcategories and issue types.">
      <div className="grid grid-cols-[minmax(0,1fr)_120px_44px_40px] gap-3 border-b border-[var(--wati-border-subtle)] pb-[6px] pl-[24px] pr-2 text-[12px] text-[var(--wati-text-caption)]">
        <span>Category</span><span>Share</span><span className="text-right">Tickets</span><span />
      </div>
      <div className="mt-[4px] flex flex-col">
        {group(created, 0).map(([n, l], i) => row(n, l, 0, n, PALETTE[i % (PALETTE.length - 1)]))}
        {uncategorized.length > 0 && row('Uncategorized', uncategorized, 0, '__none', UNCATEGORIZED)}
      </div>
    </Card>
  );
}

function UnsolvedByStatus({ ts, period }: { ts: ReportTicket[]; period: Period }) {
  const unsolved = unsolvedAt(ts, period.to);
  const data = Object.keys(STATUS_COLORS).map((s) => ({ name: s, value: unsolved.filter((t) => t.openStatus === s).length })).filter((d) => d.value);
  return (
    <Card title="Unsolved by status" hint="Tickets still unsolved at the end of this period, by status category. Custom statuses count toward their category.">
      <div className="relative mx-auto h-[200px] w-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={64} outerRadius={92} paddingAngle={1.5} stroke="none" startAngle={90} endAngle={-270}>
              {data.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name]} />)}
            </Pie>
            <ChartTooltip content={<ChartTip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[12px] text-[var(--wati-text-caption)]">Unsolved</span>
          <span className="text-[24px] font-semibold tabular-nums text-[var(--wati-text-title)]">{unsolved.length}</span>
        </div>
      </div>
      <div className="mt-[14px] flex flex-col gap-[6px]">
        {data.map((d) => (
          <p key={d.name} className="flex items-center gap-[8px] text-[14px] text-[var(--wati-text-body)]">
            <span className="size-[9px] rounded-full" style={{ background: STATUS_COLORS[d.name] }} />
            {d.name}
            <span className="ml-auto tabular-nums text-[var(--wati-text-title)]">{d.value}</span>
            <span className="w-[36px] text-right tabular-nums text-[var(--wati-text-caption)]">{pct(unsolved.length ? d.value / unsolved.length : null)}</span>
          </p>
        ))}
      </div>
    </Card>
  );
}

function ByAssignee({ ts, period }: { ts: ReportTicket[]; period: Period }) {
  const created = createdIn(ts, period);
  const solved = solvedIn(ts, period);
  const unsolved = unsolvedAt(ts, period.to);
  const people = [...new Set([...created, ...solved, ...unsolved].map((t) => t.assignee))]
    .sort((a, b) => (a === null ? 1 : b === null ? -1 : a.localeCompare(b)));
  const rows = people.map((p) => {
    const c = created.filter((t) => t.assignee === p);
    const s = solved.filter((t) => t.assignee === p);
    return { name: p ?? 'Unassigned', created: c.length, solved: s.length, unsolved: unsolved.filter((t) => t.assignee === p).length, rate: solveRate(c), tts: timeToSolve(s), fr: firstResponse(c) };
  });
  const COLS = 'grid grid-cols-[minmax(140px,1.4fr)_repeat(4,minmax(64px,0.7fr))_repeat(2,minmax(120px,1fr))] items-center gap-3';
  return (
    <Card title="By assignee" hint="Counted by each ticket's current assignee. Times show the average, with the median beside it.">
      <div className={`${COLS} rounded-[6px] bg-[var(--wati-surface-subtle)] px-[12px] py-[9px] text-[12px] text-[var(--wati-text-subtitle)]`}>
        <span>Assignee</span><span>Created</span><span>Solved</span><span>Unsolved</span><span>Solve rate</span><span>Time to solve</span><span>First response</span>
      </div>
      {rows.map((r) => (
        <div key={r.name} className={`${COLS} border-b border-[var(--wati-border-subtle)] px-[12px] py-[11px] text-[14px] text-[var(--wati-text-title)] tabular-nums last:border-0`}>
          <span className={`truncate ${r.name === 'Unassigned' ? 'text-[var(--wati-text-caption)]' : ''}`}>{r.name}</span>
          <span>{r.created}</span><span>{r.solved}</span><span>{r.unsolved}</span><span>{pct(r.rate)}</span>
          <span>{fmtMins(r.tts?.avg)} <span className="text-[var(--wati-text-caption)]">· {fmtMins(r.tts?.median)}</span></span>
          <span>{fmtMins(r.fr?.avg)} <span className="text-[var(--wati-text-caption)]">· {fmtMins(r.fr?.median)}</span></span>
        </div>
      ))}
    </Card>
  );
}

// --- The Tickets page ---------------------------------------------------------------

function TicketReports() {
  const now = useMemo(() => new Date(), []);
  const [range, setRange] = useState<Range>('month');
  const [custom, setCustom] = useState<Period>({ from: startOfDay(new Date(now.getTime() - 89 * DAY)), to: now });
  const [draft, setDraft] = useState<{ from?: Date; to?: Date } | undefined>();
  const [customOpen, setCustomOpen] = useState(false);
  const [grainPick, setGrainPick] = useState<Grain | null>(null);
  const [filters, setFilters] = useState<ReportFilters>(NO_FILTERS);

  const period = useMemo(() => periodFor(range, custom, now), [range, custom, now]);
  const days = Math.ceil((period.to.getTime() - period.from.getTime()) / DAY);
  // Long ranges summarize by week unless the user picks otherwise.
  const grain: Grain = grainPick ?? (days > 62 ? 'week' : 'day');
  const ts = useMemo(() => filtered(reportTickets(now), filters), [now, filters]);
  const empty = createdIn(ts, period).length === 0 && solvedIn(ts, period).length === 0 && unsolvedAt(ts, period.to).length === 0;

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-[10px] border-b border-[var(--wati-border-default)] bg-white px-[20px] py-[12px]">
        <h1 className="mr-auto text-[18px] font-semibold text-[var(--wati-text-title)]">Tickets</h1>
        <Segmented label="Date range" value={range} onChange={(r) => { if (r === 'custom') setCustomOpen(true); else setRange(r); }}
          options={[{ id: 'today', label: 'Today' }, { id: 'week', label: 'This week' }, { id: 'month', label: 'This month' }, { id: 'custom', label: range === 'custom' ? `${fmtDay(custom.from)} – ${fmtDay(custom.to)}` : 'Custom date' }]} />
        <Popover open={customOpen} onOpenChange={setCustomOpen}>
          <PopoverTrigger asChild><span className="-ml-[10px] h-[34px]" aria-hidden /></PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-2">
            <Calendar mode="range" numberOfMonths={2} selected={draft as never} onSelect={(r: { from?: Date; to?: Date } | undefined) => setDraft(r)}
              disabled={{ after: now }} defaultMonth={new Date(now.getFullYear(), now.getMonth() - 1, 1)} />
            <div className="flex items-center justify-end gap-2 px-2 pb-1">
              <button type="button" className="rounded-[6px] px-3 py-[6px] text-[14px] text-[var(--wati-text-subtitle)] hover:bg-[var(--wati-surface-subtle)]" onClick={() => setCustomOpen(false)}>Cancel</button>
              <button type="button" disabled={!draft?.from}
                className="rounded-[6px] bg-[var(--wati-surface-primary-default)] px-3 py-[6px] text-[14px] font-medium text-white disabled:opacity-50"
                onClick={() => { setCustom({ from: startOfDay(draft!.from!), to: endOfDay(draft!.to ?? draft!.from!) > now ? now : endOfDay(draft!.to ?? draft!.from!) }); setRange('custom'); setGrainPick(null); setCustomOpen(false); }}>
                Apply
              </button>
            </div>
          </PopoverContent>
        </Popover>
        {range !== 'today' && (
          <Select value={grain} onValueChange={(v) => setGrainPick(v as Grain)}>
            <SelectTrigger className="h-[34px] w-[110px] text-[12px]" aria-label="Summarize by"><CalendarDays className="size-[14px] text-[var(--wati-text-caption)]" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Daily</SelectItem>
              <SelectItem value="week">Weekly</SelectItem>
              <SelectItem value="month">Monthly</SelectItem>
            </SelectContent>
          </Select>
        )}
        <FilterMenu filters={filters} onChange={setFilters} />
        <button type="button" aria-label="Download report" title="Download report"
          onClick={() => {
            // The overview numbers per period, as a CSV.
            const rows = trendData(ts, period, range === 'today' ? 'hour' : grain);
            const csv = ['Period,Created,Solved,Unsolved at end', ...rows.map((r) => `${r.label},${r.Created},${r.Solved},${r.Unsolved}`)].join('\n');
            const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
            Object.assign(document.createElement('a'), { href: url, download: `ticket-report-${isoDay(period.from)}-to-${isoDay(period.to)}.csv` }).click();
            URL.revokeObjectURL(url);
            showSuccessToast('Report downloaded');
          }}
          className="flex size-[34px] items-center justify-center rounded-[8px] border border-[var(--wati-border-default)] text-[var(--wati-text-subtitle)] hover:bg-[var(--wati-surface-subtle)]">
          <Download className="size-[15px]" />
        </button>
      </div>

      {Object.values(filters).some(Boolean) && (
        <div className="flex flex-wrap items-center gap-2 px-[20px] pt-[12px]">
          {(Object.entries(filters) as [keyof ReportFilters, string | null][]).filter(([, v]) => v).map(([k, v]) => (
            <span key={k} className="flex items-center gap-1 rounded-full border border-[var(--wati-border-default)] bg-[var(--wati-surface-subtle)] py-[2px] pl-[10px] pr-[4px] text-[12px] text-[var(--wati-text-body)]">
              {v}
              <button type="button" aria-label={`Remove ${v}`} onClick={() => setFilters({ ...filters, [k]: null })} className="rounded-full p-[2px] hover:bg-black/5"><X className="size-[12px]" /></button>
            </span>
          ))}
        </div>
      )}

      {empty ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 py-24 text-center">
          <p className="text-[14px] font-medium text-[var(--wati-text-title)]">No tickets in this period</p>
          <p className="text-[12px] text-[var(--wati-text-caption)]">Try a longer date range or fewer filters.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-[16px] px-[20px] py-[18px]">
          <div className="flex items-center gap-[8px]">
            <h2 className="text-[15px] font-medium text-[var(--wati-text-title)]">Tickets overview</h2>
            <Hint text="Archived and deleted tickets aren’t counted." />
          </div>
          <Overview ts={ts} period={period} grain={range === 'today' ? 'hour' : grain} />
          <CategoryTrend ts={ts} period={period} grain={range === 'today' ? 'day' : grain} />
          <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-[16px]">
            <CategoryShare ts={ts} period={period} />
            <UnsolvedByStatus ts={ts} period={period} />
          </div>
          <ByAssignee ts={ts} period={period} />
        </div>
      )}
    </div>
  );
}

export function AnalyticsPage() {
  const [page, setPage] = useState('tickets');
  return (
    <div className="flex h-full min-w-0 flex-1 bg-white font-['Inter',sans-serif]">
      <DashboardNav page={page} onPage={setPage} />
      {page === 'tickets' ? <TicketReports /> : (
        <div className="flex flex-1 flex-col">
          <div className="border-b border-[var(--wati-border-default)] px-[20px] py-[16px]"><h1 className="text-[18px] font-semibold text-[var(--wati-text-title)]">{labelOf(page)}</h1></div>
          <p className="px-[20px] py-6 text-[12px] text-[var(--wati-text-caption)]">This page isn’t part of the tickets prototype. Open Tickets under Inbox Analytics.</p>
        </div>
      )}
    </div>
  );
}
