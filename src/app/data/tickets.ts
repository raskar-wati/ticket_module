// Tickets in the Team Inbox. Each ticket is raised from a conversation and
// keeps a link back to it, so the teammate can jump between the two.

import { ME } from '../lib/aiInbox';

export type TicketStatus = 'New' | 'In progress' | 'Waiting on customer' | 'Waiting on team' | 'Solved' | 'Closed';
export type TicketPriority = 'Urgent' | 'High' | 'Normal' | 'Low';

export const TICKET_STATUSES: TicketStatus[] = ['New', 'In progress', 'Waiting on customer', 'Waiting on team', 'Solved', 'Closed'];
export const TICKET_PRIORITIES: TicketPriority[] = ['Urgent', 'High', 'Normal', 'Low'];

/** Colours come from Harmony; statuses without a Harmony hue use the neutral greys. */
export const STATUS_STYLE: Record<TicketStatus, string> = {
  New: 'bg-[var(--wati-utility-business-light)] text-[var(--wati-link-default)]',
  'In progress': 'bg-[var(--wati-surface-warning-subtle)] text-[var(--wati-text-warning-hover)]',
  'Waiting on customer': 'bg-[var(--wati-surface-hover)] text-[var(--wati-text-subtitle)]',
  'Waiting on team': 'bg-[var(--wati-surface-hover)] text-[var(--wati-text-subtitle)]',
  Solved: 'bg-[var(--wati-surface-success-subtle)] text-[var(--wati-text-success-default)]',
  Closed: 'bg-[var(--wati-surface-subtle)] text-[var(--wati-text-caption)]',
};

export const PRIORITY_COLOR: Record<TicketPriority, string> = {
  Urgent: 'var(--wati-surface-error-default)',
  High: 'var(--wati-surface-warning-default)',
  Normal: 'var(--wati-link-default)',
  Low: 'var(--wati-text-disabled)',
};

/**
 * What an operator can pick (PRD R1.11), in category order. Comes from
 * Settings › Tickets › Statuses (R1.9); see the config below.
 */
export let STATUS_OPTIONS: { name: string; category: TicketStatus; description?: string; isDefault: boolean }[] = [];

/** The specific status name to show; the colour comes from its category. A renamed default shows its new name. */
export const statusName = (t: Pick<Ticket, 'status' | 'statusName'>) => t.statusName ?? defaultStatusName(t.status);

export type TicketSource = 'Manual' | 'System setting' | 'Automation rule' | 'Contact page' | 'API' | 'MCP' | 'Astra';

/** A custom ticket field an admin set up (R9.3). */
/** A ticket's value for one custom field, by the field's label; the field itself is in the config. */
export type TicketField = { label: string; type?: string; options?: string[]; value: string };

export const isOpen = (s: TicketStatus) => s !== 'Solved' && s !== 'Closed';

/** Three levels: type › reason › detail. Only categories that are on; from the config below (R5.1). */
export let CATEGORIES: Record<string, Record<string, string[]>> = {};

/** Ticket tags that are on (R9.2). */
export let TICKET_TAGS: string[] = [];

export type EventIcon = 'created' | 'status' | 'assignee' | 'priority' | 'due' | 'category' | 'reply' | 'note' | 'deleted' | 'restored';

/** One line in the ticket's feed: "{by} {action} {value}". */
export interface TicketEvent { kind: 'event'; id: string; by: string; action: string; value?: string; icon: EventIcon; at: string }
export interface TicketComment { kind: 'comment'; id: string; by: string; text: string; at: string; edited?: boolean }
export type ActivityItem = TicketEvent | TicketComment;

const ev = (id: string, by: string, icon: EventIcon, action: string, value: string | undefined, at: string): TicketEvent =>
  ({ kind: 'event', id, by, icon, action, value, at });
const cm = (id: string, by: string, text: string, at: string): TicketComment => ({ kind: 'comment', id, by, text, at });

