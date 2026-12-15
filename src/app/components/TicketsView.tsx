import React, { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Archive, ArchiveRestore, ArrowUpRight, Lock, CalendarDays, Download, Check, ChevronDown, CircleDot, ClipboardPen, Flag, Filter, FolderTree, Info, MessageSquare, MoreHorizontal, PanelLeft, PanelRight, Pencil, Plus, Reply, RotateCcw, Search, StickyNote, Tag, Ticket as Ticket_, Trash2, UserRound, Users, X } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { showInfoToast, showSuccessToast } from './HarmonyToast';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import { Button } from './ui/button';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from './ui/command';
import NewMessageIconContainer from '../imports/NewMessageIconContainer';
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from './ui/select';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from './ui/resizable';
import { ChatBubble } from './ChatBubble';
import { ChatComposer } from './ChatComposer';
import { AssigneeList } from './AssigneeMenu';
import { FilterDialog } from './FilterDialog';
import { ExportTicketsDialog } from './ExportTicketsDialog';
import { AstraLogo } from './AstraLogo';
import { AI_AGENTS, ME, TEAMS, TEAMMATES, Assignee } from '../lib/aiInbox';
import { getTicketConfig,
  CATEGORIES, NUMBERS, blankFields, PRIORITY_COLOR, STATUS_OPTIONS, STATUS_STYLE, TICKET_PRIORITIES, TICKET_TAGS, statusName,
  ActivityItem, EventIcon, isOpen, Ticket, TicketComment, TicketField, TicketEvent, TicketPriority, TicketStatus, dueLabel, isOverdue, nowLabel,
  applyPatch, autoCloseOn, autoSolveOn, shortDate, FIELDS, FieldDef, defaultStatusName, isRequired, missingRequired,
} from '../data/tickets';

// Tickets in the Team Inbox: the list, the ticket itself, and its properties,
// in the same three resizable columns as conversations.

const HEADER = 'h-[56px] shrink-0 flex items-center border-b border-[var(--wati-border-default)]';

// --- Small shared bits -----------------------------------------------------------

export function StatusBadge({ status, name }: { status: TicketStatus; name?: string }) {
  // Same shape as the conversation row's status label.
  return (
    <span className={`inline-flex min-w-0 max-w-full items-center rounded px-2 py-0.5 text-[12px] leading-[16px] font-medium whitespace-nowrap ${STATUS_STYLE[status]}`}>
      <span className="truncate">{name ?? status}</span>
    </span>
  );
}

/**
 * A ticket's status as one 16px glyph, for scanning a list: an empty dashed
 * circle when new, half-filled in progress, a clock while waiting, and a check
 * once solved (green) or closed (grey). The name shows on hover.
 */
