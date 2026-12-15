import React, { useState, useSyncExternalStore } from 'react';
import { ChevronDown, ChevronRight, Info, Pencil, Plus } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Switch } from './ui/switch';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { showSuccessToast } from './HarmonyToast';
import { StatusIcon } from './TicketsView';
import {
  AUTO_CLOSE_OPTIONS, AUTO_SOLVE_OPTIONS, BUILT_IN_REQUIRABLE, CUSTOMIZABLE, FIELD_TYPE_LABEL, MAX_CUSTOM_STATUSES, SYSTEM, TICKET_STATUSES,
  CategoryNode, FieldDef, FieldType, Ticket, TicketConfig, TicketStatus,
  categoryUse, configId, getTicketConfig, nowLabel, setTicketConfig, subscribeTicketConfig,
} from '../data/tickets';

// The Tickets tab of the Team Inbox settings modal (PRD R1.5, R1.9, R5.1, R5.5,
// R9.2, R9.3, R9.7). Same building blocks as the Chat tab: grey cards with a
// title, a line of help and a control on the right. Changes apply as they're
// made; renames carry through to the tickets that use the name.

export type TicketSettingsSection = 'tickets-general' | 'tickets-statuses' | 'tickets-categories' | 'tickets-fields';
export const TICKET_SETTINGS_SECTIONS: { id: TicketSettingsSection; label: string }[] = [
  { id: 'tickets-general', label: 'General' },
  { id: 'tickets-statuses', label: 'Statuses' },
  { id: 'tickets-categories', label: 'Categories' },
  { id: 'tickets-fields', label: 'Fields' },
];

type TicketsSetter = React.Dispatch<React.SetStateAction<Ticket[]>>;

export const useTicketConfig = () => useSyncExternalStore(subscribeTicketConfig, getTicketConfig);
const update = (fn: (c: TicketConfig) => TicketConfig) => setTicketConfig(fn);

// --- Building blocks, as in the Chat tab -------------------------------------------

export const CARD = 'rounded-[12px] bg-[var(--wati-surface-subtle)]';
const TITLE = 'text-[14px] leading-[20px] font-medium text-[var(--wati-text-title)]';
const HELP = 'text-[12px] leading-[17.4px] text-[var(--wati-text-caption)]';