export interface Ticket {
  id: string;
  title: string;
  description: string;
  /** The status category; drives colour, views and automation. */
  status: TicketStatus;
  /** A custom status under that category, when one is picked (R1.9). */
  statusName?: string;
  priority: TicketPriority;
  /** A teammate or a team; null when unassigned. */
  assignee: string | null;
  /** The assignee still follows the conversation's assignee (R1.2); off once changed by hand. */
  followsConversation: boolean;
  dueAt: Date | null;
  category: [string?, string?, string?];
  tags: string[];
  fields: TicketField[];
  followers: string[];
  /** The linked conversation; null when created from a contact or the ticket list (R4.2). */
  conversationId: string | null;
  /** The contact, for the "Edit in contact profile" link. */
  contactId: string;
  /** Recorded when the ticket is created; doesn't change (R1 fields). */
  channel: string;
  number: string;
  source: TicketSource;
  contactName: string;
  phone: string;
  /** The message the ticket was raised from; none when created any other way. */
  linkedMessage?: { text: string; at: string };
  createdAt: string;
  /** Events and comments, oldest first. */
  activity: ActivityItem[];
  /** When it entered its current status category; starts the auto-solve and auto-close timers (R1.5). */
  statusSince?: Date;
  /** Solved without needing work (R1.6): no category needed, left out of reports and exports. */
  noActionNeeded?: boolean;
  /** Where things stand now; overwritten, never sent to the customer (R1.8). */
  note?: { text: string; by: string; at: string };
  /** The days its running auto-solve or auto-close timer started with (R1.5). */
  timerDays?: number;
  /** Deleted tickets can be restored for 30 days (R1.6). */
  deleted?: { by: string; at: Date };
}

const day = 24 * 60 * 60 * 1000;
const fromToday = (days: number, hour = 18) => {
  const d = new Date(Date.now() + days * day);
  d.setHours(hour, 0, 0, 0);
  return d;
};

const daysAgo = (days: number) => new Date(Date.now() - days * day);

// --- Lifecycle timers (R1.5) ---------------------------------------------------
// Settings › Tickets › General sets these; the defaults are used until that exists.
/** Off (null) or days; from Settings › Tickets › General. */
export let AUTO_SOLVE_DAYS: number | null = 3;
export let AUTO_CLOSE_DAYS = 4;
export const RESTORE_DAYS = 30;
/** Who the system's own changes are shown as. */
export const SYSTEM = 'Wati';

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * day);
/** When a ticket waiting on the customer solves itself, if they don't reply. */
// A timer keeps the number of days it started with; changing the setting only affects later ones (R1.5).
export const solveDays = (t: Ticket) => t.timerDays ?? AUTO_SOLVE_DAYS;
export const autoSolveOn = (t: Ticket) => {
  const days = solveDays(t);
  return t.status === 'Waiting on customer' && t.statusSince && days ? addDays(t.statusSince, days) : null;
};
/** When a solved ticket closes. */
export const autoCloseOn = (t: Ticket) => t.status === 'Solved' && t.statusSince ? addDays(t.statusSince, t.timerDays ?? AUTO_CLOSE_DAYS) : null;
/** When a deleted ticket is gone for good. */
export const purgeOn = (t: Ticket) => t.deleted ? addDays(t.deleted.at, RESTORE_DAYS) : null;
export const shortDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const ORDER_TYPES = ['Online', 'In store', 'Phone'];

/** The custom fields that are on, empty, for a new ticket. */
export const blankFields = (): TicketField[] => FIELDS.map((f) => ({ label: f.label, value: '' }));

/** The account's WhatsApp numbers, as in the inbox's new-chat menu. */
export const NUMBERS = [
  { name: 'Support', number: '+918765431290' },
  { name: 'Sales', number: '+918765431111' },
];