export function StatusIcon({ status, label = status, className = 'size-4' }: { status: TicketStatus; label?: string; className?: string }) {
  const svg = (children: React.ReactNode) => (
    <svg viewBox="0 0 16 16" fill="none" className={`shrink-0 ${className}`} role="img" aria-label={label}>
      <title>{label}</title>
      {children}
    </svg>
  );
  switch (status) {
    case 'New':
      return svg(<circle cx="8" cy="8" r="6.25" stroke="var(--wati-link-default)" strokeWidth="1.5" strokeDasharray="2.6 2" />);
    case 'In progress':
      return svg(<>
        <circle cx="8" cy="8" r="6.25" stroke="var(--wati-surface-warning-default)" strokeWidth="1.5" />
        <path d="M8 4a4 4 0 0 1 0 8z" fill="var(--wati-surface-warning-default)" />
      </>);
    case 'Waiting on customer':
    case 'Waiting on team':
      return svg(<>
        <circle cx="8" cy="8" r="6.25" stroke="var(--wati-icons-subtle)" strokeWidth="1.5" />
        <path d="M8 5v3.2l2 1.3" stroke="var(--wati-icons-subtle)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case 'Solved':
    case 'Closed': {
      const fill = status === 'Solved' ? 'var(--wati-surface-success-default)' : 'var(--wati-text-disabled)';
      return svg(<>
        <circle cx="8" cy="8" r="7" fill={fill} />
        <path d="M5.2 8.2l1.9 1.9 3.7-3.9" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    }
  }
}

function PriorityMark({ priority, withLabel = false }: { priority: TicketPriority; withLabel?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-[6px] text-[12px] text-[var(--wati-text-subtitle)]" title={`${priority} priority`}>
      <span className="size-[8px] rounded-full shrink-0" style={{ backgroundColor: PRIORITY_COLOR[priority] }} />
      {withLabel && priority}
    </span>
  );
}

/** The assignee on a list row, by name at the row's end, or Unassigned. */
function AssigneeName({ name }: { name: string | null }) {
  return (
    <span title={name ?? 'Unassigned'} className={`ml-auto min-w-0 truncate text-right text-[12px] leading-[16px] ${name ? 'text-[var(--wati-text-subtitle)]' : 'text-[var(--wati-text-disabled)]'}`}>
      {name ?? 'Unassigned'}
    </span>
  );
}

/** "@Ivy Li" shown as a mention. */
function withMentions(text: string) {
  const names = TEAMMATES.join('|');
  return text.split(new RegExp(`(@(?:${names}))`)).map((part, i) =>
    part.startsWith('@') && TEAMMATES.some((n) => part === `@${n}`)
      ? <span key={i} className="font-medium text-[var(--wati-link-default)]">{part}</span>
      : part,
  );
}

// --- Left: the list ---------------------------------------------------------------

function TicketRow({ ticket, selected, onClick }: { ticket: Ticket; selected: boolean; onClick: () => void }) {
  const due = dueLabel(ticket);
  return (
    // Selected and divider styles match the conversation row.
    <div
      onClick={onClick}
      className={`relative cursor-pointer transition-colors hover:bg-gray-50 ${selected ? 'border-l-4' : ''}`}
      style={selected ? { backgroundColor: 'var(--wati-surface-primary-subtle)', borderLeftColor: 'var(--wati-border-primary-default)' } : { backgroundColor: 'var(--wati-surface-default)' }}
    >
      <div className="flex gap-[10px] p-[12px]">
        {/* Status leads the row, lined up with the title */}
        <span className="mt-[2px] flex h-4 items-center"><StatusIcon status={ticket.status} label={statusName(ticket)} /></span>
        <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 truncate text-[14px] leading-[20px] font-medium text-[var(--wati-text-title)]">{ticket.title}</p>
            <span className="shrink-0 text-[12px] leading-[20px] text-[var(--wati-text-disabled)]">{ticket.createdAt}</span>
          </div>
          <p className="truncate text-[12px] leading-[16px] text-[var(--wati-text-subtitle)]">
            {ticket.contactName} · {ticket.id}
          </p>
          <div className="flex items-center gap-[10px]">
            <PriorityMark priority={ticket.priority} withLabel />
            {isOverdue(ticket) && due && (
              <span className="shrink-0 text-[12px] font-medium whitespace-nowrap text-[var(--wati-text-error-default)]">{due}</span>
            )}
            {/* Who has it, by name, at the row's end; a long name truncates. */}
            <AssigneeName name={ticket.assignee} />
          </div>
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-px" style={{ backgroundColor: 'var(--wati-border-subtle)' }} />
    </div>
  );
}

const LIST_ICON = 'h-8 w-8 p-0 text-[var(--wati-text-subtitle)] hover:text-[var(--wati-text-title)]';

function TicketList({
  tickets, title, selectedId, onSelect, onToggleSidebar, onNew, onSaveView,
}: {
  onSaveView?: (name: string, filters: Segment[], oldFirst: boolean) => void;
  tickets: Ticket[];
  title: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleSidebar: () => void;
  onNew: () => void;
}) {
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState<'All' | 'Urgent'>('All');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<Segment[]>([]);
  const [oldestFirst, setOldestFirst] = useState(false);
  const [exporting, setExporting] = useState(false);
  const filtering = filters.some((f) => f.operation);
  const q = query.trim().toLowerCase();
  const matched = tickets
    .filter((t) => chip === 'All' || t.priority === 'Urgent')
    .filter((t) => matchesFilters(t, filters))
    .filter((t) => !q || [t.title, t.id, t.contactName].some((s) => s.toLowerCase().includes(q)));
  const shown = oldestFirst ? [...matched].reverse() : matched;

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      {/* Header, as in the conversation list */}
      <div className={`${HEADER} justify-between px-4`}>
        {searching ? (
          <div className="flex w-full items-center gap-2">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tickets"
              className="flex-1 min-w-0 outline-none text-sm placeholder:text-[var(--wati-text-disabled)]"
            />
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => { setSearching(false); setQuery(''); }} aria-label="Close search">
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center space-x-3 min-w-0">
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onToggleSidebar} aria-label="Toggle sidebar">
                <PanelLeft className="w-4 h-4" />
              </Button>
              <div className="flex flex-col min-w-0">
                <h2 className="text-sm font-semibold text-gray-900 truncate">{title}</h2>
                <p className="text-xs text-[var(--wati-text-caption)] whitespace-nowrap">{tickets.length} {tickets.length === 1 ? 'Ticket' : 'Tickets'}</p>
              </div>
            </div>
            <div className="flex items-center">
              {/* Search, filter and export share one look; New ticket keeps the green plus */}
              <Button variant="ghost" size="sm" className={LIST_ICON} onClick={() => setSearching(true)} aria-label="Search tickets" title="Search">
                <Search className="size-4" />
              </Button>
              <Button variant="ghost" size="sm" className={`${LIST_ICON} relative`} onClick={() => setFilterOpen(true)} aria-label="Filter tickets" title="Filter">
                <Filter className="size-4" />
                {filtering && <div className="absolute top-[5px] right-[5px] size-[6px] bg-red-500 rounded-full" />}
              </Button>
              <Button variant="ghost" size="sm" className={LIST_ICON} onClick={() => setExporting(true)} aria-label="Export tickets" title="Export">
                <Download className="size-4" />
              </Button>
              {/* Same plus as the conversation list's new chat */}
              <button
                type="button"
                onClick={onNew}
                aria-label="New ticket"
                title="New ticket"
                className="h-8 w-8 p-0 transition-all duration-200 hover:shadow-md rounded-md hover:bg-gray-100 flex items-center justify-center"
              >
                <div className="w-6 h-6"><NewMessageIconContainer /></div>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Same chips as the conversation list */}
      <div className="flex items-center gap-2 px-4 py-3 bg-white">
        {(['All', 'Urgent'] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setChip(c)}
            className={`shrink-0 whitespace-nowrap px-2 py-[2px] rounded-full text-xs font-medium transition-colors border ${
              chip === c
                ? 'bg-[var(--wati-surface-primary-default)] text-white border-[var(--wati-border-primary-default)]'
                : 'bg-white text-[var(--wati-text-body)] border-[var(--wati-border-hover)] hover:bg-[var(--wati-surface-subtle)]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {shown.map((t) => (
          <TicketRow key={t.id} ticket={t} selected={t.id === selectedId} onClick={() => onSelect(t.id)} />
        ))}
        <FilterDialog
          isOpen={filterOpen}
          onClose={() => setFilterOpen(false)}
          onApply={(segs, oldFirst, save, name) => {
            // Saved as a custom filter: it joins the side nav and opens there.
            if (save && name?.trim() && onSaveView) { setFilters([]); setOldestFirst(false); onSaveView(name.trim(), segs, oldFirst); return; }
            setFilters(segs); setOldestFirst(oldFirst);
          }}
          title="Filter Tickets"
          attributes={FILTER_ATTRIBUTES}
          valuesFor={filterValues()}
          oldFirstLabel="Show old tickets first"
          allowSave={!!onSaveView}
        />
        <ExportTicketsDialog open={exporting} onOpenChange={setExporting} view={title} inView={tickets} inList={shown} />
        {shown.length === 0 && (
          <div className="flex items-center justify-center h-32 text-sm text-[var(--wati-text-caption)]">{chip === 'Urgent' ? 'No urgent tickets' : 'No tickets'}</div>
        )}
      </div>
    </div>
  );
}

/**
 * Followers sit at the top of the ticket page (PRD R1 screens): their avatars,
 * which open the list to add or remove colleagues, and Follow / Following for you.
 */
function Followers({ ticket, onChange }: { ticket: Ticket; onChange: (patch: Partial<Ticket>) => void }) {
  const [open, setOpen] = useState(false);
  const following = ticket.followers.includes(ME);
  const set = (followers: string[]) => onChange({ followers });
  return (
    // One control: the followers and Follow sit together, sharing a hover.
    <div className="group flex h-7 items-center shrink-0 rounded-md hover:bg-[var(--wati-surface-subtle)]">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          {/* How many follow it; no initials avatars, as elsewhere in Wati */}
          <button type="button" className="flex h-7 items-center gap-1 rounded-l-md pl-[8px] pr-[2px] text-[14px] tabular-nums text-[var(--wati-text-subtitle)]" aria-label="Followers" title="Followers">
            <Users className="size-[15px] text-[var(--wati-text-caption)]" />
            {ticket.followers.length > 0 && ticket.followers.length}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[240px] p-2">
          <p className="px-1 pb-1 text-xs font-medium text-[var(--wati-text-caption)]">Followers</p>
          {ticket.followers.map((f) => (
            <div key={f} className="flex items-center gap-2 rounded px-1 py-1 text-sm">
              <span className="flex-1 truncate">{f === ME ? `${f} (you)` : f}</span>
              <button type="button" onClick={() => set(ticket.followers.filter((x) => x !== f))} className="rounded p-[2px] text-[var(--wati-text-caption)] hover:bg-[var(--wati-surface-subtle)]" aria-label={`Remove ${f}`}>
                <X className="size-3" />
              </button>
            </div>
          ))}
          <div className="pt-1">
            <AddFromList label="Add follower" options={TEAMMATES.filter((t) => !ticket.followers.includes(t))} onPick={(t) => set([...ticket.followers, t])} />
          </div>
        </PopoverContent>
      </Popover>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 rounded-l-none pl-[6px] pr-2 text-[14px] text-[var(--wati-text-subtitle)] hover:bg-transparent hover:text-[var(--wati-text-title)]"
        onClick={() => set(following ? ticket.followers.filter((x) => x !== ME) : [...ticket.followers, ME])}
      >
        {following ? 'Following' : 'Follow'}
      </Button>
    </div>
  );
}

/** What the ticket list can be filtered by (PRD R6), in the inbox's filter dialog. */
const opt = (v: string) => ({ value: v, label: v });
const FILTER_ATTRIBUTES = ['Status', 'Assignee', 'Priority', 'Category', 'Ticket tag', 'Type'].map(opt);
const filterValues = (): Record<string, { value: string; label: string }[]> => ({
  Status: [defaultStatusName('New'), ...STATUS_OPTIONS.map((o) => o.name), defaultStatusName('Closed')].map(opt),
  Assignee: ['Unassigned', ...TEAMS, ...TEAMMATES].map(opt),
  Priority: TICKET_PRIORITIES.map(opt),
  Category: [...Object.keys(CATEGORIES), 'Uncategorized'].map(opt),
  'Ticket tag': TICKET_TAGS.map(opt),
  Type: ['Online', 'In store', 'Phone'].map(opt),
});
export type Segment = { attribute: string; operation: string; value: string };

/** Picks of one kind are OR'd, different kinds AND'd. The picked value sits in `operation`, as the dialog stores it. */
export function matchesFilters(t: Ticket, segments: Segment[]) {
  const value = (attr: string): string[] => {
    switch (attr) {
      case 'Status': return [statusName(t)];
      case 'Assignee': return [t.assignee ?? 'Unassigned'];
      case 'Priority': return [t.priority];
      case 'Category': return [t.category[0] ?? 'Uncategorized'];
      case 'Ticket tag': return t.tags;
      case 'Type': return [t.fields.find((f) => f.label === 'Type')?.value ?? ''];
      default: return [];
    }
  };
  const byAttr = new Map<string, string[]>();
  for (const s of segments) if (s.operation) byAttr.set(s.attribute, [...(byAttr.get(s.attribute) ?? []), s.operation]);
  return [...byAttr].every(([attr, picks]) => value(attr).some((v) => picks.includes(v)));
}

// --- Middle: the ticket -------------------------------------------------------------
// One column, everything left-aligned: the customer's message, then events as
// single lines and comments as cards, oldest first. The comment box stays out
// of the way until it's asked for.

const EVENT_ICON: Record<EventIcon, React.ComponentType<{ className?: string }>> = {
  created: Ticket_,
  status: CircleDot,
  assignee: UserRound,
  priority: Flag,
  due: CalendarDays,
  category: FolderTree,
  reply: Reply,
  note: StickyNote,
  deleted: Trash2,
  restored: RotateCcw,
};

const who = (name: string) => (name === ME ? 'You' : name);
const isAgent = (name: string) => Object.values(AI_AGENTS).some((a) => a.name === name);

// The ticket is the parent: title, description and the message it was raised
// from. Its activity hangs off a thread line below: events as single lines,
// comments as plain cards. Nothing in the activity competes with the ticket.

/** The 20px slot on the thread line that every activity item starts with. */
function ThreadSlot({ children }: React.PropsWithChildren) {
  return <span className="relative z-10 size-[20px] shrink-0 flex items-center justify-center bg-white">{children}</span>;
}

function EventRow({ event }: { event: TicketEvent }) {
  const Icon = EVENT_ICON[event.icon];
  return (
    <div className="flex items-center gap-[10px] py-[4px] text-xs text-[var(--wati-text-subtitle)]">
      <ThreadSlot>
        {isAgent(event.by) ? <AstraLogo className="size-[13px]" variant="brand" /> : <Icon className="size-[14px] text-[var(--wati-text-caption)]" />}
      </ThreadSlot>
      <p className="min-w-0 truncate">
        <span className="font-medium text-[var(--wati-text-title)]">{who(event.by)}</span> {event.action}
        {event.value && <span className="font-medium text-[var(--wati-text-title)]"> {event.value}</span>}
      </p>
      <span className="shrink-0 text-[var(--wati-text-caption)] tabular-nums">· {event.at}</span>
    </div>
  );
}

/** A comment. Your own can be edited or deleted while the ticket isn't closed (R1.12). */
function CommentRow({ comment, onEdit, onDelete }: { comment: TicketComment; onEdit?: (text: string) => void; onDelete?: () => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.text);
  const save = () => {
    const text = draft.trim();
    if (text && text !== comment.text) onEdit?.(text);
    setEditing(false);
  };
  return (
    <div className="group flex items-start py-[6px]">
      <div className="min-w-0 flex-1 rounded-[10px] border border-[var(--wati-border-default)] bg-white px-3 py-2">
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-xs text-[var(--wati-text-caption)]">
            <span className="font-medium text-[var(--wati-text-title)]">{who(comment.by)}</span> · <span className="tabular-nums">{comment.at}</span>
            {comment.edited && <span> · Edited</span>}
          </p>
          {onEdit && onDelete && !editing && (
            <span className="flex shrink-0 items-center gap-[2px] opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              <button type="button" onClick={() => { setDraft(comment.text); setEditing(true); }} aria-label="Edit comment" title="Edit"
                className="flex size-[24px] items-center justify-center rounded-[6px] text-[var(--wati-text-caption)] hover:bg-[var(--wati-surface-subtle)] hover:text-[var(--wati-text-body)]">
                <Pencil className="size-[13px]" />
              </button>
              <button type="button" onClick={onDelete} aria-label="Delete comment" title="Delete"
                className="flex size-[24px] items-center justify-center rounded-[6px] text-[var(--wati-text-caption)] hover:bg-[var(--wati-surface-subtle)] hover:text-[var(--wati-text-error-default)]">
                <Trash2 className="size-[13px]" />
              </button>
            </span>
          )}
        </div>
        {editing ? (
          <div className="mt-[4px] flex flex-col gap-2">
            <textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); }
                if (e.key === 'Escape') { e.stopPropagation(); setEditing(false); }
              }}
              rows={Math.max(2, Math.ceil(draft.length / 70))}
              aria-label="Edit comment"
              className="w-full resize-none rounded-md border border-[var(--wati-border-default)] px-2 py-1 text-sm text-[var(--wati-text-body)] outline-none focus:ring-1 focus:ring-[var(--wati-border-primary-default)]"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" onClick={save} disabled={!draft.trim()}>Save</Button>
            </div>
          </div>
        ) : (
          <p className="mt-[2px] text-sm text-[var(--wati-text-body)] whitespace-pre-wrap">{withMentions(comment.text)}</p>
        )}
      </div>
    </div>
  );
}

/** The ticket's note: where things stand now, overwritten as it changes (R1.8). */
function NoteBlock({ ticket, locked, onSave }: { ticket: Ticket; locked: boolean; onSave: (text: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(ticket.note?.text ?? '');
  const save = () => {
    if (draft.trim() !== (ticket.note?.text ?? '')) onSave(draft.trim());
    setEditing(false);
  };
  if (!ticket.note && !editing) {
    if (locked) return null;
    return (
      <button type="button" onClick={() => { setDraft(''); setEditing(true); }}
        className="mt-3 self-start flex items-center gap-[6px] rounded-md -mx-2 px-2 py-1 text-xs font-medium text-[var(--wati-text-subtitle)] hover:bg-[var(--wati-surface-subtle)]">
        <StickyNote className="size-[14px] text-[var(--wati-text-caption)]" /> Add note
      </button>
    );
  }
  // A plain block, like the description: the note is the ticket's current
  // state, edited in place. Label, text and "Edited by" are one block with
  // one hover; yellow is kept for comments (R1.8, R1.12).
  const label = (
    <div className="flex items-center gap-[6px] text-xs text-[var(--wati-text-caption)]">
      <StickyNote className="size-[13px]" />
      <span className="font-medium text-[var(--wati-text-subtitle)]">Note</span>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="flex text-[var(--wati-text-disabled)] transition-colors hover:text-[var(--wati-text-body)]" onClick={(e) => e.stopPropagation()}>
            <Info className="size-3.5" aria-label="Only your team sees this" />
          </span>
        </TooltipTrigger>
        <TooltipContent side="top">Only your team sees this</TooltipContent>
      </Tooltip>
    </div>
  );
  if (editing) {
    return (
      <div className="mt-3 -mx-2 rounded-md bg-[var(--wati-surface-subtle)] px-2 py-[6px]">
        {/* Same box as at rest, with ✕ and ✓ in place of Cancel and Save */}
        <div className="flex items-center gap-2">
          <div className="flex-1">{label}</div>
          <button type="button" onClick={() => setEditing(false)} aria-label="Cancel" title="Cancel (Esc)"
            className="flex size-6 items-center justify-center rounded text-[var(--wati-text-caption)] hover:bg-[var(--wati-surface-hover)] hover:text-[var(--wati-text-title)]">
            <X className="size-4" />
          </button>
          <button type="button" onClick={save} aria-label="Save note" title="Save (⌘↩)"
            className="flex size-6 items-center justify-center rounded text-[var(--wati-text-primary-default)] hover:bg-[var(--wati-surface-primary-subtle)]">
            <Check className="size-4" />
          </button>
        </div>
        <div className="mt-[6px]">
          <textarea
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); }
              if (e.key === 'Escape') { e.stopPropagation(); setEditing(false); }
            }}
            rows={Math.max(2, Math.ceil(draft.length / 80))}
            placeholder="Where this stands now, for whoever picks it up next"
            aria-label="Note"
            className="w-full resize-none rounded-md border border-[var(--wati-border-default)] bg-white px-2 py-[6px] text-sm leading-[20px] text-[var(--wati-text-body)] outline-none placeholder:text-[var(--wati-text-disabled)] focus:border-[var(--wati-border-primary-default)]"
          />
        </div>
      </div>
    );
  }
  return (
    <button type="button" disabled={locked} aria-label="Edit note"
      onClick={() => { setDraft(ticket.note?.text ?? ''); setEditing(true); }}
      className="mt-3 -mx-2 block w-[calc(100%+16px)] rounded-md px-2 py-[6px] text-left transition-colors hover:bg-[var(--wati-surface-subtle)] disabled:cursor-default disabled:hover:bg-transparent">
      {label}
      <p className="mt-1 text-sm leading-[20px] text-[var(--wati-text-body)] whitespace-pre-wrap">{ticket.note?.text}</p>
      {ticket.note && <p className="mt-[2px] text-xs text-[var(--wati-text-disabled)]">Edited by {who(ticket.note.by)} · {ticket.note.at}</p>}
    </button>
  );
}

/** Other tickets from the same customer, open ones first. */
export function CustomerTickets({ tickets, onSelect }: { tickets: Ticket[]; onSelect: (id: string) => void }) {
  return (
    <div className="flex flex-col">
      {tickets.map((t) => (
        <button key={t.id} type="button" onClick={() => onSelect(t.id)} className="flex flex-col gap-[2px] rounded-md px-2 py-[6px] -mx-2 text-left hover:bg-[var(--wati-surface-subtle)]">
          <span className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-sm text-[var(--wati-text-title)]">{t.title}</span>
            <StatusBadge status={t.status} name={statusName(t)} />
          </span>
          <span className="text-xs text-[var(--wati-text-caption)]">{t.id} · Created {t.createdAt}</span>
        </button>
      ))}
    </div>
  );
}

function TicketDetail({
  ticket, others, onSelectTicket, isDetailsOpen, onToggleDetails, onChange, onComment, onOpenConversation, onStatus, canSeeConversation = true,
  onEditComment, onDeleteComment, onNote, onNoActionNeeded, onDelete, onRestore,
}: {
  ticket: Ticket;
  onEditComment: (id: string, text: string) => void;
  onDeleteComment: (id: string) => void;
  onNote: (text: string) => void;
  onNoActionNeeded: () => void;
  /** Picks a status from the header menu. */
  onStatus: (name: string) => void;
  onDelete: () => void;
  onRestore: () => void;
  isDetailsOpen: boolean;
  onToggleDetails: () => void;
  /** Other tickets from the same customer. */
  others: Ticket[];
  onSelectTicket: (id: string) => void;
  onChange: (patch: Partial<Ticket>) => void;
  onComment: (text: string) => void;
  onOpenConversation: () => void;
  canSeeConversation?: boolean;
}) {
  const comments = ticket.activity.filter((a): a is TicketComment => a.kind === 'comment');
  const events = ticket.activity.filter((a): a is TicketEvent => a.kind === 'event');
  // Opens on Comments when there are any; otherwise on History.
  const [feed, setFeed] = useState<'comments' | 'history'>(comments.length ? 'comments' : 'history');
  const [othersOpen, setOthersOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [requested, setRequested] = useState(false);
  // Closed tickets are read only (R1.3); deleted ones too, until restored (R1.6).
  const closed = ticket.status === 'Closed';
  const locked = closed || !!ticket.deleted;
  const endRef = React.useRef<HTMLDivElement>(null);
  const openOthers = others.filter((t) => isOpen(t.status)).length;

  // C puts the cursor in the comment box, O opens the conversation.
  const composerRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest('input, textarea, [contenteditable="true"], [role="listbox"], [role="dialog"]');
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'c' && !locked) { e.preventDefault(); composerRef.current?.querySelector('textarea')?.focus(); }
      if (e.key === 'o' && ticket.conversationId && canSeeConversation) { e.preventDefault(); onOpenConversation(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked, onOpenConversation, ticket.conversationId, canSeeConversation]);

  const firstRender = React.useRef(true);
  React.useEffect(() => {
    // Follow new activity, but open a ticket at its top.
    if (firstRender.current) { firstRender.current = false; return; }
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [ticket.activity.length]);
  // A new comment brings its tab forward.
  const lastComments = React.useRef(comments.length);
  React.useEffect(() => {
    if (comments.length > lastComments.current) setFeed('comments');
    lastComments.current = comments.length;
  }, [comments.length]);

  return (
    <div className="relative flex flex-col h-full bg-white">
      {/* Which ticket, whose, and whether they have others */}
      <div className={`${HEADER} gap-3 px-6`}>
        <p className="flex items-center gap-[6px] min-w-0 flex-1 overflow-hidden text-sm text-[var(--wati-text-caption)] whitespace-nowrap">
          <span className="font-medium text-[var(--wati-text-title)]">{ticket.id}</span>
          <span>·</span>
          <span className="truncate min-w-[48px]" title={ticket.contactName}>{ticket.contactName}</span>
          {others.length > 0 && (
            <Popover open={othersOpen} onOpenChange={setOthersOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  title={openOthers > 0 ? `${openOthers} more open ${openOthers === 1 ? 'ticket' : 'tickets'} from ${ticket.contactName}` : `${others.length} past ${others.length === 1 ? 'ticket' : 'tickets'} from ${ticket.contactName}`}
                  aria-label={openOthers > 0 ? `${openOthers} more open` : `${others.length} past`}
                  className={`ml-1 shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-[1px] text-xs font-medium ${
                    openOthers > 0 ? 'bg-[var(--wati-surface-warning-subtle)] text-[var(--wati-text-warning-hover)]' : 'bg-[var(--wati-surface-subtle)] text-[var(--wati-text-subtitle)]'
                  } hover:brightness-95`}
                >
                  <Ticket_ className="size-3" />
                  +{openOthers > 0 ? openOthers : others.length}
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-[320px] p-3">
                <p className="mb-1 text-xs font-medium text-[var(--wati-text-caption)]">Other tickets from {ticket.contactName}</p>
                <CustomerTickets tickets={others} onSelect={(id) => { setOthersOpen(false); onSelectTicket(id); }} />
              </PopoverContent>
            </Popover>
          )}
        </p>
        <Followers ticket={ticket} onChange={onChange} />
        {ticket.noActionNeeded && <span className="shrink-0 text-xs text-[var(--wati-text-caption)]">Archived</span>}
        {/* Status menu, as in the conversation header: changes it with Details closed (R1.11) */}
        <StatusSelect boxed ticket={ticket} disabled={locked} onPick={onStatus} />
        {/* Marking and deleting (R1.6) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="More actions" className="shrink-0 flex size-[24px] items-center justify-center rounded p-1 hover:bg-gray-50">
              <MoreHorizontal className="w-4 h-4 text-[var(--wati-text-subtitle)]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[220px]">
            {ticket.deleted ? (
              <DropdownMenuItem onSelect={onRestore}><RotateCcw className="size-4" /> Restore ticket</DropdownMenuItem>
            ) : <>
              {ticket.noActionNeeded ? (
                // Undone until it closes (R1.6); it goes back to In progress.
                <DropdownMenuItem disabled={closed} onSelect={onNoActionNeeded}>
                  <ArchiveRestore className="size-4" /> Unarchive
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem disabled={!isOpen(ticket.status)} onSelect={onNoActionNeeded}>
                  <Archive className="size-4" /> Archive
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}><Trash2 className="size-4" /> Delete ticket</DropdownMenuItem>
            </>}
          </DropdownMenuContent>
        </DropdownMenu>
        {/* Shows or hides Details; the same button as the list's sidebar toggle. */}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 shrink-0"
          onClick={onToggleDetails}
          title={isDetailsOpen ? 'Hide details' : 'Show details'}
          aria-label={isDetailsOpen ? 'Hide details' : 'Show details'}
          aria-pressed={isDetailsOpen}
        >
          <PanelRight className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {ticket.deleted && (
          <div className="flex items-center gap-3 border-b border-[var(--wati-border-error-default)] bg-[var(--wati-surface-error-subtle)] px-6 py-[10px] text-sm text-[var(--wati-text-body)]">
            <Trash2 className="size-4 shrink-0 text-[var(--wati-text-error-default)]" />
            <p className="min-w-0 flex-1">
              Deleted by {who(ticket.deleted.by)} on {shortDate(ticket.deleted.at)}.
            </p>
            <Button variant="outline" size="sm" onClick={onRestore}>Restore</Button>
          </div>
        )}
        {closed && !ticket.deleted && (
          <div className="flex items-center gap-3 border-b border-[var(--wati-border-default)] bg-[var(--wati-surface-subtle)] px-6 py-[10px] text-sm text-[var(--wati-text-subtitle)]">
            <Info className="size-4 shrink-0 text-[var(--wati-text-caption)]" />
            This ticket is closed and can no longer be edited.
          </div>
        )}
        <div className="px-6 pt-6 pb-6">
          {/* The ticket */}
          <div className="flex flex-col gap-2">
            <input
              value={ticket.title}
              onChange={(e) => onChange({ title: e.target.value })}
              readOnly={locked}
              aria-label="Title"
              className="w-full -mx-2 px-2 py-1 rounded-md text-xl font-semibold text-[var(--wati-text-title)] outline-none hover:bg-[var(--wati-surface-subtle)] focus:bg-white focus:ring-1 focus:ring-[var(--wati-border-primary-default)]"
            />
            <textarea
              value={ticket.description}
              onChange={(e) => onChange({ description: e.target.value })}
              readOnly={locked}
              placeholder={locked ? '' : 'Add a description'}
              aria-label="Description"
              rows={Math.max(1, Math.ceil(ticket.description.length / 90))}
              className="w-full -mx-2 px-2 py-1 rounded-md text-sm leading-[20px] text-[var(--wati-text-body)] resize-none outline-none placeholder:text-[var(--wati-text-disabled)] hover:bg-[var(--wati-surface-subtle)] focus:bg-white focus:ring-1 focus:ring-[var(--wati-border-primary-default)]"
            />
            {/* What it was raised from, quoted as part of the ticket; none when created from the list */}
            {/* Ticket access only: the conversation stays hidden until access is granted (R9.6) */}
            {ticket.conversationId && !canSeeConversation && (
              <div className="mt-2 flex items-center gap-3 rounded-md border border-[var(--wati-border-default)] px-3 py-2">
                <Lock className="size-[14px] shrink-0 text-[var(--wati-text-caption)]" />
                <p className="min-w-0 flex-1 text-xs text-[var(--wati-text-subtitle)]">Raised from a conversation you can’t see</p>
                <Button variant="outline" size="sm" className="h-7 shrink-0 text-xs" disabled={requested}
                  onClick={() => { setRequested(true); showSuccessToast('Access requested. Your admins will be notified.'); }}>
                  {requested ? 'Access requested' : 'Request access'}
                </Button>
              </div>
            )}
            {ticket.linkedMessage && ticket.conversationId && canSeeConversation && <div className="mt-2 border-l-2 border-[var(--wati-border-default)] pl-3 flex flex-col gap-1">
              <p className="text-xs text-[var(--wati-text-caption)]">
                Raised from <span className="font-medium text-[var(--wati-text-subtitle)]">{ticket.contactName}</span>’s WhatsApp message · {ticket.linkedMessage.at}
              </p>
              <p className="text-sm text-[var(--wati-text-subtitle)]">“{ticket.linkedMessage.text}”</p>
              <button type="button" onClick={onOpenConversation} className="self-start flex items-center gap-1 text-xs font-medium text-[var(--wati-icons-primary-default)] hover:underline">
                Open conversation <ArrowUpRight className="size-[14px]" />
              </button>
            </div>}
            <NoteBlock key={ticket.note?.at ?? 'none'} ticket={ticket} locked={locked} onSave={onNote} />
          </div>

          {/* Comments and history, on their own tabs */}
          <div className="mt-6 pt-4 border-t border-[var(--wati-border-default)]">
            <div role="tablist" aria-label="Ticket activity" className="mb-3 flex items-center gap-5 border-b border-[var(--wati-border-default)]">
              {([['comments', 'Comments', comments.length], ['history', 'History', events.length]] as const).map(([id, label, n]) => (
                <button key={id} type="button" role="tab" aria-selected={feed === id} onClick={() => setFeed(id)}
                  className={`-mb-px flex items-center gap-[6px] border-b-2 pb-2 text-sm font-medium transition-colors ${feed === id ? 'border-[var(--wati-text-title)] text-[var(--wati-text-title)]' : 'border-transparent text-[var(--wati-text-caption)] hover:text-[var(--wati-text-body)]'}`}>
                  {label}
                  <span className="flex h-5 min-w-6 items-center justify-center rounded-md bg-[var(--wati-surface-subtle)] px-[7px] text-xs font-medium tabular-nums text-[var(--wati-text-title)]">{n}</span>
                </button>
              ))}
            </div>
            {feed === 'comments' ? (
              comments.length ? (
                <div className="flex flex-col">
                  {comments.map((c) => (
                    <CommentRow
                      key={c.id}
                      comment={c}
                      onEdit={c.by === ME && !locked ? (text) => onEditComment(c.id, text) : undefined}
                      onDelete={c.by === ME && !locked ? () => onDeleteComment(c.id) : undefined}
                    />
                  ))}
                </div>
              ) : (
                <p className="py-2 text-[12px] text-[var(--wati-text-caption)]">
                  {locked ? 'No comments.' : 'No comments yet.'}
                </p>
              )
            ) : (
              <div className="relative">
                <span aria-hidden className="absolute left-[9.5px] top-[10px] bottom-[10px] w-px bg-[var(--wati-surface-hover)]" />
                {events.map((e) => <EventRow key={e.id} event={e} />)}
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>
      </div>

      {/* The comment box is always there; it's the one thing to do on a ticket */}
      {!locked && (
        <div ref={composerRef} className="shrink-0">
          <ChatComposer
            key={ticket.id}
            channel="WhatsApp"
            onSend={onComment}
            onSendNote={onComment}
            noteOnly
            noteNoun="comment"
            mentionNames={TEAMMATES}
          />
        </div>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-[440px]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {ticket.id.replace('TKT-', '#')}?</AlertDialogTitle>
            <AlertDialogDescription>
              It’s removed from every view. You can undo right after deleting.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="bg-[var(--wati-text-error-default)] hover:bg-[var(--wati-text-error-default)]/90">Delete ticket</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

type NewEvent = { icon: EventIcon; action: string; value?: string };

// --- Right: properties ----------------------------------------------------------

function Section({ title, children, defaultOpen = true }: React.PropsWithChildren<{ title: string; defaultOpen?: boolean }>) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[var(--wati-border-default)] px-4 py-4 flex flex-col gap-3">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center justify-between w-full">
        <span className="text-sm font-semibold text-[var(--wati-text-title)]">{title}</span>
        <ChevronDown className={`size-4 text-[var(--wati-text-caption)] transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && <div className="flex flex-col gap-2">{children}</div>}
    </div>
  );
}

/** Label and value, as in the contact panel's attributes. */
/** A property. Required ones carry "*"; a missing one shows "{Field} is required" under it (R9.7). */
function Row({ label, children, required, error }: React.PropsWithChildren<{ label: string; required?: boolean; error?: boolean }>) {
  return (
    <div className="flex flex-col w-full">
      <div className="flex items-center gap-2 w-full min-h-8">
        <span className={`w-[40%] max-w-[96px] shrink-0 truncate text-[12px] leading-[20px] ${error ? 'text-[var(--wati-text-error-default)]' : 'text-muted-foreground'}`} title={label}>
          {label}{required && <span aria-hidden> *</span>}
        </span>
        <div className="prop-value min-w-0 flex-1 text-foreground">{children}</div>
      </div>
      {error && <p className="pl-[min(40%,96px)] ml-2 -mt-[2px] mb-1 text-xs text-[var(--wati-text-error-default)]">{label} is required</p>}
    </div>
  );
}

const FIELD_INPUT = 'h-8 w-full -ml-2 px-2 rounded-md text-sm outline-none placeholder:text-[var(--wati-text-disabled)] hover:bg-[var(--wati-surface-subtle)] focus:bg-white focus:ring-1 focus:ring-[var(--wati-border-primary-default)] disabled:bg-transparent';

/** One custom field's input, by its type (R9.3). Multi-select values are kept comma-separated. */
function FieldInput({ field, value, onChange, disabled }: { field: FieldDef; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  switch (field.type) {
    case 'select': return <PickSelect value={value || undefined} options={field.options} placeholder="Empty" disabled={disabled} onChange={onChange} />;
    case 'yesno': return <PickSelect value={value || undefined} options={['Yes', 'No']} placeholder="Empty" disabled={disabled} onChange={onChange} />;
    case 'multiselect': {
      const picked = value ? value.split(', ') : [];
      const set = (next: string[]) => onChange(next.join(', '));
      return (
        <div className="flex flex-wrap items-center gap-1 py-1">
          {picked.map((v) => <Chip key={v} onRemove={disabled ? undefined : () => set(picked.filter((x) => x !== v))}>{v}</Chip>)}
          {!disabled && <AddFromList label={`Add ${field.label.toLowerCase()}`} options={field.options.filter((o) => !picked.includes(o))} onPick={(o) => set([...picked, o])} />}
        </div>
      );
    }
    case 'longtext':
      return (
        <textarea
          value={value}
          rows={1}
          placeholder="Empty"
          disabled={disabled}
          aria-label={field.label}
          onChange={(e) => onChange(e.target.value)}
          className={`${FIELD_INPUT} h-auto min-h-8 resize-none py-[6px] [field-sizing:content]`}
        />
      );
    default:
      return (
        <input
          type={({ number: 'number', decimal: 'number', date: 'date', datetime: 'datetime-local', url: 'url' } as Record<string, string>)[field.type] ?? 'text'}
          step={field.type === 'decimal' ? 'any' : field.type === 'number' ? 1 : undefined}
          value={value}
          placeholder="Empty"
          disabled={disabled}
          aria-label={field.label}
          onChange={(e) => onChange(e.target.value)}
          className={FIELD_INPUT}
        />
      );
  }
}

const TRIGGER = 'h-8 w-[calc(100%+16px)] border-0 bg-transparent shadow-none px-2 -mx-2 hover:bg-[var(--wati-surface-subtle)] text-sm data-[placeholder]:text-[var(--wati-text-disabled)]';

function PickSelect<T extends string>({ value, options, onChange, render, placeholder = 'Select', disabled }: {
  value?: T; options: readonly T[]; onChange: (v: T) => void; render?: (v: T) => React.ReactNode; placeholder?: string; disabled?: boolean;
}) {
  return (
    <Select value={value ?? ''} onValueChange={(v) => onChange(v as T)} disabled={disabled}>
      <SelectTrigger className={TRIGGER}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => <SelectItem key={o} value={o}>{render ? render(o) : o}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

/**
 * Status (PRD R1.11): one list in category order, each with the icon from the
 * ticket list, so the category reads without headings. A custom status gets an
 * info icon carrying the admin's description. New and Closed are set by the
 * system, so they can't be picked; the trigger still shows them.
 */
function StatusSelect({ ticket, onPick, disabled, plain, boxed }: { ticket: Ticket; onPick: (name: string) => void; disabled?: boolean; /** Icon and text, no pill: for label-and-value columns. */ plain?: boolean; /** The conversation header's bordered status box. */ boxed?: boolean }) {
  const current = statusName(ticket);
  return (
    <Select value={current} onValueChange={onPick} disabled={disabled}>
      <SelectTrigger aria-label={boxed ? 'Ticket status' : undefined}
        className={boxed ? 'h-8 w-auto max-w-[180px] shrink-0 gap-2 rounded-[5px] border-[var(--wati-border-default)] bg-white px-2 text-sm font-semibold text-[var(--wati-text-body)] shadow-none hover:bg-[var(--wati-surface-subtle)] [&_svg]:!text-[var(--wati-text-title)]' : TRIGGER}>
        {plain || boxed ? (
          <span className="flex min-w-0 items-center gap-2">
            <StatusIcon status={ticket.status} label={current} className="size-4 shrink-0" />
            <span className="truncate">{current}</span>
          </span>
        ) : <StatusBadge status={ticket.status} name={current} />}
      </SelectTrigger>
      <SelectContent className="min-w-[220px]">
        {STATUS_OPTIONS.map((o, i) => (
          <React.Fragment key={o.name}>
            {i > 0 && STATUS_OPTIONS[i - 1].category !== o.category && <SelectSeparator />}
            <SelectItem value={o.name}>
              <span className="flex items-center gap-2">
                <StatusIcon status={o.category} label={o.name} />
                {o.name}
                {o.description && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="rounded-full text-[var(--wati-text-disabled)] transition-colors hover:text-[var(--wati-text-body)]" onPointerDown={(e) => e.stopPropagation()}>
                        <Info className="size-3.5" aria-label={o.description} />
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="right" className="max-w-[240px]">{o.description}</TooltipContent>
                  </Tooltip>
                )}
              </span>
            </SelectItem>
          </React.Fragment>
        ))}
        {/* Keeps Radix showing the current value when it's a system status. */}
        {!STATUS_OPTIONS.some((o) => o.name === current) && <SelectItem value={current} className="hidden">{current}</SelectItem>}
      </SelectContent>
    </Select>
  );
}

function Chip({ children, onRemove }: React.PropsWithChildren<{ onRemove?: () => void }>) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--wati-surface-subtle)] border border-[var(--wati-border-default)] pl-2 pr-1 py-[1px] text-[12px] text-[var(--wati-text-body)]">
      {children}
      {onRemove && (
        <button type="button" onClick={onRemove} className="rounded-full p-[2px] hover:bg-[var(--wati-surface-hover)]" aria-label="Remove">
          <X className="size-3" />
        </button>
      )}
    </span>
  );
}