/** One setting: title and help on the left, its control on the right. */
export function SettingRow({ title, help, children }: React.PropsWithChildren<{ title: string; help: string }>) {
  return (
    <div className={`${CARD} flex items-start gap-4 px-4 py-[14px]`}>
      <div className="min-w-0 flex-1">
        <p className={TITLE}>{title}</p>
        <p className={`${HELP} pt-[2px]`}>{help}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/** A group heading over a card of rows, with its action on the right. */
function GroupHead({ children, action }: React.PropsWithChildren<{ action?: React.ReactNode }>) {
  return (
    <div className="flex h-8 items-center gap-2 px-1">
      <div className="flex min-w-0 flex-1 items-center gap-2 text-[14px] font-medium text-[var(--wati-text-title)]">{children}</div>
      {action}
    </div>
  );
}

/** Rows inside a grey card, split by white lines. */
const LIST = `${CARD} flex flex-col divide-y divide-white overflow-hidden`;
const ROW = 'group flex min-h-[44px] items-center gap-3 px-4 py-2';

function AddButton({ onClick, children, disabled }: React.PropsWithChildren<{ onClick: () => void; disabled?: boolean }>) {
  return (
    <Button variant="ghost" size="sm" className="h-7 px-2 text-[14px] text-[var(--wati-text-subtitle)]" onClick={onClick} disabled={disabled}>
      <Plus className="size-[14px]" /> {children}
    </Button>
  );
}

/** Text that turns into an input on click; Enter or blur saves, Esc cancels. */
function InlineName({ value, onSave, className = '', label, placeholder }: { value: string; onSave: (v: string) => void; className?: string; label: string; placeholder?: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (!editing) {
    return (
      <button type="button" onClick={() => { setDraft(value); setEditing(true); }} aria-label={`Rename ${value || label}`}
        className={`group/name inline-flex min-w-0 max-w-full items-center gap-[6px] rounded-md px-1 -mx-1 text-left hover:bg-white ${className}`}>
        <span className={`truncate ${value ? '' : 'text-[var(--wati-text-disabled)]'}`}>{value || placeholder}</span>
        <Pencil className="size-[12px] shrink-0 text-[var(--wati-text-disabled)] opacity-0 group-hover/name:opacity-100" />
      </button>
    );
  }
  const save = () => { const v = draft.trim(); if (v !== value && (v || placeholder)) onSave(v); setEditing(false); };
  return (
    <Input
      autoFocus value={draft} aria-label={label} placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { e.stopPropagation(); setEditing(false); } }}
      className="h-7 max-w-[300px] bg-white text-[14px]"
    />
  );
}

/** A name to add, inline in a list. */
function AddName({ placeholder, onAdd, onCancel, indent = 0 }: { placeholder: string; onAdd: (name: string) => void; onCancel: () => void; indent?: number }) {
  const [v, setV] = useState('');
  const add = () => { if (v.trim()) onAdd(v.trim()); };
  return (
    <div className="flex items-center gap-2 px-4 py-2" style={{ paddingLeft: 16 + indent * 20 }}>
      <Input autoFocus value={v} placeholder={placeholder} aria-label={placeholder} onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') add(); if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }}
        className="h-8 max-w-[280px] bg-white text-[14px]" />
      <Button size="sm" onClick={add} disabled={!v.trim()}>Add</Button>
      <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
    </div>
  );
}

const sysEvent = (action: string, value?: string) =>
  ({ kind: 'event' as const, id: `e${Date.now()}${Math.random().toString(36).slice(2, 6)}`, by: SYSTEM, icon: 'status' as const, action, value, at: nowLabel() });

// --- General (R1.5) -----------------------------------------------------------------

function General() {
  const c = useTicketConfig();
  return (
    <div className="flex flex-col gap-3">
      <SettingRow title="Tickets follow the conversation" help="Each ticket stays with its conversation: same assignee, its own messages and first response time. Turn off if colleagues outside the chat, such as a warehouse team, often handle tickets.">
        <Switch checked={c.followConversation} onCheckedChange={(v) => update((x) => ({ ...x, followConversation: v }))} aria-label="Tickets follow the conversation" />
      </SettingRow>
      <SettingRow title="Create a ticket for every new conversation" help="Works on all Team Inbox channels. Only conversations that start after you turn this on get a ticket. If the contact already has an unsolved ticket, the conversation is linked to it instead.">
        <Switch checked={c.ticketPerConversation} onCheckedChange={(v) => update((x) => ({ ...x, ticketPerConversation: v }))} aria-label="Create a ticket for every new conversation" />
      </SettingRow>
      <SettingRow title="Solve tickets waiting on the customer after" help="A reply from the customer stops the timer and moves the ticket back to In progress.">
        <Select value={String(c.autoSolveDays ?? 'off')} onValueChange={(v) => update((x) => ({ ...x, autoSolveDays: v === 'off' ? null : Number(v) }))}>
          <SelectTrigger className="h-8 w-[120px] bg-white text-[14px]" aria-label="Solve tickets waiting on the customer after"><SelectValue /></SelectTrigger>
          <SelectContent>
            {AUTO_SOLVE_OPTIONS.map((d) => <SelectItem key={String(d)} value={String(d ?? 'off')}>{d === null ? 'Off' : `${d} ${d === 1 ? 'day' : 'days'}`}</SelectItem>)}
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow title="Close solved tickets after" help="Closed tickets can’t be edited. The customer’s next request gets a new ticket.">
        <Select value={String(c.autoCloseDays)} onValueChange={(v) => update((x) => ({ ...x, autoCloseDays: Number(v) }))}>
          <SelectTrigger className="h-8 w-[120px] bg-white text-[14px]" aria-label="Close solved tickets after"><SelectValue /></SelectTrigger>
          <SelectContent>
            {AUTO_CLOSE_OPTIONS.map((d) => <SelectItem key={d} value={String(d)}>{d} {d === 1 ? 'day' : 'days'}</SelectItem>)}
          </SelectContent>
        </Select>
      </SettingRow>
      <p className={`${HELP} px-1`}>A new number applies to tickets that start counting after you change it.</p>
    </div>
  );
}

// --- Statuses (R1.9) ---------------------------------------------------------------

function AddStatus({ category, onDone }: { category: TicketStatus; onDone: () => void }) {
  const c = useTicketConfig();
  const [name, setName] = useState('');
  const taken = c.statuses.some((s) => s.name.toLowerCase() === name.trim().toLowerCase());
  const add = () => {
    if (!name.trim() || taken) return;
    update((x) => ({ ...x, statuses: [...x.statuses, { id: configId('s'), name: name.trim(), category, isDefault: false, enabled: true }] }));
    onDone();
  };
  const keys = (e: React.KeyboardEvent) => { if (e.key === 'Enter') add(); if (e.key === 'Escape') { e.stopPropagation(); onDone(); } };
  return (
    <div className="flex flex-col gap-2 px-4 py-3">
      <div className="flex gap-2">
        <Input autoFocus placeholder="Status name" aria-label="Status name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={keys} className="h-8 w-[220px] bg-white text-[14px]" />
      </div>
      <div className="flex items-center justify-end gap-2">
        {taken && <p className="mr-auto text-xs text-[var(--wati-text-error-default)]">That name is taken</p>}
        <Button variant="ghost" size="sm" onClick={onDone}>Cancel</Button>
        <Button size="sm" onClick={add} disabled={!name.trim() || taken}>Add status</Button>
      </div>
    </div>
  );
}

function Statuses({ tickets, setTickets }: { tickets: Ticket[]; setTickets: TicketsSetter }) {
  const c = useTicketConfig();
  const [adding, setAdding] = useState<TicketStatus | null>(null);
  const customCount = c.statuses.filter((s) => !s.isDefault).length;

  const rename = (id: string, name: string) => {
    const old = c.statuses.find((s) => s.id === id)!;
    if (!name || c.statuses.some((s) => s.id !== id && s.name.toLowerCase() === name.toLowerCase())) return;
    update((x) => ({ ...x, statuses: x.statuses.map((s) => (s.id === id ? { ...s, name } : s)) }));
    // A default status isn't stored on tickets, so only custom names carry over.
    if (!old.isDefault) setTickets((all) => all.map((t) => (t.statusName === old.name ? { ...t, statusName: name } : t)));
  };
  const toggle = (id: string, enabled: boolean) => {
    const s = c.statuses.find((x) => x.id === id)!;
    update((x) => ({ ...x, statuses: x.statuses.map((y) => (y.id === id ? { ...y, enabled } : y)) }));
    if (enabled) return;
    // Tickets using a turned-off status move to their category's default (R1.9).
    const fallback = c.statuses.find((x) => x.category === s.category && x.isDefault)!.name;
    const moved = tickets.filter((t) => t.statusName === s.name).length;
    setTickets((all) => all.map((t) => (t.statusName !== s.name ? t : { ...t, statusName: undefined, activity: [...t.activity, sysEvent('changed status to', fallback)] })));
    if (moved) showSuccessToast(`${moved} ${moved === 1 ? 'ticket' : 'tickets'} moved to ${fallback}`);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className={`${HELP} px-1`}>
        Add statuses under four of the six fixed categories; views, timers and reports work by category. Click a name to rename it. {customCount} of {MAX_CUSTOM_STATUSES} custom statuses used.
      </p>
      {TICKET_STATUSES.map((cat) => {
        const rows = c.statuses.filter((s) => s.category === cat);
        const custom = CUSTOMIZABLE.includes(cat);
        return (
          <section key={cat} className="flex flex-col gap-1">
            <GroupHead action={custom && adding !== cat
              ? <AddButton disabled={customCount >= MAX_CUSTOM_STATUSES} onClick={() => setAdding(cat)}>Add status</AddButton>
              : !custom ? <span className="text-[12px] text-[var(--wati-text-caption)]">Default</span> : null}>
              <StatusIcon status={cat} /> {cat}
            </GroupHead>
            <div className={LIST}>
              {rows.map((s) => (
                <div key={s.id} className={`${ROW} ${s.enabled ? '' : 'opacity-50'}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[14px] text-[var(--wati-text-title)]">
                      <InlineName value={s.name} label="Status name" onSave={(v) => rename(s.id, v)} />
                      {s.isDefault && custom && <span className="text-[12px] text-[var(--wati-text-caption)]">Default</span>}
                    </div>
                  </div>
                  {!s.isDefault && <Switch checked={s.enabled} onCheckedChange={(v) => toggle(s.id, v)} aria-label={`${s.name} on`} />}
                </div>
              ))}
              {adding === cat && <AddStatus category={cat} onDone={() => setAdding(null)} />}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// --- Categories (R5.1, R5.5) --------------------------------------------------------

const LEVEL = ['category', 'subcategory', 'issue type'];

/** Changes one node, found by id, anywhere in the tree. */
function mapTree(nodes: CategoryNode[], id: string, fn: (n: CategoryNode) => CategoryNode): CategoryNode[] {
  return nodes.map((n) => (n.id === id ? fn(n) : { ...n, children: mapTree(n.children, id, fn) }));
}

function CategoryRows({ nodes, path, tickets, setTickets, open, setOpen, adding, setAdding }: {
  nodes: CategoryNode[]; path: string[]; tickets: Ticket[]; setTickets: TicketsSetter;
  open: Set<string>; setOpen: (fn: (s: Set<string>) => Set<string>) => void;
  adding: string | null; setAdding: (id: string | null) => void;
}) {
  const level = path.length;
  return <>
    {nodes.map((n) => {
      const here = [...path, n.name];
      const expanded = open.has(n.id);
      const count = categoryUse(tickets, here);
      const rename = (name: string) => {
        if (!name || nodes.some((x) => x.id !== n.id && x.name === name)) return;
        update((x) => ({ ...x, categories: mapTree(x.categories, n.id, (y) => ({ ...y, name })) }));
        // Every ticket shows the new name (R5.5).
        setTickets((all) => all.map((t) => {
          if (!here.every((p, i) => t.category[i] === p)) return t;
          const category = [...t.category] as Ticket['category'];
          category[level] = name;
          return { ...t, category };
        }));
      };
      return (
        <React.Fragment key={n.id}>
          <div className={`${ROW} ${n.enabled ? '' : 'opacity-50'}`} style={{ paddingLeft: 12 + level * 20 }}>
            {n.children.length > 0 ? (
              <button type="button" onClick={() => setOpen((s) => { const x = new Set(s); if (x.has(n.id)) x.delete(n.id); else x.add(n.id); return x; })}
                aria-label={expanded ? `Collapse ${n.name}` : `Expand ${n.name}`} className="rounded p-[2px] text-[var(--wati-text-caption)] hover:bg-white">
                {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
              </button>
            ) : <span className="size-5 shrink-0" />}
            <div className="min-w-0 flex-1 text-[14px] text-[var(--wati-text-title)]"><InlineName value={n.name} label={`${LEVEL[level]} name`} onSave={rename} /></div>
            {level < 2 && (
              <button type="button" title={`Add ${LEVEL[level + 1]}`} aria-label={`Add ${LEVEL[level + 1]} under ${n.name}`}
                onClick={() => { setAdding(n.id); setOpen((s) => new Set(s).add(n.id)); }}
                className="rounded p-1 text-[var(--wati-text-caption)] opacity-0 hover:bg-white hover:text-[var(--wati-text-title)] group-hover:opacity-100 focus-visible:opacity-100">
                <Plus className="size-4" />
              </button>
            )}
            <span className="w-[64px] text-right text-[12px] text-[var(--wati-text-caption)] tabular-nums">{count} {count === 1 ? 'ticket' : 'tickets'}</span>
            <Switch checked={n.enabled} aria-label={`${n.name} on`}
              onCheckedChange={(v) => update((x) => ({ ...x, categories: mapTree(x.categories, n.id, (y) => ({ ...y, enabled: v })) }))} />
          </div>
          {expanded && (
            <CategoryRows nodes={n.children} path={here} tickets={tickets} setTickets={setTickets} open={open} setOpen={setOpen} adding={adding} setAdding={setAdding} />
          )}
          {adding === n.id && (
            <AddName
              indent={level + 1}
              placeholder={`New ${LEVEL[level + 1]} under ${n.name}`}
              onCancel={() => setAdding(null)}
              onAdd={(name) => {
                if (n.children.some((x) => x.name === name)) return;
                update((x) => ({ ...x, categories: mapTree(x.categories, n.id, (y) => ({ ...y, children: [...y.children, { id: configId('cat'), name, enabled: true, children: [] }] })) }));
                setAdding(null);
              }}
            />
          )}
        </React.Fragment>
      );
    })}
  </>;
}

function Categories({ tickets, setTickets }: { tickets: Ticket[]; setTickets: TicketsSetter }) {
  const c = useTicketConfig();
  const [open, setOpen] = useState<Set<string>>(() => new Set(c.categories.map((n) => n.id)));
  const [adding, setAdding] = useState<string | null>(null);
  const uncategorized = tickets.filter((t) => !t.deleted && !t.category[0]).length;
  return (
    <div className="flex flex-col gap-1">
      <GroupHead action={<AddButton onClick={() => setAdding('root')}>Add category</AddButton>}>
        <span className={`${HELP} font-normal`}>Up to three levels. Turned off: can’t be picked; tickets already using it keep it.</span>
      </GroupHead>
      <div className={LIST}>
        {adding === 'root' && (
          <AddName placeholder="New category" onCancel={() => setAdding(null)} onAdd={(name) => {
            if (c.categories.some((x) => x.name === name)) return;
            update((x) => ({ ...x, categories: [...x.categories, { id: configId('cat'), name, enabled: true, children: [] }] }));
            setAdding(null);
          }} />
        )}
        <CategoryRows nodes={c.categories} path={[]} tickets={tickets} setTickets={setTickets} open={open} setOpen={setOpen} adding={adding} setAdding={setAdding} />
        <div className={`${ROW} text-[12px] text-[var(--wati-text-caption)]`} style={{ paddingLeft: 12 }}>
          <span className="size-5 shrink-0" />
          <span className="flex-1">Uncategorized</span>
          <span className="w-[64px] text-right text-[12px] tabular-nums">{uncategorized} {uncategorized === 1 ? 'ticket' : 'tickets'}</span>
          <span className="w-8" />
        </div>
      </div>
    </div>
  );
}

// --- Fields and tags (R9.2, R9.3, R9.7) --------------------------------------------

const BUILT_IN_TYPE: Record<(typeof BUILT_IN_REQUIRABLE)[number], string> = {
  Title: 'Text', Category: 'Drop-down', Assignee: 'Drop-down', Priority: 'Drop-down', 'Ticket tags': 'Multi-select',
};

function AddFieldDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const c = useTicketConfig();
  const [label, setLabel] = useState('');
  const [type, setType] = useState<FieldType>('text');
  const [options, setOptions] = useState('');
  const needsOptions = type === 'select' || type === 'multiselect';
  const opts = options.split('\n').map((o) => o.trim()).filter(Boolean);
  const taken = [...BUILT_IN_REQUIRABLE, ...c.fields.map((f) => f.label)].some((x) => x.toLowerCase() === label.trim().toLowerCase());
  const valid = label.trim() && !taken && (!needsOptions || opts.length > 0);
  const add = () => {
    if (!valid) return;
    update((x) => ({ ...x, fields: [...x.fields, { id: configId('f'), label: label.trim(), type, options: needsOptions ? opts : [], enabled: true }] }));
    setLabel(''); setType('text'); setOptions('');
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader><DialogTitle className="text-base font-medium">Add field</DialogTitle></DialogHeader>
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-[14px] font-medium text-[var(--wati-text-title)]">
            Name
            <Input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Store location" />
            {taken && <span className="text-xs font-normal text-[var(--wati-text-error-default)]">That name is taken</span>}
          </label>
          <div className="flex flex-col gap-1 text-[14px] font-medium text-[var(--wati-text-title)]">
            Type
            <Select value={type} onValueChange={(v) => setType(v as FieldType)}>
              <SelectTrigger aria-label="Field type"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(FIELD_TYPE_LABEL) as FieldType[]).map((t) => <SelectItem key={t} value={t}>{FIELD_TYPE_LABEL[t]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {needsOptions && (
            <label className="flex flex-col gap-1 text-[14px] font-medium text-[var(--wati-text-title)]">
              Options, one per line
              <Textarea rows={4} value={options} onChange={(e) => setOptions(e.target.value)} />
            </label>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={add} disabled={!valid}>Add field</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Fields({ tickets, setTickets }: { tickets: Ticket[]; setTickets: TicketsSetter }) {
  const c = useTicketConfig();
  const [adding, setAdding] = useState(false);
  const [newTag, setNewTag] = useState(false);
  const flip = (list: 'requiredToCreate' | 'requiredToSolve', attr: string, on: boolean) =>
    update((x) => ({ ...x, [list]: on ? [...x[list], attr] : x[list].filter((a) => a !== attr) }));
  const tagUse = (name: string) => tickets.filter((t) => !t.deleted && t.tags.includes(name)).length;
  const renameField = (id: string, old: string, name: string) => {
    if (!name || [...BUILT_IN_REQUIRABLE, ...c.fields.map((f) => f.label)].some((x) => x.toLowerCase() === name.toLowerCase())) return;
    update((x) => ({
      ...x,
      fields: x.fields.map((f) => (f.id === id ? { ...f, label: name } : f)),
      requiredToCreate: x.requiredToCreate.map((a) => (a === old ? name : a)),
      requiredToSolve: x.requiredToSolve.map((a) => (a === old ? name : a)),
    }));
    setTickets((all) => all.map((t) => ({ ...t, fields: t.fields.map((f) => (f.label === old ? { ...f, label: name } : f)) })));
  };

  const rows: { key: string; label: string; type: string; field?: FieldDef }[] = [
    ...BUILT_IN_REQUIRABLE.map((a) => ({ key: a, label: a, type: BUILT_IN_TYPE[a] })),
    ...c.fields.map((f) => ({ key: f.id, label: f.label, type: FIELD_TYPE_LABEL[f.type], field: f })),
  ];
  const COLS = 'grid grid-cols-[minmax(0,1fr)_120px_96px_96px_56px] items-center gap-2';

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-1">
        <GroupHead action={<AddButton onClick={() => setAdding(true)}>Add field</AddButton>}>
          Ticket fields
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-label="About required fields" className="text-[var(--wati-text-caption)] hover:text-[var(--wati-text-title)]"><Info className="size-[14px]" /></button>
            </TooltipTrigger>
            <TooltipContent side="right" className="max-w-[260px] text-[12px] leading-[17px]">
              Required fields aren’t checked for tickets created by rules, auto-solved tickets, or archived tickets.
            </TooltipContent>
          </Tooltip>
        </GroupHead>
        <div className={LIST}>
          <div className={`${COLS} px-4 py-2 text-[12px] text-[var(--wati-text-caption)]`}>
            <span>Field</span>
            <span>Format</span>
            <span className="text-center">Required to create</span>
            <span className="text-center">Required to solve</span>
            <span className="text-right">On</span>
          </div>
          {rows.map((r) => {
            const on = r.field ? r.field.enabled : true;
            return (
              <div key={r.key} className={`${COLS} min-h-[44px] px-4 py-2 ${on ? '' : 'opacity-50'}`}>
                <div className="min-w-0 text-[14px] text-[var(--wati-text-title)]">
                  {r.field ? <InlineName value={r.label} label="Field name" onSave={(v) => renameField(r.key, r.label, v)} /> : <span>{r.label}</span>}
                </div>
                <span className="truncate text-[14px] text-[var(--wati-text-subtitle)]">{r.type}</span>
                {(['requiredToCreate', 'requiredToSolve'] as const).map((list) => (
                  <span key={list} className="flex justify-center">
                    <Checkbox
                      checked={on && c[list].includes(r.label)}
                      disabled={!on}
                      onCheckedChange={(v) => flip(list, r.label, v === true)}
                      aria-label={`${r.label} ${list === 'requiredToCreate' ? 'required to create' : 'required to solve'}`}
                      className="border-[var(--wati-border-hover)] bg-white data-[state=checked]:border-[var(--wati-border-primary-default)]"
                    />
                  </span>
                ))}
                <span className="flex justify-end">
                  {r.field && <Switch checked={r.field.enabled} aria-label={`${r.label} on`} onCheckedChange={(v) => update((x) => ({ ...x, fields: x.fields.map((f) => (f.id === r.key ? { ...f, enabled: v } : f)) }))} />}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-1">
        <GroupHead action={!newTag && <AddButton onClick={() => setNewTag(true)}>Add tag</AddButton>}>
          Ticket tags <span className="font-normal text-[12px] text-[var(--wati-text-caption)]">Separate from contact tags</span>
        </GroupHead>
        <div className={LIST}>
          {newTag && (
            <AddName placeholder="New ticket tag" onCancel={() => setNewTag(false)} onAdd={(name) => {
              const n = name.toLowerCase();
              if (c.tags.some((t) => t.name === n)) return;
              update((x) => ({ ...x, tags: [...x.tags, { id: configId('tag'), name: n, enabled: true }] }));
              setNewTag(false);
            }} />
          )}
          {c.tags.map((t) => (
            <div key={t.id} className={`${ROW} ${t.enabled ? '' : 'opacity-50'}`}>
              <div className="min-w-0 flex-1 text-[14px] text-[var(--wati-text-title)]">
                <InlineName value={t.name} label="Tag name" onSave={(name) => {
                  const n = name.toLowerCase();
                  if (!n || c.tags.some((x) => x.id !== t.id && x.name === n)) return;
                  update((x) => ({ ...x, tags: x.tags.map((y) => (y.id === t.id ? { ...y, name: n } : y)) }));
                  setTickets((all) => all.map((k) => (k.tags.includes(t.name) ? { ...k, tags: k.tags.map((g) => (g === t.name ? n : g)) } : k)));
                }} />
              </div>
              <span className="w-[64px] text-right text-[12px] text-[var(--wati-text-caption)] tabular-nums">{tagUse(t.name)} {tagUse(t.name) === 1 ? 'ticket' : 'tickets'}</span>
              <Switch checked={t.enabled} aria-label={`${t.name} on`} onCheckedChange={(v) => update((x) => ({ ...x, tags: x.tags.map((y) => (y.id === t.id ? { ...y, enabled: v } : y)) }))} />
            </div>
          ))}
        </div>
      </section>
      <AddFieldDialog open={adding} onOpenChange={setAdding} />
    </div>
  );
}

/** Sections of the Tickets tab, as underlined text tabs under the modal's tab bar. */
export function TicketSettings({ section, onSectionChange, tickets, setTickets }: {
  section: TicketSettingsSection; onSectionChange: (s: TicketSettingsSection) => void; tickets: Ticket[]; setTickets: TicketsSetter;
}) {
  return (
    <div className="flex flex-col">
      <nav aria-label="Ticket settings" className="flex gap-5 border-b border-black/[0.06] mb-4">
        {TICKET_SETTINGS_SECTIONS.map((s) => (
          <button key={s.id} type="button" onClick={() => onSectionChange(s.id)} aria-current={section === s.id ? 'page' : undefined}
            className={`-mb-px border-b-2 pb-2 text-[14px] ${section === s.id ? 'border-[var(--wati-border-primary-default)] font-medium text-[var(--wati-text-title)]' : 'border-transparent text-[var(--wati-text-subtitle)] hover:text-[var(--wati-text-title)]'}`}>
            {s.label}
          </button>
        ))}
      </nav>
      {section === 'tickets-general' && <General />}
      {section === 'tickets-statuses' && <Statuses tickets={tickets} setTickets={setTickets} />}
      {section === 'tickets-categories' && <Categories tickets={tickets} setTickets={setTickets} />}
      {section === 'tickets-fields' && <Fields tickets={tickets} setTickets={setTickets} />}
    </div>
  );
}