export function sampleTickets(): Ticket[] {
  return [
    {
      id: 'TKT-1042',
      title: 'Bulk order quote for boutique',
      description: 'Runs a small boutique and wants wholesale pricing on the Women New Arrivals edit.',
      status: 'New',
      priority: 'Normal',
      assignee: null,
      followsConversation: true,
      dueAt: fromToday(2),
      category: ['Orders', 'Bulk order', 'Quote'],
      tags: ['wholesale'],
      fields: [{ label: 'Order number', type: 'text', value: '' }, { label: 'Type', type: 'select', options: ORDER_TYPES, value: '' }],
      followers: [],
      conversationId: 'ananya',
      contactId: 'ananya',
      channel: 'WhatsApp',
      number: '+1234567890',
      source: 'Manual',
      contactName: 'Ananya Rao',
      phone: '+61 468 806 849',
      linkedMessage: { text: 'Hi! Love the new arrivals. Do you do bulk orders? I run a small boutique.', at: '02:01' },
      createdAt: '02:04',
      statusSince: daysAgo(0),
      activity: [ev('e1', 'Chloe Huang', 'created', 'created this ticket', undefined, '02:04')],
    },
    {
      id: 'TKT-1041',
      title: 'Exchange jacket for a larger size',
      description: 'Jacket on order #40218 is too small. Customer wants the next size up.',
      status: 'In progress',
      priority: 'High',
      assignee: ME,
      followsConversation: false,
      dueAt: fromToday(1),
      category: ['Orders', 'Exchange', 'Size'],
      tags: ['exchange'],
      fields: [{ label: 'Order number', type: 'text', value: '#40218' }, { label: 'Type', type: 'select', options: ORDER_TYPES, value: 'Online' }],
      followers: ['Chloe Huang'],
      conversationId: 'daniel',
      contactId: 'daniel',
      channel: 'WhatsApp',
      number: '+1234567890',
      source: 'Manual',
      contactName: 'Daniel Okafor',
      phone: '+44 7700 900 412',
      linkedMessage: { text: 'The jacket I ordered is too small. Can I swap it for a larger size?', at: '01:52' },
      createdAt: '01:54',
      statusSince: daysAgo(0),
      activity: [
        ev('e1', ME, 'created', 'created this ticket', undefined, '01:54'),
        ev('e2', ME, 'assignee', 'assigned this ticket to', ME, '01:58'),
        ev('e3', ME, 'priority', 'set priority to', 'High', '01:59'),
        ev('e4', ME, 'status', 'changed status to', 'In progress', '02:03'),
        cm('c1', 'Chloe Huang', '@Ivy Li size L is in stock at the Bandra store, we can ship from there.', '02:06'),
      ],
    },
    {
      id: 'TKT-1039',
      title: 'Change delivery address on paid order',
      description: 'Wants order #39981 delivered to her office. Check whether it has shipped before changing the address.',
      status: 'Waiting on team',
      statusName: 'Waiting on warehouse',
      priority: 'Urgent',
      assignee: ME,
      followsConversation: false,
      dueAt: fromToday(-1),
      category: ['Orders', 'Delivery', 'Address change'],
      tags: ['address'],
      fields: [{ label: 'Order number', type: 'text', value: '#39981' }, { label: 'Type', type: 'select', options: ORDER_TYPES, value: 'Online' }],
      followers: ['Jeff He'],
      conversationId: 'mira',
      contactId: 'mira',
      channel: 'WhatsApp',
      number: '+1234567890',
      source: 'Manual',
      contactName: 'Mira Kapoor',
      phone: '+91 98201 33456',
      linkedMessage: { text: 'I paid for order #39981 but need it delivered to my office instead.', at: '00:41' },
      createdAt: '00:47',
      statusSince: daysAgo(0),
      note: { text: 'Warehouse is checking whether #39981 has left Bhiwandi. Don’t change the address until they confirm.', by: 'Jeff He', at: '00:58' },
      activity: [
        ev('e1', ME, 'created', 'created this ticket', undefined, '00:47'),
        ev('e2', ME, 'assignee', 'assigned this ticket to', ME, '00:47'),
        ev('e3', ME, 'status', 'changed status to', 'Waiting on warehouse', '00:52'),
        cm('c1', ME, '@Jeff He can the warehouse confirm whether #39981 has left?', '00:52'),
        cm('c2', 'Jeff He', 'Warehouse says it left yesterday, tracking to follow.', '01:04'),
      ],
    },
    {
      id: 'TKT-1037',
      title: 'Move appointment to a later slot',
      description: 'Asked to move her appointment and got no reply for an hour.',
      status: 'Waiting on customer',
      priority: 'Normal',
      assignee: 'Support team',
      followsConversation: false,
      dueAt: fromToday(3),
      category: ['Bookings', 'Appointment', 'Reschedule'],
      tags: ['booking'],
      fields: [{ label: 'Order number', type: 'text', value: '' }, { label: 'Type', type: 'select', options: ORDER_TYPES, value: '' }],
      followers: [],
      conversationId: 'helena',
      contactId: 'helena',
      channel: 'WhatsApp',
      number: '+1234567890',
      source: 'Manual',
      contactName: 'Helena Brooks',
      phone: '+1 415 555 0199',
      linkedMessage: { text: 'Hello? Is anyone there? I asked to move my appointment an hour ago.', at: 'Yesterday' },
      createdAt: 'Yesterday',
      statusSince: daysAgo(1),
      activity: [
        ev('e1', 'Nhi Luong', 'created', 'created this ticket', undefined, 'Yesterday'),
        ev('e2', 'Nhi Luong', 'status', 'changed status to', 'Waiting on customer', 'Yesterday'),
      ],
    },
    {
      id: 'TKT-1030',
      title: 'Resend last month’s invoice',
      description: '',
      status: 'Solved',
      priority: 'Low',
      assignee: 'Jeff He',
      followsConversation: false,
      dueAt: null,
      category: ['Billing', 'Invoice', 'Resend'],
      tags: ['invoice'],
      fields: [{ label: 'Order number', type: 'text', value: '' }, { label: 'Type', type: 'select', options: ORDER_TYPES, value: '' }],
      followers: [],
      conversationId: 'zhongnuo',
      contactId: 'zhongnuo',
      channel: 'WhatsApp',
      number: '+1234567890',
      source: 'Manual',
      contactName: 'Zhongnuo Yan',
      phone: '+86 138 0013 8000',
      linkedMessage: { text: 'Can you resend the invoice for last month?', at: '23:10' },
      createdAt: '23:11',
      statusSince: daysAgo(1),
      activity: [
        ev('e1', 'Jeff He', 'created', 'created this ticket', undefined, '23:11'),
        ev('e2', 'Jeff He', 'status', 'changed status to', 'Solved', '23:12'),
      ],
    },
    {
      id: 'TKT-1036',
      title: 'Add GST number to invoice',
      description: 'Needs the GST number on the invoice for order #39981 to claim it as a business expense.',
      status: 'Waiting on customer',
      priority: 'Low',
      assignee: 'Chloe Huang',
      followsConversation: false,
      dueAt: fromToday(4),
      category: ['Billing', 'Invoice', 'Correction'],
      tags: ['invoice'],
      fields: [{ label: 'Order number', type: 'text', value: '#39981' }, { label: 'Type', type: 'select', options: ORDER_TYPES, value: 'Online' }],
      followers: [],
      conversationId: 'mira',
      contactId: 'mira',
      channel: 'WhatsApp',
      number: '+1234567890',
      source: 'Manual',
      contactName: 'Mira Kapoor',
      phone: '+91 98201 33456',
      linkedMessage: { text: 'Can you also add our GST number to the invoice?', at: '00:44' },
      createdAt: '00:48',
      statusSince: daysAgo(1),
      activity: [
        ev('e1', 'Chloe Huang', 'created', 'created this ticket', undefined, '00:48'),
        ev('e2', 'Chloe Huang', 'status', 'changed status to', 'Waiting on customer', '00:55'),
      ],
    },
    {
      id: 'TKT-1012',
      title: 'Refund for damaged saree',
      description: 'Saree arrived with a tear near the border. Full refund issued.',
      status: 'Closed',
      priority: 'Normal',
      assignee: 'Nhi Luong',
      followsConversation: false,
      dueAt: null,
      category: ['Billing', 'Refund', 'Full'],
      tags: [],
      fields: [{ label: 'Order number', type: 'text', value: '#37120' }, { label: 'Type', type: 'select', options: ORDER_TYPES, value: 'Online' }],
      followers: [],
      conversationId: 'mira',
      contactId: 'mira',
      channel: 'WhatsApp',
      number: '+1234567890',
      source: 'Manual',
      contactName: 'Mira Kapoor',
      phone: '+91 98201 33456',
      linkedMessage: { text: 'The saree I received is torn near the border.', at: '18 Nov' },
      createdAt: '18 Nov',
      statusSince: daysAgo(22),
      activity: [
        ev('e1', 'Nhi Luong', 'created', 'created this ticket', undefined, '18 Nov'),
        ev('e2', SYSTEM, 'status', 'changed status to', 'Closed', '19 Nov'),
      ],
    },
    {
      id: 'TKT-1008',
      title: 'Wrong colour delivered',
      description: 'Ordered navy, received black. Exchanged.',
      status: 'Closed',
      priority: 'Normal',
      assignee: 'Jeff He',
      followsConversation: false,
      dueAt: null,
      category: ['Orders', 'Exchange', 'Colour'],
      tags: ['exchange'],
      fields: [{ label: 'Order number', type: 'text', value: '#36544' }, { label: 'Type', type: 'select', options: ORDER_TYPES, value: 'Online' }],
      followers: [],
      conversationId: 'daniel',
      contactId: 'daniel',
      channel: 'WhatsApp',
      number: '+1234567890',
      source: 'Manual',
      contactName: 'Daniel Okafor',
      phone: '+44 7700 900 412',
      linkedMessage: { text: 'I ordered the navy shirt but got a black one.', at: '12 Nov' },
      createdAt: '12 Nov',
      statusSince: daysAgo(23),
      activity: [
        ev('e1', 'Jeff He', 'created', 'created this ticket', undefined, '12 Nov'),
        ev('e2', 'Jeff He', 'status', 'changed status to', 'Solved', '14 Nov'),
        ev('e3', SYSTEM, 'status', 'changed status to', 'Closed', '18 Nov'),
      ],
    },
  ];
}

