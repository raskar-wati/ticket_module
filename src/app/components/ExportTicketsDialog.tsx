import React, { useMemo, useState } from 'react';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { showSuccessToast } from './HarmonyToast';
import { FIELDS, Ticket, statusName } from '../data/tickets';

// Export the ticket list as a CSV, as Freshdesk and Zendesk do from a view:
// pick which tickets and which columns, then download. Tickets marked
// No action needed are left out (PRD R1.6).

type Column = { id: string; label: string; value: (t: Ticket) => string };

const fmtDate = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : '');

const TICKET_COLUMNS: Column[] = [
  { id: 'id', label: 'Ticket ID', value: (t) => t.id },
  { id: 'title', label: 'Title', value: (t) => t.title },
  { id: 'description', label: 'Description', value: (t) => t.description },
  { id: 'status', label: 'Status', value: (t) => statusName(t) },
  { id: 'priority', label: 'Priority', value: (t) => t.priority },
  { id: 'assignee', label: 'Assignee', value: (t) => t.assignee ?? '' },
  { id: 'category', label: 'Category', value: (t) => t.category.filter(Boolean).join(' > ') },
  { id: 'tags', label: 'Ticket tags', value: (t) => t.tags.join(', ') },
  { id: 'due', label: 'Due date', value: (t) => fmtDate(t.dueAt) },
  { id: 'created', label: 'Created', value: (t) => t.createdAt },
];
const CONTACT_COLUMNS: Column[] = [
  { id: 'contact', label: 'Contact name', value: (t) => t.contactName },
  { id: 'phone', label: 'Phone number', value: (t) => t.phone },
  { id: 'channel', label: 'Channel', value: (t) => t.channel },
];

const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

function ColumnGroup({ title, columns, picked, setPicked }: {
  title: string; columns: Column[]; picked: Set<string>; setPicked: (fn: (s: Set<string>) => Set<string>) => void;
}) {
  if (!columns.length) return null;
  const all = columns.every((c) => picked.has(c.id));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-black/55">{title}</p>
        <button type="button" className="text-[13px] text-[#1a9e4b] hover:underline"
          onClick={() => setPicked((s) => { const x = new Set(s); columns.forEach((c) => (all ? x.delete(c.id) : x.add(c.id))); return x; })}>
          {all ? 'Clear' : 'Select all'}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-[14px]">
        {columns.map((c) => (
          <label key={c.id} className="flex cursor-pointer items-center gap-[10px] text-[14px] leading-5 text-[#1b1d1c]">
            <Checkbox checked={picked.has(c.id)}
              onCheckedChange={(v) => setPicked((s) => { const x = new Set(s); if (v === true) x.add(c.id); else x.delete(c.id); return x; })} />
            {c.label}
          </label>
        ))}
      </div>
    </div>
  );
}

export function ExportTicketsDialog({ open, onOpenChange, view, inView, inList }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The view's name, for the file name. */
  view: string;
  /** Every ticket in the view. */
  inView: Ticket[];
  /** What the list shows now, after chips, filters and search. */
  inList: Ticket[];
}) {
  const fieldColumns: Column[] = useMemo(
    () => FIELDS.filter((f) => f.enabled).map((f) => ({
      id: `field:${f.label}`, label: f.label, value: (t: Ticket) => t.fields.find((x) => x.label === f.label)?.value ?? '',
    })),
    [open], // eslint-disable-line react-hooks/exhaustive-deps -- FIELDS is a live binding; read it on open
  );
  const columns = [...TICKET_COLUMNS, ...CONTACT_COLUMNS, ...fieldColumns];
  const [picked, setPicked] = useState<Set<string>>(() => new Set([...TICKET_COLUMNS, ...CONTACT_COLUMNS].map((c) => c.id)));
  const narrowed = inList.length !== inView.length;
  const [scope, setScope] = useState<'list' | 'view'>('list');

  // Custom fields start ticked the first time they appear.
  const [seen, setSeen] = useState<Set<string>>(new Set());
  if (fieldColumns.some((c) => !seen.has(c.id))) {
    const fresh = fieldColumns.filter((c) => !seen.has(c.id));
    setSeen(new Set([...seen, ...fresh.map((c) => c.id)]));
    setPicked((s) => new Set([...s, ...fresh.map((c) => c.id)]));
  }

  const source = narrowed && scope === 'view' ? inView : inList;
  const rows = source.filter((t) => !t.noActionNeeded);
  const left = source.length - rows.length;
  const chosen = columns.filter((c) => picked.has(c.id));

  const exportCsv = () => {
    const csv = [chosen.map((c) => cell(c.label)).join(','), ...rows.map((t) => chosen.map((c) => cell(c.value(t))).join(','))].join('\n');
    const slug = view.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    download(`tickets-${slug}-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    onOpenChange(false);
    showSuccessToast(`${rows.length} ${rows.length === 1 ? 'ticket' : 'tickets'} exported`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] gap-6 p-7">
        <DialogHeader><DialogTitle className="text-[18px] font-medium leading-7">Export tickets</DialogTitle></DialogHeader>

        {narrowed ? (
          <RadioGroup value={scope} onValueChange={(v) => setScope(v as 'list' | 'view')} className="gap-3">
            <label className="flex cursor-pointer items-center gap-[10px] text-[14px] text-[#1b1d1c]">
              <RadioGroupItem value="list" /> Tickets shown in the list ({inList.length})
            </label>
            <label className="flex cursor-pointer items-center gap-[10px] text-[14px] text-[#1b1d1c]">
              <RadioGroupItem value="view" /> All tickets in {view} ({inView.length})
            </label>
          </RadioGroup>
        ) : (
          <p className="text-[14px] text-[#1b1d1c]">{inView.length} {inView.length === 1 ? 'ticket' : 'tickets'} in {view}</p>
        )}

        <div className="flex max-h-[min(440px,55vh)] flex-col gap-6 overflow-y-auto rounded-[12px] bg-[#f6f7f6] px-5 py-5">
          <ColumnGroup title="Ticket" columns={TICKET_COLUMNS} picked={picked} setPicked={setPicked} />
          <ColumnGroup title="Contact" columns={CONTACT_COLUMNS} picked={picked} setPicked={setPicked} />
          <ColumnGroup title="Ticket fields" columns={fieldColumns} picked={picked} setPicked={setPicked} />
        </div>

        {left > 0 && (
          <p className="text-[13px] text-black/55">
            {left} {left === 1 ? 'ticket is' : 'tickets are'} marked No action needed and won’t be exported.
          </p>
        )}

        <DialogFooter className="pt-1">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={exportCsv} disabled={!chosen.length || !rows.length}>Export CSV</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