function AddFromList({ label, options, onPick }: { label: string; options: readonly string[]; onPick: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  if (options.length === 0) return null;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="inline-flex items-center gap-1 rounded-full px-2 py-[2px] text-[12px] text-[var(--wati-text-subtitle)] hover:bg-[var(--wati-surface-subtle)]" aria-label={label}>
          <Plus className="size-3" /> Add
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[200px] p-1">
        {options.map((o) => (
          <button key={o} type="button" onClick={() => { onPick(o); setOpen(false); }} className="w-full text-left rounded px-2 py-[6px] text-sm hover:bg-[var(--wati-surface-subtle)]">
            {o}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function assigneeLabel(a: Assignee) {
  return a.kind === 'ai' ? AI_AGENTS[a.agentId].name : a.name;
}

/** The assignee field: opens the inbox's assignee list in a popover, so the column can't clip it. */
function AssigneePicker({ value, onPick, disabled }: { value: string | null; onPick: (name: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" disabled={disabled} className={`${TRIGGER} flex items-center justify-between gap-2 rounded-md text-left disabled:pointer-events-none`}>
          {/* Name only: Wati doesn't use initials avatars */}
          <span className={`min-w-0 truncate ${value ? '' : 'text-[var(--wati-text-disabled)]'}`}>{value ?? 'Unassigned'}</span>
          <ChevronDown className="size-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[280px] p-0 overflow-hidden rounded-[10px]">
        {/* No AI agents: a ticket isn't assigned to one (PRD R1.2). */}
        <AssigneeList agents={false} onPick={(a) => { onPick(assigneeLabel(a)); setOpen(false); }} />
      </PopoverContent>
    </Popover>
  );
}

function TicketProperties({
  ticket, conversation, onSet, onChange, onOpenConversation, onOpenContact, hideConversation = false,
}: {
  hideConversation?: boolean;
  ticket: Ticket;
  conversation?: { assignee: string; status: string };
  /** A tracked change: it also goes in the feed. */
  onSet: <K extends keyof Ticket>(key: K, value: Ticket[K], event: NewEvent) => void;
  /** An untracked edit. */
  onChange: (patch: Partial<Ticket>) => void;
  onOpenConversation: () => void;
  onOpenContact: () => void;
}) {
  const [cat1, cat2, cat3] = ticket.category;
  const level2 = cat1 ? Object.keys(CATEGORIES[cat1] ?? {}) : [];
  const level3 = cat1 && cat2 ? CATEGORIES[cat1]?.[cat2] ?? [] : [];
  const [dueOpen, setDueOpen] = useState(false);
  // Closed tickets are read only (R1.3).
  const locked = ticket.status === 'Closed' || !!ticket.deleted;
  const solveOn = autoSolveOn(ticket);
  const closeOn = autoCloseOn(ticket);
  // Required to solve (R9.7): marked "*"; an attempt to solve with any empty is
  // stopped, and each stays flagged until it's filled in.
  const [blocked, setBlocked] = useState<string[]>([]);
  const missing = missingRequired(ticket, 'solve');
  const errors = blocked.filter((a) => missing.includes(a));
  const req = (attr: string) => !locked && isRequired(attr, 'solve');
  const err = (attr: string) => errors.includes(attr);
  const created = ticket.activity.find((a) => a.kind === 'event' && a.icon === 'created');

  return (
    <div className="h-full flex flex-col bg-white border-l border-[var(--wati-border-default)]">
      <div className={`${HEADER} px-4`}>
        <h2 className="text-sm font-semibold text-[var(--wati-text-title)]">Details</h2>
      </div>
      <div className="flex-1 overflow-y-auto">
        {/* Three groups, as in PRD R9.4: the ticket's own (editable), then contact and conversation (read only). */}
        <Section title="Ticket properties">
          <Row label="Status">
            <StatusSelect
              ticket={ticket}
              disabled={locked}
              onPick={(name) => {
                if (name === statusName(ticket)) return;
                const opt = STATUS_OPTIONS.find((o) => o.name === name)!;
                if (opt.category === 'Solved' && missing.length) { setBlocked(missing); return; }
                setBlocked([]);
                onSet('status', opt.category, { icon: 'status', action: 'changed status to', value: name });
                onChange({ statusName: opt.isDefault ? undefined : name });
              }}
            />
          </Row>
          {errors.length > 0 && (
            <p role="alert" className="-mt-1 pl-[min(40%,96px)] ml-2 text-xs text-[var(--wati-text-error-default)]">
              Fill in {errors.join(', ')} to solve this ticket
            </p>
          )}
          {/* The timers that will move it on their own (R1.5) */}
          {!ticket.deleted && (solveOn || closeOn) && (
            <p className="-mt-1 pl-[min(40%,96px)] ml-2 text-xs text-[var(--wati-text-caption)]">
              {solveOn
                ? `Solves on ${shortDate(solveOn)} if ${ticket.contactName.split(' ')[0]} doesn’t reply`
                : `Closes on ${shortDate(closeOn!)}`}
            </p>
          )}
          <Row label="Assignee" required={req('Assignee')} error={err('Assignee')}>
            <AssigneePicker
              value={ticket.assignee}
              disabled={locked}
              onPick={(name) => {
                if (name === ticket.assignee) return;
                onSet('assignee', name, { icon: 'assignee', action: 'assigned this ticket to', value: name });
                onChange({ followsConversation: false });
              }}
            />
          </Row>
          {ticket.followsConversation && (
            <p className="-mt-1 pl-[min(40%,96px)] ml-2 text-xs text-[var(--wati-text-caption)]">Follows conversation</p>
          )}
          <Row label="Priority" required={req('Priority')} error={err('Priority')}>
            <PickSelect
              value={ticket.priority}
              options={TICKET_PRIORITIES}
              disabled={locked}
              render={(p) => <PriorityMark priority={p} withLabel />}
              onChange={(p) => p !== ticket.priority && onSet('priority', p, { icon: 'priority', action: 'set priority to', value: p })}
            />
          </Row>
          <Row label="Due date">
            <Popover open={dueOpen} onOpenChange={setDueOpen}>
              <PopoverTrigger asChild>
                <button type="button" disabled={locked} className={`${TRIGGER} flex items-center gap-2 rounded-md text-left disabled:pointer-events-none`}>
                  <CalendarDays className="size-4 text-[var(--wati-text-caption)]" />
                  <span className={isOverdue(ticket) ? 'text-[var(--wati-text-error-default)] font-medium' : ticket.dueAt ? '' : 'text-[var(--wati-text-disabled)]'}>
                    {ticket.dueAt ? ticket.dueAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Set due date'}
                  </span>
                  {isOverdue(ticket) && <span className="text-xs font-medium text-[var(--wati-text-error-default)]">Overdue</span>}
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={ticket.dueAt ?? undefined}
                  onSelect={(d) => {
                    if (!d) return;
                    d.setHours(18, 0, 0, 0);
                    onSet('dueAt', d, { icon: 'due', action: 'set the due date to', value: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) });
                    setDueOpen(false);
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </Row>
          {/* Linked drop-downs (R5.2): the next level shows once the one above is picked, and only if the branch goes deeper. */}
          <Row label="Category" required={req('Category')} error={err('Category')}>
            <PickSelect value={cat1} options={Object.keys(CATEGORIES)} placeholder="Uncategorized" disabled={locked} onChange={(v) => v !== cat1 && onSet('category', [v], { icon: 'category', action: 'set category to', value: v })} />
          </Row>
          {cat1 && level2.length > 0 && (
            <Row label="Subcategory">
              <PickSelect value={cat2} options={level2} disabled={locked} onChange={(v) => v !== cat2 && onSet('category', [cat1, v], { icon: 'category', action: 'set category to', value: `${cat1} › ${v}` })} />
            </Row>
          )}
          {cat2 && level3.length > 0 && (
            <Row label="Issue type">
              <PickSelect value={cat3} options={level3} disabled={locked} onChange={(v) => v !== cat3 && onSet('category', [cat1, cat2, v], { icon: 'category', action: 'set category to', value: `${cat1} › ${cat2} › ${v}` })} />
            </Row>
          )}
          <Row label="Ticket tags" required={req('Ticket tags')} error={err('Ticket tags')}>
            <div className="flex flex-wrap items-center gap-1 py-1">
              {ticket.tags.map((tag) => (
                <Chip key={tag} onRemove={locked ? undefined : () => onChange({ tags: ticket.tags.filter((t) => t !== tag) })}>{tag}</Chip>
              ))}
              {!locked && <AddFromList label="Add ticket tag" options={TICKET_TAGS.filter((t) => !ticket.tags.includes(t))} onPick={(t) => onChange({ tags: [...ticket.tags, t] })} />}
            </div>
          </Row>
          {/* Custom fields that are on, from Settings › Tickets › Fields (R9.3) */}
          {FIELDS.map((f) => {
            const value = ticket.fields.find((x) => x.label === f.label)?.value ?? '';
            const set = (v: string) => onChange({
              fields: ticket.fields.some((x) => x.label === f.label)
                ? ticket.fields.map((x) => (x.label === f.label ? { ...x, value: v } : x))
                : [...ticket.fields, { label: f.label, value: v }],
            });
            return (
              <Row key={f.id} label={f.label} required={req(f.label)} error={err(f.label)}>
                <FieldInput field={f} value={value} onChange={set} disabled={locked} />
              </Row>
            );
          })}
          {/* Set by the system, so not editable */}
          <Row label="Channel">{ticket.channel} · {ticket.number}</Row>
          <Row label="Source">{ticket.source}</Row>
          {created && <Row label="Created">{created.by === ME ? 'You' : created.by} · {created.at}</Row>}
        </Section>

        <Section title="Contact">
          <Row label="Name">{ticket.contactName}</Row>
          <Row label="Phone">{ticket.phone}</Row>
        </Section>

        {ticket.conversationId && !hideConversation && <Section title="Conversation">
          <Row label="Channel">{ticket.channel}</Row>
          {conversation && <Row label="Assignee">{conversation.assignee}</Row>}
          {conversation && <Row label="Status">{conversation.status}</Row>}
        </Section>}
      </div>
    </div>
  );
}

// --- Creating a ticket ----------------------------------------------------------

export type Contact = { id: string; name: string; phone: string };

/** Creating from a conversation (R2.1 ②, R2.2): contact, channel and conversation come with it. */
export type ConversationLink = {
  conversationId: string;
  contact: Contact;
  channel: string;
  number: string;
  /** The message's text, or the latest customer message when none is linked. */
  title: string;
  /** The message it's created from (R2.1 ①); the ticket links only this one. */
  message?: { text: string; at: string };
  /** The conversation's assignee; null when it's an AI agent (R1.2). */
  assignee: string | null;
};

/** What's been filled in on the quick-create card. */
export type NewTicketForm = {
  contact: Contact | null;
  number: string;
  title: string;
  description: string;
  category: [string?, string?, string?];
  assignee: string | null;
  priority: TicketPriority;
  /** The assignee still follows the conversation's (R1.2); off once picked by hand. */
  follows: boolean;
  /** Only asked for on the card when an admin requires them to create (R9.7). */
  tags: string[];
  fields: TicketField[];
};

/** Everyone who has a ticket, for the contact picker. */
export const contactsOf = (tickets: Ticket[]): Contact[] =>
  [...new Map(tickets.map((t) => [t.contactId, { id: t.contactId, name: t.contactName, phone: t.phone }])).values()];

const blankForm = (link?: ConversationLink): NewTicketForm => ({
  contact: link?.contact ?? null,
  number: link?.number ?? '',
  title: link?.title ?? '',
  description: '',
  category: [],
  assignee: link?.assignee ?? null,
  priority: 'Normal',
  follows: !!link && getTicketConfig().followConversation,
  tags: [],
  fields: blankFields(),
});

/** The ticket a filled card becomes. Title falls back to "Ticket #number" (R1.1). */
export function ticketFromForm(form: NewTicketForm, link: ConversationLink | undefined, id: string): Ticket {
  const at = nowLabel();
  return {
    id,
    title: form.title.trim() || `Ticket #${id.replace('TKT-', '')}`,
    description: form.description.trim(),
    status: form.assignee ? 'In progress' : 'New',
    priority: form.priority,
    assignee: form.assignee,
    followsConversation: form.follows,
    dueAt: null,
    category: form.category,
    tags: form.tags,
    fields: form.fields,
    followers: [],
    conversationId: link?.conversationId ?? null,
    contactId: form.contact!.id,
    channel: link?.channel ?? 'WhatsApp',
    number: form.number,
    source: 'Manual',
    contactName: form.contact!.name,
    phone: form.contact!.phone,
    linkedMessage: link?.message,
    createdAt: at,
    activity: [{ kind: 'event', id: `e${Date.now()}`, by: ME, icon: 'created', action: 'created this ticket', at }],
  };
}

/** Every category path, at each level, for one searchable list (R5.2). */
const categoryPaths = (): [string?, string?, string?][] => Object.entries(CATEGORIES).flatMap(([c1, subs]) => [
  [c1] as [string],
  ...Object.entries(subs).flatMap(([c2, types]) => [[c1, c2] as [string, string], ...types.map((c3) => [c1, c2, c3] as [string, string, string])]),
]);
const pathLabel = (p: (string | undefined)[]) => p.filter(Boolean).join(' › ');

/** A property on the card: icon and value, opening a picker. Red when required and missing. */
function PropChip({ icon: Icon, children, empty, error, open, onOpenChange, width = 280, content }: React.PropsWithChildren<{
  icon: React.ComponentType<{ className?: string }>;
  empty?: boolean; error?: boolean; open: boolean; onOpenChange: (o: boolean) => void; width?: number; content: React.ReactNode;
}>) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`flex h-[28px] max-w-[240px] items-center gap-[6px] rounded-[6px] border px-[8px] text-[14px] leading-[20px] hover:bg-[var(--wati-surface-subtle)] ${
            error ? 'border-[var(--wati-border-error-default)] text-[var(--wati-text-error-default)]'
              : `border-[var(--wati-border-default)] ${empty ? 'text-[var(--wati-text-caption)]' : 'text-[var(--wati-text-body)]'}`
          }`}
        >
          <Icon className="size-[14px] shrink-0" />
          <span className="truncate">{children}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" style={{ width }} className="p-0 overflow-hidden rounded-[10px]">{content}</PopoverContent>
    </Popover>
  );
}

/**
 * "New ticket", as a compact card over the page (the Quo / Plain pattern): the
 * conversation and both side panels stay where they are. From a message
 * (`link`) the contact, channel and conversation come with it, the title is
 * the message and the assignee follows the conversation (R2.1 ①, R2.2). From
 * the ticket list there's no conversation, so contact and channel and number
 * are picked (R4.2). Closing a card with edits asks first; an untouched one
 * just closes.
 */
export function QuickCreateTicket({ link, contacts = [], nextId, onCreate, onClose }: {
  link?: ConversationLink;
  contacts?: Contact[];
  nextId: string;
  onCreate: (form: NewTicketForm) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState(() => blankForm(link));
  const [dirty, setDirty] = useState(false);
  const [tried, setTried] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [picker, setPicker] = useState<null | string>(null);
  const titleRef = React.useRef<HTMLInputElement>(null);
  const set = (patch: Partial<NewTicketForm>) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); setConfirming(false); };
  const pick = (p: typeof picker) => (o: boolean) => setPicker(o ? p : null);

  const missing = { contact: !form.contact, number: !form.number };
  // What an admin requires to create (R9.7), on top of contact and number.
  const required = missingRequired(form, 'create');
  const need = (attr: string) => isRequired(attr, 'create');
  const bad = (attr: string) => tried && required.includes(attr);
  const extraFields = FIELDS.filter((f) => need(f.label));
  const fieldValue = (label: string) => form.fields.find((f) => f.label === label)?.value ?? '';
  const setField = (label: string, value: string) =>
    set({ fields: form.fields.some((f) => f.label === label) ? form.fields.map((f) => (f.label === label ? { ...f, value } : f)) : [...form.fields, { label, value }] });
  const create = () => {
    setTried(true);
    if (!missing.contact && !missing.number && required.length === 0) onCreate(form);
  };
  const requestClose = () => (dirty ? setConfirming(true) : onClose());
  const numberLabel = NUMBERS.find((n) => n.number === form.number);
  const errors = tried ? [missing.contact && 'Contact', missing.number && 'Channel and number', ...required].filter(Boolean) : [];

  // The card can be dragged by its header, to read the conversation behind it.
  // It stays on screen; double-clicking the header puts it back.
  const cardRef = React.useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragFrom = React.useRef<{ px: number; py: number; x: number; y: number; rect: DOMRect } | null>(null);
  const startDrag = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('button') || !cardRef.current) return;
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragFrom.current = { px: e.clientX, py: e.clientY, x: offset.x, y: offset.y, rect: cardRef.current.getBoundingClientRect() };
  };
  const onDrag = (e: React.PointerEvent) => {
    const d = dragFrom.current;
    if (!d) return;
    const m = 8;
    const dx = Math.min(Math.max(e.clientX - d.px, m - d.rect.left), window.innerWidth - m - d.rect.right);
    const dy = Math.min(Math.max(e.clientY - d.py, m - d.rect.top), window.innerHeight - m - d.rect.bottom);
    setOffset({ x: d.x + dx, y: d.y + dy });
  };
  const endDrag = () => { dragFrom.current = null; };

  return (
    <DialogPrimitive.Root open onOpenChange={(o) => { if (!o) requestClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1b1d1c]/20" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          // A click in the simulation console replaces the card; it isn't a request to close it.
          onInteractOutside={(e) => { if ((e.target as Element | null)?.closest?.('[data-sim-console]')) e.preventDefault(); }}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            const el = titleRef.current;
            if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
          }}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); create(); } }}
          ref={cardRef}
          style={{ transform: `translate(calc(-50% + ${offset.x}px), ${offset.y}px)` }}
          className="fixed left-1/2 top-[96px] z-50 flex w-[640px] max-w-[calc(100vw-32px)] flex-col rounded-[12px] border border-[var(--wati-border-default)] bg-white shadow-[0_20px_25px_-5px_rgba(27,29,28,0.1),0_8px_10px_-6px_rgba(27,29,28,0.1)] focus:outline-none"
        >
          <div
            onPointerDown={startDrag}
            onPointerMove={onDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onDoubleClick={(e) => { if (!(e.target as Element).closest('button')) setOffset({ x: 0, y: 0 }); }}
            title="Drag to move"
            className="flex cursor-move touch-none select-none items-center gap-[8px] px-[16px] pt-[12px]"
          >
            <Ticket_ className="size-[16px] shrink-0 text-[var(--wati-icons-primary-default)]" />
            <DialogPrimitive.Title className="min-w-0 truncate text-[14px] leading-[20px] text-[var(--wati-text-subtitle)]">
              <span className="font-medium text-[var(--wati-text-title)]">New ticket</span>
              {link && <> · {link.contact.name} · {link.channel}</>}
            </DialogPrimitive.Title>
            <button type="button" onClick={requestClose} aria-label="Close" className="ml-auto rounded-[4px] p-[4px] text-[var(--wati-text-subtitle)] hover:bg-[var(--wati-surface-subtle)]">
              <X className="size-[16px]" />
            </button>
          </div>

          {link?.message && (
            <div className="mx-[16px] mt-[10px] border-l-2 border-[var(--wati-surface-primary-default)] pl-[10px]">
              <p className="line-clamp-2 text-[14px] leading-[20px] text-[var(--wati-text-body)]">“{link.message.text}”</p>
              <p className="text-[12px] leading-[18px] text-[var(--wati-text-caption)]">{link.contact.name} · {link.message.at}</p>
            </div>
          )}

          <input
            ref={titleRef}
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder={need('Title') ? 'Title *' : `Ticket #${nextId.replace('TKT-', '')}`}
            aria-label="Title"
            className={`mx-[16px] mt-[10px] bg-transparent text-[18px] leading-[28px] font-semibold text-[var(--wati-text-title)] focus:outline-none ${bad('Title') ? 'placeholder:text-[var(--wati-text-error-default)]' : 'placeholder:text-[var(--wati-text-disabled)]'}`}
          />
          <textarea
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            placeholder="Add a description"
            aria-label="Description"
            rows={2}
            className="mx-[16px] mt-[2px] resize-none bg-transparent text-[14px] leading-[20px] text-[var(--wati-text-body)] placeholder:text-[var(--wati-text-disabled)] focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-[8px] px-[16px] pt-[8px] pb-[12px]">
            {!link && <>
              <PropChip
                icon={UserRound} empty={!form.contact} error={tried && missing.contact}
                open={picker === 'contact'} onOpenChange={pick('contact')} width={320}
                content={
                  <Command>
                    <CommandInput placeholder="Name or phone number" />
                    <CommandList>
                      <CommandEmpty>No contacts found</CommandEmpty>
                      {contacts.map((c) => (
                        <CommandItem key={c.id} value={`${c.name} ${c.phone}`} onSelect={() => { set({ contact: c }); setPicker(null); }}>
                          <span className="truncate">{c.name}</span>
                          <span className="ml-auto text-xs text-[var(--wati-text-caption)]">{c.phone}</span>
                        </CommandItem>
                      ))}
                    </CommandList>
                  </Command>
                }
              >
                {form.contact?.name ?? 'Contact *'}
              </PropChip>
              <PropChip
                icon={MessageSquare} empty={!form.number} error={tried && missing.number}
                open={picker === 'number'} onOpenChange={pick('number')}
                content={
                  <div className="py-[4px]">
                    {NUMBERS.map((n) => (
                      <button key={n.number} type="button" onClick={() => { set({ number: n.number }); setPicker(null); }} className="flex w-full items-center gap-[8px] px-[12px] py-[8px] text-left text-[14px] text-[var(--wati-text-body)] hover:bg-[var(--wati-surface-subtle)]">
                        WhatsApp · {n.name}<span className="ml-auto text-[12px] text-[var(--wati-text-caption)]">{n.number}</span>
                      </button>
                    ))}
                  </div>
                }
              >
                {numberLabel ? `WhatsApp · ${numberLabel.name}` : 'Channel and number *'}
              </PropChip>
            </>}

            <PropChip
              icon={FolderTree} empty={!form.category[0]} error={bad('Category')}
              open={picker === 'category'} onOpenChange={pick('category')} width={320}
              content={
                <Command>
                  <CommandInput placeholder="Search categories" />
                  <CommandList>
                    <CommandEmpty>No categories found</CommandEmpty>
                    {categoryPaths().map((p) => (
                      <CommandItem key={pathLabel(p)} value={pathLabel(p)} onSelect={() => { set({ category: p }); setPicker(null); }}>
                        <span className="truncate">{pathLabel(p)}</span>
                      </CommandItem>
                    ))}
                  </CommandList>
                </Command>
              }
            >
              {form.category[0] ? pathLabel(form.category) : need('Category') ? 'Category *' : 'Category'}
            </PropChip>

            <PropChip
              icon={Users} empty={!form.assignee} error={bad('Assignee')}
              open={picker === 'assignee'} onOpenChange={pick('assignee')}
              content={<AssigneeList agents={false} onPick={(a) => { set({ assignee: assigneeLabel(a), follows: false }); setPicker(null); }} />}
            >
              {form.assignee ?? (need('Assignee') ? 'Assignee *' : 'Unassigned')}
            </PropChip>

            <PropChip
              icon={Flag}
              open={picker === 'priority'} onOpenChange={pick('priority')} width={180}
              content={
                <div className="py-[4px]">
                  {TICKET_PRIORITIES.map((p) => (
                    <button key={p} type="button" onClick={() => { set({ priority: p }); setPicker(null); }} className="flex w-full items-center px-[12px] py-[8px] text-left text-[14px] hover:bg-[var(--wati-surface-subtle)]">
                      <PriorityMark priority={p} withLabel />
                    </button>
                  ))}
                </div>
              }
            >
              {form.priority}
            </PropChip>

            {need('Ticket tags') && (
              <PropChip
                icon={Tag} empty={form.tags.length === 0} error={bad('Ticket tags')}
                open={picker === 'tags'} onOpenChange={pick('tags')} width={240}
                content={
                  <Command>
                    <CommandInput placeholder="Search ticket tags" />
                    <CommandList>
                      <CommandEmpty>No tags found</CommandEmpty>
                      {TICKET_TAGS.map((t) => (
                        <CommandItem key={t} value={t} onSelect={() => set({ tags: form.tags.includes(t) ? form.tags.filter((x) => x !== t) : [...form.tags, t] })}>
                          <Check className={`size-4 ${form.tags.includes(t) ? 'opacity-100' : 'opacity-0'}`} />
                          {t}
                        </CommandItem>
                      ))}
                    </CommandList>
                  </Command>
                }
              >
                {form.tags.length ? form.tags.join(', ') : 'Ticket tags *'}
              </PropChip>
            )}

            {/* Custom fields an admin requires to create */}
            {extraFields.map((f) => (
              <PropChip
                key={f.id}
                icon={ClipboardPen} empty={!fieldValue(f.label)} error={bad(f.label)}
                open={picker === `field:${f.id}`} onOpenChange={pick(`field:${f.id}`)} width={260}
                content={
                  <div className="p-3 flex flex-col gap-2">
                    <p className="text-xs font-medium text-[var(--wati-text-caption)]">{f.label}</p>
                    <FieldInput field={f} value={fieldValue(f.label)} onChange={(v) => setField(f.label, v)} />
                  </div>
                }
              >
                {fieldValue(f.label) || `${f.label} *`}
              </PropChip>
            ))}
          </div>

          {errors.length > 0 && (
            <p className="px-[16px] pb-[10px] text-[12px] leading-[18px] text-[var(--wati-text-error-default)]">
              {errors.map((f) => `${f} is required`).join(' · ')}
            </p>
          )}

          <div className="flex items-center gap-[8px] border-t border-[var(--wati-border-default)] px-[16px] py-[10px]">
            {confirming ? <>
              <p className="mr-auto text-[14px] leading-[20px] font-medium text-[var(--wati-text-title)]">Discard this ticket?</p>
              <Button variant="outline" size="sm" onClick={() => { setConfirming(false); titleRef.current?.focus(); }}>Keep editing</Button>
              <Button variant="destructive" size="sm" onClick={onClose}>Discard</Button>
            </> : <>
              <p className="mr-auto text-[12px] leading-[18px] text-[var(--wati-text-caption)]">{form.follows ? 'Assignee follows the conversation' : ''}</p>
              <Button variant="outline" size="sm" onClick={requestClose}>Cancel</Button>
              <Button size="sm" onClick={create}>
                Create ticket
                <kbd className="ml-[4px] rounded-[4px] bg-white/20 px-[4px] text-[10px] font-normal">⌘↵</kbd>
              </Button>
            </>}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** A category, searched across every level: "Orders › Exchange › Size". */
function CategoryPicker({ value, onPick, disabled }: { value: Ticket['category']; onPick: (p: Ticket['category']) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" disabled={disabled} className={`${TRIGGER} flex items-center justify-between gap-2 rounded-md text-left disabled:pointer-events-none`}>
          <span className={`truncate ${value[0] ? '' : 'text-[var(--wati-text-disabled)]'}`}>{value[0] ? pathLabel(value) : 'Select'}</span>
          <ChevronDown className="size-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[280px] p-0 overflow-hidden rounded-[10px]">
        <Command>
          <CommandInput placeholder="Search categories" />
          <CommandList>
            <CommandEmpty>No categories found</CommandEmpty>
            {categoryPaths().map((p) => (
              <CommandItem key={pathLabel(p)} value={pathLabel(p)} onSelect={() => { onPick(p); setOpen(false); }}>
                <span className="truncate">{pathLabel(p)}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/**
 * The Tickets section of the contact panel (R1.13, R2.4). The conversation's
 * current ticket is worked on right here: status, assignee and category, as in
 * a help desk's side panel. Below it, the customer's other open tickets.
 */
export function ConversationTickets({ current, others, onOpen, onStatus, onAssignee, onCategory }: {
  current?: Ticket;
  /** The contact's other open tickets, from any conversation. */
  others: Ticket[];
  onOpen: (t: Ticket) => void;
  onStatus: (t: Ticket, name: string) => void;
  onAssignee: (t: Ticket, name: string) => void;
  onCategory: (t: Ticket, path: Ticket['category']) => void;
}) {
  return (
    <div className="flex flex-col">
      {current ? (
        <div className="flex flex-col" data-testid="current-ticket">
          <Row label="Ticket">
            <TicketLink ticket={current} onOpen={onOpen} />
          </Row>
          <Row label="Status">
            <StatusSelect plain ticket={current} onPick={(name) => name !== statusName(current) && onStatus(current, name)} />
          </Row>
          <Row label="Assignee">
            <AssigneePicker value={current.assignee} onPick={(name) => name !== current.assignee && onAssignee(current, name)} />
          </Row>
          <Row label="Category">
            <CategoryPicker value={current.category} onPick={(p) => onCategory(current, p)} />
          </Row>
        </div>
      ) : (
        <p className="text-[12px] leading-[20px] text-[var(--wati-text-caption)]">No open ticket on this conversation</p>
      )}
      {others.map((t, i) => (
        <Row key={t.id} label={i === 0 ? 'Also open' : ''}>
          <TicketLink ticket={t} onOpen={onOpen} />
        </Row>
      ))}
    </div>
  );
}

/** "#1039 Change delivery address…" as a link to the ticket, for a value column. */
function TicketLink({ ticket, onOpen }: { ticket: Ticket; onOpen: (t: Ticket) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(ticket)}
      title={ticket.title}
      className="group flex h-8 w-[calc(100%+16px)] -mx-2 items-center gap-1 rounded-md px-2 text-left hover:bg-[var(--wati-surface-subtle)]"
    >
      <span className="shrink-0 text-muted-foreground">{ticket.id.replace('TKT-', '#')}</span>
      <span className="min-w-0 flex-1 truncate group-hover:underline">{ticket.title}</span>
      <ArrowUpRight className="size-4 shrink-0 text-[var(--wati-text-caption)] opacity-0 group-hover:opacity-100" aria-hidden />
    </button>
  );
}

// --- The three columns ----------------------------------------------------------

export function TicketsView({
  tickets, listTickets, setTickets, listTitle, selectedId, onSelect, onToggleSidebar, isDetailsOpen, onToggleDetails, onOpenConversation, conversationOf, onNew, onActivity, canSeeConversations = true, onSaveView,
}: {
  /** Saves the list's filters as a custom filter in the side nav. */
  onSaveView?: (name: string, filters: Segment[], oldFirst: boolean) => void;
  /** Off for people with ticket access only (NF): conversation details stay hidden (R9.6). */
  canSeeConversations?: boolean;
  /** Edits and comments, for the linked conversation's history (R2.6). */
  onActivity?: (ticket: Ticket, event: { action: string; value?: string }) => void;
  /** The list's plus: opens the quick-create card. */
  onNew: () => void;
  isDetailsOpen: boolean;
  onToggleDetails: () => void;
  /** Every ticket; the selected one stays open even after it leaves the view. */
  tickets: Ticket[];
  /** The tickets in the current view. */
  listTickets: Ticket[];
  setTickets: React.Dispatch<React.SetStateAction<Ticket[]>>;
  listTitle: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleSidebar: () => void;
  onOpenConversation: (conversationId: string) => void;
  conversationOf: (conversationId: string) => { assignee: string; status: string } | undefined;
}) {
  const ticket = tickets.find((t) => t.id === selectedId) ?? null;
  const others = ticket
    ? tickets
      .filter((t) => t.contactName === ticket.contactName && t.id !== ticket.id)
      .sort((a, b) => Number(isOpen(b.status)) - Number(isOpen(a.status)))
    : [];

  const update = (patch: Partial<Ticket>, event?: NewEvent) => {
    if (!ticket) return;
    setTickets((all) => all.map((t) => t.id !== ticket.id ? t : {
      ...applyPatch(t, patch),
      activity: event ? [...t.activity, { kind: 'event' as const, id: `e${Date.now()}`, by: ME, at: nowLabel(), ...event }] : t.activity,
    }));
    if (event) onActivity?.(ticket, event);
  };
  // Status from the ticket header. Solving with required fields empty (R9.7)
  // stops, says what's missing and opens Details, where they're marked.
  const pickStatus = (name: string) => {
    if (!ticket || name === statusName(ticket)) return;
    const opt = STATUS_OPTIONS.find((o) => o.name === name)!;
    const missing = missingRequired(ticket, 'solve');
    if (opt.category === 'Solved' && missing.length) {
      showInfoToast(`Fill in ${missing.join(', ')} to solve this ticket`);
      if (!isDetailsOpen) onToggleDetails();
      return;
    }
    update({ status: opt.category, statusName: opt.isDefault ? undefined : name }, { icon: 'status', action: 'changed status to', value: name });
  };
  const editActivity = (fn: (items: ActivityItem[]) => ActivityItem[]) =>
    ticket && setTickets((all) => all.map((t) => (t.id !== ticket.id ? t : { ...t, activity: fn(t.activity) })));
  const editComment = (id: string, text: string) =>
    editActivity((items) => items.map((a) => (a.kind === 'comment' && a.id === id ? { ...a, text, edited: true } : a)));
  const deleteComment = (id: string) => {
    editActivity((items) => items.filter((a) => a.id !== id));
    showSuccessToast('Comment deleted');
  };
  const saveNote = (text: string) =>
    update({ note: text ? { text, by: ME, at: nowLabel() } : undefined }, { icon: 'note', action: text ? 'updated the note' : 'cleared the note' });
  const noActionNeeded = () => ticket && (ticket.noActionNeeded
    ? update({ status: 'In progress', statusName: undefined, noActionNeeded: false }, { icon: 'status', action: 'unarchived this ticket' })
    : update({ status: 'Solved', statusName: undefined, noActionNeeded: true }, { icon: 'status', action: 'archived this ticket' }));
  const remove = () => {
    if (!ticket) return;
    const t = ticket;
    update({ deleted: { by: ME, at: new Date() } }, { icon: 'deleted', action: 'deleted this ticket' });
    showSuccessToast(`Ticket ${t.id.replace('TKT-', '#')} deleted`, { label: 'Undo', onClick: () => restoreById(t.id) });
  };
  const restoreById = (id: string) => {
    setTickets((all) => all.map((t) => t.id !== id ? t : {
      ...t,
      deleted: undefined,
      activity: [...t.activity, { kind: 'event' as const, id: `e${Date.now()}`, by: ME, at: nowLabel(), icon: 'restored' as const, action: 'restored this ticket' }],
    }));
    const t = tickets.find((x) => x.id === id);
    if (t) onActivity?.(t, { action: 'restored this ticket' });
  };

  const comment = (text: string) => {
    if (!ticket) return;
    // Anyone mentioned starts following the ticket.
    const mentioned = TEAMMATES.filter((n) => text.includes(`@${n}`) && n !== ME);
    setTickets((all) => all.map((t) => t.id !== ticket.id ? t : {
      ...t,
      activity: [...t.activity, { kind: 'comment' as const, id: `c${Date.now()}`, by: ME, text, at: nowLabel() }],
      followers: [...t.followers, ...mentioned.filter((n) => !t.followers.includes(n))],
    }));
    onActivity?.(ticket, { action: 'commented on this ticket' });
  };

  return (
    <ResizablePanelGroup direction="horizontal" className="flex-1">
      <ResizablePanel id="ticket-list" order={1} defaultSize={25} minSize={20} maxSize={35}>
        <div className="h-full flex flex-col">
        <div className="flex-1 min-h-0">
        <TicketList
          tickets={listTickets}
          title={listTitle}
          selectedId={selectedId}
          onSelect={onSelect}
          onToggleSidebar={onToggleSidebar}
          onNew={onNew}
          onSaveView={onSaveView}
        />
        </div>
        </div>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel id="ticket" order={2} defaultSize={50} minSize={35}>
        {ticket ? (
          <TicketDetail
            key={ticket.id}
            ticket={ticket}
            others={others}
            onSelectTicket={onSelect}
            isDetailsOpen={isDetailsOpen}
            onToggleDetails={onToggleDetails}
            onChange={(p) => update(p)}
            onComment={comment}
            onEditComment={editComment}
            onDeleteComment={deleteComment}
            onNote={saveNote}
            onNoActionNeeded={noActionNeeded}
            onStatus={pickStatus}
            onDelete={remove}
            onRestore={() => restoreById(ticket.id)}
            onOpenConversation={() => ticket.conversationId && onOpenConversation(ticket.conversationId)}
            canSeeConversation={canSeeConversations}
          />
        ) : (
          <div className="h-full flex items-center justify-center bg-gray-50">
            <p className="text-[var(--wati-text-caption)]">Select a ticket</p>
          </div>
        )}
      </ResizablePanel>
      {isDetailsOpen && <>
      <ResizableHandle />
      <ResizablePanel id="ticket-details" order={3} defaultSize={25} minSize={20} maxSize={35}>
        {ticket ? (
          <TicketProperties
            key={ticket.id}
            ticket={ticket}
            conversation={ticket.conversationId && canSeeConversations ? conversationOf(ticket.conversationId) : undefined}
            hideConversation={!canSeeConversations}
            onSet={(key, value, event) => update({ [key]: value } as Partial<Ticket>, event)}
            onChange={(p) => update(p)}
            onOpenConversation={() => ticket.conversationId && onOpenConversation(ticket.conversationId)}
            onOpenContact={() => onOpenConversation(ticket.contactId)}
          />
        ) : (
          <div className="h-full bg-gray-50 border-l border-gray-200" />
        )}
      </ResizablePanel>
      </>}
    </ResizablePanelGroup>
  );
}

export default TicketsView;