// --- Views -------------------------------------------------------------------

export const TICKET_VIEWS = ['My open', 'All open', 'Unassigned', 'Overdue', 'All tickets', 'Solved', 'Archived'] as const;
export type TicketView = typeof TICKET_VIEWS[number];

export const isOverdue = (t: Ticket) => !!t.dueAt && isOpen(t.status) && t.dueAt.getTime() < Date.now();

export function inView(t: Ticket, view: TicketView): boolean {
  // Deleted tickets leave every view; Undo right after deleting restores them (R1.6).
  if (t.deleted) return false;
  switch (view) {
    case 'My open': return t.assignee === ME && isOpen(t.status);
    case 'All open': return isOpen(t.status);
    case 'Unassigned': return !t.assignee && isOpen(t.status);
    case 'Overdue': return isOverdue(t);
    case 'Solved': return t.status === 'Solved';
    // Archived tickets, until they close or are unarchived (R1.6).
    case 'Archived': return !!t.noActionNeeded;
    default: return true;
  }
}

/** "Due today", "Due 12 Dec", "Overdue 1d". */
export function dueLabel(t: Ticket): string | null {
  if (!t.dueAt) return null;
  const days = Math.round((startOfDay(t.dueAt) - startOfDay(new Date())) / day);
  if (isOverdue(t)) return `Overdue ${Math.max(1, -days)}d`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due ${t.dueAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
}

function startOfDay(d: Date) {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c.getTime();
}

/** One letter, as on the inbox's avatars: "Ivy Li" → "I". */
export const initials = (name: string) => name.trim().charAt(0).toUpperCase();

export const nowLabel = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** The number the next ticket gets, e.g. "TKT-1043". */
export const nextTicketId = (tickets: Ticket[]) =>
  `TKT-${Math.max(0, ...tickets.map((t) => Number(t.id.replace('TKT-', '')) || 0)) + 1}`;

// --- Lifecycle -----------------------------------------------------------------

/**
 * Applies an edit. Entering a new status category restarts its timers (R1.5),
 * and reopening a ticket takes it out of the archive (R1.6).
 */
export function applyPatch(t: Ticket, patch: Partial<Ticket>): Ticket {
  const next = { ...t, ...patch };
  if (patch.status && patch.status !== t.status) {
    next.statusSince = patch.statusSince ?? new Date();
    next.timerDays = patch.status === 'Waiting on customer' ? AUTO_SOLVE_DAYS ?? undefined : patch.status === 'Solved' ? AUTO_CLOSE_DAYS : undefined;
    if (isOpen(patch.status)) next.noActionNeeded = false;
  }
  return next;
}

const sysEvent = (t: Ticket, action: string, value: string, at: string): TicketEvent =>
  ({ kind: 'event', id: `e${t.id}${action}${value}${Math.random().toString(36).slice(2, 6)}`, by: SYSTEM, icon: 'status', action, value, at });

/** What the system did when the timers ran, for notifications. */
export type TimerChange = { ticket: Ticket; to: 'Solved' | 'Closed' };

/**
 * Runs the auto-solve and auto-close timers as of `now` (R1.5): tickets waiting
 * on the customer solve after AUTO_SOLVE_DAYS without a reply; solved ones close
 * after AUTO_CLOSE_DAYS. A ticket that solves here starts its close timer at once.
 */
export function runTimers(tickets: Ticket[], now: Date): { tickets: Ticket[]; changes: TimerChange[] } {
  const changes: TimerChange[] = [];
  const at = shortDate(now);
  const next = tickets.map((t) => {
    if (t.deleted) return t;
    let x = t;
    const solve = autoSolveOn(x);
    if (solve && solve <= now) {
      x = { ...x, status: 'Solved', statusName: undefined, statusSince: solve, timerDays: undefined,
        activity: [...x.activity, sysEvent(x, `solved this ticket after ${solveDays(t)} days without a reply`, '', at)] };
      changes.push({ ticket: x, to: 'Solved' });
    }
    const close = autoCloseOn(x);
    if (close && close <= now) {
      x = { ...x, status: 'Closed', statusName: undefined, statusSince: close,
        activity: [...x.activity, sysEvent(x, 'changed status to', 'Closed', at)] };
      changes.push({ ticket: x, to: 'Closed' });
    }
    return x;
  });
  return { tickets: next, changes };
}

// --- Notifications (R1.7) ------------------------------------------------------

export interface TicketNotification {
  id: string;
  ticketId: string;
  /** Who did it; the system for timers and customer replies. */
  by: string;
  /** "assigned #1041 to you", without the actor. */
  text: string;
  at: string;
  read: boolean;
}

/** People who hear about a ticket: its assignee and followers. */
export const watchersOf = (t: Ticket) => [...new Set([t.assignee, ...t.followers].filter(Boolean) as string[])];

export function sampleNotifications(): TicketNotification[] {
  return [
    { id: 'n1', ticketId: 'TKT-1039', by: 'Jeff He', text: 'commented on #1039: “Warehouse says it left yesterday, tracking to follow.”', at: '01:04', read: false },
    { id: 'n2', ticketId: 'TKT-1039', by: SYSTEM, text: '#1039 is past its due date', at: '00:00', read: false },
    { id: 'n3', ticketId: 'TKT-1041', by: 'Chloe Huang', text: 'assigned #1041 to you', at: 'Yesterday', read: true },
  ];
}

// --- Settings › Tickets ----------------------------------------------------------
// What admins set up. Kept in a small store so every screen reads the same
// values; the exports above (STATUS_OPTIONS, CATEGORIES, TICKET_TAGS, FIELDS,
// AUTO_SOLVE_DAYS, AUTO_CLOSE_DAYS) are recomputed from it on each change.

export type StatusDef = { id: string; name: string; category: TicketStatus; description?: string; isDefault: boolean; enabled: boolean };
export type CategoryNode = { id: string; name: string; enabled: boolean; children: CategoryNode[] };
export type TagDef = { id: string; name: string; enabled: boolean };
// The same types as contact custom attributes (R9.8).
export type FieldType = 'text' | 'longtext' | 'number' | 'decimal' | 'date' | 'datetime' | 'select' | 'multiselect' | 'yesno' | 'url';
export type FieldDef = { id: string; label: string; type: FieldType; options: string[]; enabled: boolean };
/** Built-in attributes that can be required (R9.7); custom fields are required by their label. */
export const BUILT_IN_REQUIRABLE = ['Title', 'Category', 'Assignee', 'Priority', 'Ticket tags'] as const;

export interface TicketConfig {
  /** R1.13: the current ticket's assignee stays the conversation's. On by default. */
  followConversation: boolean;
  /** R3.3: a ticket for every new conversation. Off by default. */
  ticketPerConversation: boolean;
  autoSolveDays: number | null;
  autoCloseDays: number;
  statuses: StatusDef[];
  categories: CategoryNode[];
  tags: TagDef[];
  fields: FieldDef[];
  /** Attribute names, built-in or custom field labels (R9.7). */
  requiredToCreate: string[];
  requiredToSolve: string[];
}

export const AUTO_SOLVE_OPTIONS = [null, 1, 2, 3, 5, 7, 14] as const;
export const AUTO_CLOSE_OPTIONS = [1, 2, 3, 4, 5, 7, 14, 21, 28] as const;
/** Categories that take custom statuses; New and Closed are the system's. */
export const CUSTOMIZABLE: TicketStatus[] = ['In progress', 'Waiting on customer', 'Waiting on team', 'Solved'];
export const MAX_CUSTOM_STATUSES = 30;
export const FIELD_TYPE_LABEL: Record<FieldType, string> = {
  text: 'Text', longtext: 'Long text', number: 'Number', decimal: 'Decimal', date: 'Date', datetime: 'Date and time',
  select: 'Drop-down', multiselect: 'Multi-select', yesno: 'Yes / no', url: 'URL',
};

let uid = 0;
export const configId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(uid++).toString(36)}`;
const node = (name: string, children: CategoryNode[] = [], enabled = true): CategoryNode => ({ id: configId('cat'), name, enabled, children });

export function defaultTicketConfig(): TicketConfig {
  return {
    followConversation: true,
    ticketPerConversation: false,
    autoSolveDays: 3,
    autoCloseDays: 4,
    statuses: [
      { id: 's-new', name: 'New', category: 'New', isDefault: true, enabled: true },
      { id: 's-prog', name: 'In progress', category: 'In progress', isDefault: true, enabled: true },
      { id: 's-wc', name: 'Waiting on customer', category: 'Waiting on customer', isDefault: true, enabled: true },
      { id: 's-pay', name: 'Waiting on payment', category: 'Waiting on customer', description: 'Customer still has to pay', isDefault: false, enabled: true },
      { id: 's-wt', name: 'Waiting on team', category: 'Waiting on team', isDefault: true, enabled: true },
      { id: 's-wh', name: 'Waiting on warehouse', category: 'Waiting on team', description: 'Warehouse has to check or ship', isDefault: false, enabled: true },
      { id: 's-sol', name: 'Solved', category: 'Solved', isDefault: true, enabled: true },
      { id: 's-closed', name: 'Closed', category: 'Closed', isDefault: true, enabled: true },
    ],
    categories: [
      node('Orders', [
        node('Bulk order', [node('Quote'), node('Sample request')]),
        node('Exchange', [node('Size'), node('Colour'), node('Damaged item')]),
        node('Delivery', [node('Address change'), node('Delayed'), node('Not received')]),
      ]),
      node('Bookings', [node('Appointment', [node('Reschedule'), node('Cancel'), node('No response')])]),
      node('Billing', [node('Invoice', [node('Resend'), node('Correction')]), node('Refund', [node('Full'), node('Partial')])]),
    ],
    tags: ['wholesale', 'exchange', 'vip', 'address', 'escalated', 'invoice', 'booking'].map((name) => ({ id: configId('tag'), name, enabled: true })),
    fields: [
      { id: 'f-order', label: 'Order number', type: 'text', options: [], enabled: true },
      { id: 'f-type', label: 'Type', type: 'select', options: ORDER_TYPES, enabled: true },
    ],
    requiredToCreate: [],
    requiredToSolve: [],
  };
}

/** Custom fields that are on, in order. */
export let FIELDS: FieldDef[] = [];
let config: TicketConfig = defaultTicketConfig();
const listeners = new Set<() => void>();

function applyConfig(c: TicketConfig) {
  config = c;
  const order = TICKET_STATUSES;
  STATUS_OPTIONS = c.statuses
    .filter((s) => s.enabled && CUSTOMIZABLE.includes(s.category))
    .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category) || Number(b.isDefault) - Number(a.isDefault))
    .map(({ name, category, description, isDefault }) => ({ name, category, description, isDefault }));
  const on = (n: CategoryNode[]) => n.filter((x) => x.enabled);
  CATEGORIES = Object.fromEntries(on(c.categories).map((l1) => [l1.name, Object.fromEntries(on(l1.children).map((l2) => [l2.name, on(l2.children).map((l3) => l3.name)]))]));
  TICKET_TAGS = c.tags.filter((t) => t.enabled).map((t) => t.name);
  FIELDS = c.fields.filter((f) => f.enabled);
  AUTO_SOLVE_DAYS = c.autoSolveDays;
  AUTO_CLOSE_DAYS = c.autoCloseDays;
  listeners.forEach((l) => l());
}
applyConfig(config);

export const getTicketConfig = () => config;
export const setTicketConfig = (fn: (c: TicketConfig) => TicketConfig) => applyConfig(fn(config));
export const resetTicketConfig = () => applyConfig(defaultTicketConfig());
export const subscribeTicketConfig = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** The name a status category's default status goes by; admins can rename it (R1.9). */
export function defaultStatusName(category: TicketStatus): string {
  return config.statuses.find((s) => s.category === category && s.isDefault)?.name ?? category;
}

/** Built-in attributes and custom fields that are on, as the required-field table lists them. */
export const requirableAttributes = () => [...BUILT_IN_REQUIRABLE, ...FIELDS.map((f) => f.label)];

/** What a new or solving ticket is missing (R9.7). Turned-off fields aren't checked. */
export function missingRequired(
  t: { title: string; category: Ticket['category']; assignee: string | null; priority: TicketPriority | null; tags: string[]; fields: TicketField[] },
  when: 'create' | 'solve',
): string[] {
  const live = requirableAttributes();
  const list = (when === 'create' ? config.requiredToCreate : config.requiredToSolve).filter((a) => live.includes(a));
  return list.filter((a) => {
    switch (a) {
      case 'Title': return !t.title.trim();
      case 'Category': return !t.category[0];
      case 'Assignee': return !t.assignee;
      case 'Priority': return !t.priority;
      case 'Ticket tags': return t.tags.length === 0;
      default: return !(t.fields.find((f) => f.label === a)?.value ?? '').trim();
    }
  });
}
export const isRequired = (attr: string, when: 'create' | 'solve') =>
  (when === 'create' ? config.requiredToCreate : config.requiredToSolve).includes(attr);

/** Tickets that use a category path (any level below it counts). */
export const categoryUse = (tickets: Ticket[], path: string[]) =>
  tickets.filter((t) => !t.deleted && path.every((p, i) => t.category[i] === p)).length;
