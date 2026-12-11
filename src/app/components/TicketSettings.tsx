import React, { useState, useSyncExternalStore } from 'react';
import { ChevronDown, ChevronRight, Pencil, Plus } from 'lucide-react';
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

// Settings › Tickets (PRD R1.5, R1.9, R5.1, R9.2, R9.3, R9.7). Changes apply as
// they're made, as elsewhere in Wati's settings; renames carry through to the
// tickets that use the name.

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

function Page({ title, intro, children }: React.PropsWithChildren<{ title: string; intro: string }>) {
  return (
    <div className="max-w-[880px] px-8 py-6">
      <h1 className="text-xl font-semibold text-[#1b1d1c]">{title}</h1>
      <p className="mt-1 mb-6 text-sm text-[#505451]">{intro}</p>
      {children}
    </div>
  );
}

/** Text that turns into an input on click; Enter or blur saves, Esc cancels. */
function InlineName({ value, onSave, className = '', label }: { value: string; onSave: (v: string) => void; className?: string; label: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (!editing) {
    return (
      <button type="button" onClick={() => { setDraft(value); setEditing(true); }} aria-label={`Rename ${value}`}
        className={`group inline-flex min-w-0 items-center gap-[6px] rounded-md px-1 -mx-1 text-left hover:bg-[#f6f7f6] ${className}`}>
        <span className="truncate">{value}</span>
        <Pencil className="size-[12px] shrink-0 text-[#a3a8a5] opacity-0 group-hover:opacity-100" />
      </button>
    );
  }
  const save = () => { const v = draft.trim(); if (v && v !== value) onSave(v); setEditing(false); };
  return (
    <Input
      autoFocus value={draft} aria-label={label}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
      className="h-8 max-w-[280px]"
    />
  );
}

const sysEvent = (action: string, value?: string) =>
  ({ kind: 'event' as const, id: `e${Date.now()}${Math.random().toString(36).slice(2, 6)}`, by: SYSTEM, icon: 'status' as const, action, value, at: nowLabel() });

// --- General (R1.5) -----------------------------------------------------------------

function General() {
  const c = useTicketConfig();
  return (
    <Page title="General" intro="When tickets solve and close on their own.">
      <div className="flex flex-col divide-y divide-[#e7e9e8] rounded-[10px] border border-[#e7e9e8]">
        <div className="flex items-start gap-6 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#1b1d1c]">Solve tickets waiting on the customer after</p>
            <p className="mt-1 text-sm text-[#848a86]">
              Applies to every status under Waiting on customer. A reply from the customer stops the timer and moves the ticket back to In progress.
              A new number applies to tickets that start waiting after you change it.
            </p>
          </div>
          <Select value={String(c.autoSolveDays ?? 'off')} onValueChange={(v) => update((x) => ({ ...x, autoSolveDays: v === 'off' ? null : Number(v) }))}>
            <SelectTrigger className="w-[140px]" aria-label="Solve tickets waiting on the customer after"><SelectValue /></SelectTrigger>
            <SelectContent>
              {AUTO_SOLVE_OPTIONS.map((d) => <SelectItem key={String(d)} value={String(d ?? 'off')}>{d === null ? 'Off' : `${d} ${d === 1 ? 'day' : 'days'}`}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-start gap-6 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#1b1d1c]">Close solved tickets after</p>
            <p className="mt-1 text-sm text-[#848a86]">
              Closed tickets can’t be edited or reopened; the customer’s next request gets a new ticket. Reopening a solved ticket restarts the timer.
            </p>
          </div>
          <Select value={String(c.autoCloseDays)} onValueChange={(v) => update((x) => ({ ...x, autoCloseDays: Number(v) }))}>
            <SelectTrigger className="w-[140px]" aria-label="Close solved tickets after"><SelectValue /></SelectTrigger>
            <SelectContent>
              {AUTO_CLOSE_OPTIONS.map((d) => <SelectItem key={d} value={String(d)}>{d} {d === 1 ? 'day' : 'days'}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
    </Page>
  );
}

// --- Statuses (R1.9) ---------------------------------------------------------------

function AddStatus({ category, onDone }: { category: TicketStatus; onDone: () => void }) {
  const c = useTicketConfig();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const taken = c.statuses.some((s) => s.name.toLowerCase() === name.trim().toLowerCase());
  const add = () => {
    if (!name.trim() || taken) return;
    update((x) => ({ ...x, statuses: [...x.statuses, { id: configId('s'), name: name.trim(), category, description: description.trim() || undefined, isDefault: false, enabled: true }] }));
    showSuccessToast(`${name.trim()} added under ${category}`);
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 border-t border-[#e7e9e8] bg-[#fafbfa] px-4 py-3">
      <div className="flex gap-2">
        <Input autoFocus placeholder="Status name" aria-label="Status name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} className="h-8 max-w-[240px]" />
        <Input placeholder="Description for your team (optional)" aria-label="Status description" value={description} onChange={(e) => setDescription(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} className="h-8 flex-1" />
      </div>
      {taken && <p className="text-xs text-[var(--wati-text-error-default)]">A status with this name already exists</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onDone}>Cancel</Button>
        <Button size="sm" onClick={add} disabled={!name.trim() || taken}>Add status</Button>
      </div>
    </div>
  );
}

function Statuses({ tickets, setTickets }: { tickets: Ticket[]; setTickets: TicketsSetter }) {
  const c = useTicketConfig();
  const [adding, setAdding] = useState<TicketStatus | null>(null);
  const customCount = c.statuses.filter((s) => !s.isDefault).length;
  const use = (s: { name: string; category: TicketStatus; isDefault: boolean }) =>
    tickets.filter((t) => !t.deleted && t.status === s.category && (s.isDefault ? !t.statusName : t.statusName === s.name)).length;

  const rename = (id: string, name: string) => {
    const old = c.statuses.find((s) => s.id === id)!;
    if (c.statuses.some((s) => s.id !== id && s.name.toLowerCase() === name.toLowerCase())) return;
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
  const describe = (id: string, description: string) =>
    update((x) => ({ ...x, statuses: x.statuses.map((s) => (s.id === id ? { ...s, description: description || undefined } : s)) }));

  return (
    <Page title="Statuses" intro="Add statuses your team can pick, under four of the six fixed categories. Automation, views and reports work by category.">
      <p className="-mt-3 mb-4 text-xs text-[#848a86]">{customCount} of {MAX_CUSTOM_STATUSES} custom statuses</p>
      <div className="flex flex-col gap-4">
        {TICKET_STATUSES.map((cat) => {
          const rows = c.statuses.filter((s) => s.category === cat);
          const custom = CUSTOMIZABLE.includes(cat);
          return (
            <section key={cat} className="rounded-[10px] border border-[#e7e9e8]">
              <header className="flex items-center gap-2 px-4 py-[10px] border-b border-[#e7e9e8] bg-[#fafbfa]">
                <StatusIcon status={cat} />
                <h2 className="text-sm font-semibold text-[#1b1d1c]">{cat}</h2>
                {!custom && <span className="text-xs text-[#848a86]">Set by the system</span>}
                <span className="flex-1" />
                {custom && adding !== cat && (
                  <Button variant="ghost" size="sm" className="h-7" disabled={customCount >= MAX_CUSTOM_STATUSES} onClick={() => setAdding(cat)}>
                    <Plus className="size-4" /> Add status
                  </Button>
                )}
              </header>
              {rows.map((s) => (
                <div key={s.id} className={`flex items-center gap-3 px-4 py-[10px] border-t border-[#e7e9e8] first-of-type:border-t-0 ${s.enabled ? '' : 'opacity-60'}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-sm text-[#1b1d1c]">
                      <InlineName value={s.name} label="Status name" onSave={(v) => rename(s.id, v)} />
                      {s.isDefault && <span className="rounded-full bg-[#f6f7f6] px-2 py-[1px] text-[11px] text-[#505451]">Default</span>}
                    </div>
                    {!s.isDefault && (
                      <InlineName value={s.description ?? 'Add a description'} label="Status description" className="text-xs text-[#848a86]" onSave={(v) => describe(s.id, v)} />
                    )}
                  </div>
                  <span className="w-[90px] text-right text-xs text-[#848a86] tabular-nums">{use(s)} {use(s) === 1 ? 'ticket' : 'tickets'}</span>
                  <span className="w-[72px] flex justify-end">
                    {s.isDefault
                      ? <span title="Default statuses can be renamed but not turned off" className="whitespace-nowrap text-xs text-[#a3a8a5]">Always on</span>
                      : <Switch checked={s.enabled} onCheckedChange={(v) => toggle(s.id, v)} aria-label={`${s.name} on`} />}
                  </span>
                </div>
              ))}
              {adding === cat && <AddStatus category={cat} onDone={() => setAdding(null)} />}
            </section>
          );
        })}
      </div>
    </Page>
  );
}

// --- Categories (R5.1, R5.5) --------------------------------------------------------

const LEVEL = ['Category', 'Subcategory', 'Issue type'];

/** Changes one node, found by id, anywhere in the tree. */
function mapTree(nodes: CategoryNode[], id: string, fn: (n: CategoryNode) => CategoryNode): CategoryNode[] {
  return nodes.map((n) => (n.id === id ? fn(n) : { ...n, children: mapTree(n.children, id, fn) }));
}

function AddName({ placeholder, onAdd, onCancel, indent = 0 }: { placeholder: string; onAdd: (name: string) => void; onCancel: () => void; indent?: number }) {
  const [v, setV] = useState('');
  const add = () => { if (v.trim()) onAdd(v.trim()); };
  return (
    <div className="flex items-center gap-2 px-4 py-2 border-t border-[#e7e9e8] bg-[#fafbfa]" style={{ paddingLeft: 16 + indent * 24 }}>
      <Input autoFocus value={v} placeholder={placeholder} aria-label={placeholder} onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') add(); if (e.key === 'Escape') onCancel(); }} className="h-8 max-w-[280px]" />
      <Button size="sm" onClick={add} disabled={!v.trim()}>Add</Button>
      <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
    </div>
  );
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
        if (nodes.some((x) => x.id !== n.id && x.name === name)) return;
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
          <div className={`flex items-center gap-2 px-4 py-[8px] border-t border-[#e7e9e8] ${n.enabled ? '' : 'opacity-60'}`} style={{ paddingLeft: 16 + level * 24 }}>
            {n.children.length > 0 ? (
              <button type="button" onClick={() => setOpen((s) => { const x = new Set(s); if (x.has(n.id)) x.delete(n.id); else x.add(n.id); return x; })}
                aria-label={expanded ? `Collapse ${n.name}` : `Expand ${n.name}`} className="rounded p-[2px] text-[#848a86] hover:bg-[#f6f7f6]">
                {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
              </button>
            ) : <span className="size-5" />}
            <div className="min-w-0 flex-1 text-sm text-[#1b1d1c]"><InlineName value={n.name} label={`${LEVEL[level]} name`} onSave={rename} /></div>
            <span className="w-[96px] text-xs text-[#848a86]">{LEVEL[level]}</span>
            <span className="w-[72px] text-right text-xs text-[#848a86] tabular-nums">{count} {count === 1 ? 'ticket' : 'tickets'}</span>
            <span className="w-[120px] flex justify-end">
              {level < 2 && (
                <Button variant="ghost" size="sm" className="h-7" onClick={() => { setAdding(n.id); setOpen((s) => new Set(s).add(n.id)); }}>
                  <Plus className="size-4" /> {LEVEL[level + 1]}
                </Button>
              )}
            </span>
            <Switch checked={n.enabled} aria-label={`${n.name} on`}
              onCheckedChange={(v) => update((x) => ({ ...x, categories: mapTree(x.categories, n.id, (y) => ({ ...y, enabled: v })) }))} />
          </div>
          {expanded && (
            <CategoryRows nodes={n.children} path={here} tickets={tickets} setTickets={setTickets} open={open} setOpen={setOpen} adding={adding} setAdding={setAdding} />
          )}
          {adding === n.id && (
            <AddName
              indent={level + 1}
              placeholder={`New ${LEVEL[level + 1].toLowerCase()} under ${n.name}`}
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
    <Page title="Categories" intro="What tickets are about, in up to three levels. A branch can stop at any level. Turned-off categories can’t be picked; tickets already using one keep it.">
      <div className="mb-3 flex justify-end">
        <Button size="sm" onClick={() => setAdding('root')}><Plus className="size-4" /> Add category</Button>
      </div>
      <div className="rounded-[10px] border border-[#e7e9e8] [&>*:first-child]:border-t-0">
        {adding === 'root' && (
          <AddName placeholder="New category" onCancel={() => setAdding(null)} onAdd={(name) => {
            if (c.categories.some((x) => x.name === name)) return;
            update((x) => ({ ...x, categories: [...x.categories, { id: configId('cat'), name, enabled: true, children: [] }] }));
            setAdding(null);
          }} />
        )}
        <CategoryRows nodes={c.categories} path={[]} tickets={tickets} setTickets={setTickets} open={open} setOpen={setOpen} adding={adding} setAdding={setAdding} />
        <div className="flex items-center gap-2 px-4 py-[8px] border-t border-[#e7e9e8] text-sm text-[#848a86]">
          <span className="size-5" />
          <span className="flex-1">Uncategorized</span>
          <span className="w-[72px] text-right text-xs tabular-nums">{uncategorized} {uncategorized === 1 ? 'ticket' : 'tickets'}</span>
          <span className="w-[164px]" />
        </div>
      </div>
    </Page>
  );
}

// --- Fields and tags (R9.2, R9.3, R9.7) --------------------------------------------

const BUILT_IN_TYPE: Record<(typeof BUILT_IN_REQUIRABLE)[number], string> = {
  Title: 'Text', Category: 'Category', Assignee: 'Member or team', Priority: 'Drop-down', 'Ticket tags': 'Tags',
};

function AddFieldDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const c = useTicketConfig();
  const [label, setLabel] = useState('');
  const [type, setType] = useState<FieldType>('text');
  const [options, setOptions] = useState('');
  const needsOptions = type === 'select' || type === 'multiselect';
  const opts = options.split('\n').map((o) => o.trim()).filter(Boolean);
  const reserved = [...BUILT_IN_REQUIRABLE, ...c.fields.map((f) => f.label)].map((x) => x.toLowerCase());
  const taken = reserved.includes(label.trim().toLowerCase());
  const valid = label.trim() && !taken && (!needsOptions || opts.length > 0);
  const add = () => {
    if (!valid) return;
    update((x) => ({ ...x, fields: [...x.fields, { id: configId('f'), label: label.trim(), type, options: needsOptions ? opts : [], enabled: true }] }));
    showSuccessToast(`${label.trim()} added to every ticket`);
    setLabel(''); setType('text'); setOptions('');
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader><DialogTitle>Add field</DialogTitle></DialogHeader>
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm font-medium text-[#1b1d1c]">
            Name
            <Input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Store location" />
            {taken && <span className="text-xs font-normal text-[var(--wati-text-error-default)]">A field with this name already exists</span>}
          </label>
          <div className="flex flex-col gap-1 text-sm font-medium text-[#1b1d1c]">
            Type
            <Select value={type} onValueChange={(v) => setType(v as FieldType)}>
              <SelectTrigger aria-label="Type"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(FIELD_TYPE_LABEL) as FieldType[]).map((t) => <SelectItem key={t} value={t}>{FIELD_TYPE_LABEL[t]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {needsOptions && (
            <label className="flex flex-col gap-1 text-sm font-medium text-[#1b1d1c]">
              Options
              <Textarea rows={4} value={options} onChange={(e) => setOptions(e.target.value)} placeholder={'One per line\nMumbai\nBengaluru'} />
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
  const [newTag, setNewTag] = useState<string | null>(null);
  const flip = (list: 'requiredToCreate' | 'requiredToSolve', attr: string, on: boolean) =>
    update((x) => ({ ...x, [list]: on ? [...x[list], attr] : x[list].filter((a) => a !== attr) }));
  const tagUse = (name: string) => tickets.filter((t) => !t.deleted && t.tags.includes(name)).length;

  const rows: { key: string; label: string; type: string; field?: FieldDef }[] = [
    ...BUILT_IN_REQUIRABLE.map((a) => ({ key: a, label: a, type: BUILT_IN_TYPE[a] })),
    ...c.fields.map((f) => ({ key: f.id, label: f.label, type: FIELD_TYPE_LABEL[f.type], field: f })),
  ];

  return (
    <Page title="Fields" intro="What every ticket records, and what has to be filled in before a ticket can be created or solved. Changes apply to later creates and solves; existing tickets don’t change.">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-[#1b1d1c]">Ticket fields</h2>
        <Button size="sm" onClick={() => setAdding(true)}><Plus className="size-4" /> Add field</Button>
      </div>
      <table className="w-full rounded-[10px] border border-separate border-spacing-0 border-[#e7e9e8] text-sm">
        <thead>
          <tr className="text-left text-xs text-[#848a86]">
            <th className="px-4 py-2 font-medium">Field</th>
            <th className="px-4 py-2 font-medium">Type</th>
            <th className="px-4 py-2 font-medium text-center w-[140px]">Required to create</th>
            <th className="px-4 py-2 font-medium text-center w-[140px]">Required to solve</th>
            <th className="px-4 py-2 font-medium text-right w-[96px]">On</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const on = r.field ? r.field.enabled : true;
            return (
              <tr key={r.key} className={on ? '' : 'opacity-60'}>
                <td className="px-4 py-[10px] border-t border-[#e7e9e8] text-[#1b1d1c]">
                  <span className="flex items-center gap-2">
                    {r.field ? (
                      <InlineName value={r.label} label="Field name" onSave={(name) => {
                        if ([...BUILT_IN_REQUIRABLE, ...c.fields.map((f) => f.label)].some((x) => x.toLowerCase() === name.toLowerCase())) return;
                        const old = r.label;
                        update((x) => ({
                          ...x,
                          fields: x.fields.map((f) => (f.id === r.key ? { ...f, label: name } : f)),
                          requiredToCreate: x.requiredToCreate.map((a) => (a === old ? name : a)),
                          requiredToSolve: x.requiredToSolve.map((a) => (a === old ? name : a)),
                        }));
                        setTickets((all) => all.map((t) => ({ ...t, fields: t.fields.map((f) => (f.label === old ? { ...f, label: name } : f)) })));
                      }} />
                    ) : r.label}
                    {!r.field && <span className="rounded-full bg-[#f6f7f6] px-2 py-[1px] text-[11px] text-[#505451]">Built-in</span>}
                  </span>
                  {r.field?.options.length ? <span className="block truncate text-xs text-[#848a86]">{r.field.options.join(', ')}</span> : null}
                </td>
                <td className="px-4 py-[10px] border-t border-[#e7e9e8] text-[#505451]">{r.type}</td>
                {(['requiredToCreate', 'requiredToSolve'] as const).map((list) => (
                  <td key={list} className="px-4 py-[10px] border-t border-[#e7e9e8] text-center">
                    <Checkbox
                      checked={on && c[list].includes(r.label)}
                      disabled={!on}
                      onCheckedChange={(v) => flip(list, r.label, v === true)}
                      aria-label={`${r.label} ${list === 'requiredToCreate' ? 'required to create' : 'required to solve'}`}
                    />
                  </td>
                ))}
                <td className="px-4 py-[10px] border-t border-[#e7e9e8] text-right">
                  {r.field
                    ? <Switch checked={r.field.enabled} aria-label={`${r.label} on`} onCheckedChange={(v) => update((x) => ({ ...x, fields: x.fields.map((f) => (f.id === r.key ? { ...f, enabled: v } : f)) }))} />
                    : <span className="whitespace-nowrap text-xs text-[#a3a8a5]">Always on</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-[#848a86]">Not checked for tickets created by rules or for every new conversation, auto-solved tickets, or tickets marked No action needed.</p>

      <div className="mt-8 flex items-center justify-between mb-3">
        <div>
          <h2 className="text-sm font-semibold text-[#1b1d1c]">Ticket tags</h2>
          <p className="text-xs text-[#848a86]">Separate from contact tags. Your team can only pick tags from this list.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setNewTag('')}><Plus className="size-4" /> Add tag</Button>
      </div>
      <div className="rounded-[10px] border border-[#e7e9e8] [&>*:first-child]:border-t-0">
        {newTag !== null && (
          <AddName placeholder="New ticket tag" onCancel={() => setNewTag(null)} onAdd={(name) => {
            const n = name.toLowerCase();
            if (c.tags.some((t) => t.name === n)) return;
            update((x) => ({ ...x, tags: [...x.tags, { id: configId('tag'), name: n, enabled: true }] }));
            setNewTag(null);
          }} />
        )}
        {c.tags.map((t) => (
          <div key={t.id} className={`flex items-center gap-3 px-4 py-[8px] border-t border-[#e7e9e8] ${t.enabled ? '' : 'opacity-60'}`}>
            <div className="min-w-0 flex-1 text-sm text-[#1b1d1c]">
              <InlineName value={t.name} label="Tag name" onSave={(name) => {
                const n = name.toLowerCase();
                if (c.tags.some((x) => x.id !== t.id && x.name === n)) return;
                update((x) => ({ ...x, tags: x.tags.map((y) => (y.id === t.id ? { ...y, name: n } : y)) }));
                setTickets((all) => all.map((k) => (k.tags.includes(t.name) ? { ...k, tags: k.tags.map((g) => (g === t.name ? n : g)) } : k)));
              }} />
            </div>
            <span className="w-[72px] text-right text-xs text-[#848a86] tabular-nums">{tagUse(t.name)} {tagUse(t.name) === 1 ? 'ticket' : 'tickets'}</span>
            <Switch checked={t.enabled} aria-label={`${t.name} on`} onCheckedChange={(v) => update((x) => ({ ...x, tags: x.tags.map((y) => (y.id === t.id ? { ...y, enabled: v } : y)) }))} />
          </div>
        ))}
      </div>
      <AddFieldDialog open={adding} onOpenChange={setAdding} />
    </Page>
  );
}

export function TicketSettings({ section, tickets, setTickets }: { section: TicketSettingsSection; tickets: Ticket[]; setTickets: TicketsSetter }) {
  switch (section) {
    case 'tickets-general': return <General />;
    case 'tickets-statuses': return <Statuses tickets={tickets} setTickets={setTickets} />;
    case 'tickets-categories': return <Categories tickets={tickets} setTickets={setTickets} />;
    case 'tickets-fields': return <Fields tickets={tickets} setTickets={setTickets} />;
  }
}
