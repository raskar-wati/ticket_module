import React, { useState } from 'react';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Ticket, missingRequired, statusName } from '../data/tickets';
import { StatusIcon } from './TicketsView';

/**
 * Solving a conversation that still has open tickets (R2.5): they're listed,
 * all ticked, so solving everything is one click and keeping one open is a
 * deliberate untick.
 */
export function ResolveConversationDialog({ tickets, onSolve, onCancel }: {
  tickets: Ticket[];
  onSolve: (ticketIds: string[]) => void;
  onCancel: () => void;
}) {
  // A ticket missing a field required to solve can't be solved here (R9.7); it stays open.
  const blockedBy = (t: Ticket) => missingRequired(t, 'solve');
  const [picked, setPicked] = useState(() => tickets.filter((t) => blockedBy(t).length === 0).map((t) => t.id));
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const n = picked.length;

  return (
    <AlertDialog open onOpenChange={(o) => !o && onCancel()}>
      {/* minmax(0,1fr): the column can't grow past the dialog to fit the button row. */}
      <AlertDialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-[480px]">
        <AlertDialogHeader>
          <AlertDialogTitle>Solve this conversation?</AlertDialogTitle>
          <AlertDialogDescription>
            {tickets.length === 1 ? 'Its ticket is still open. Solve it too?' : `${tickets.length} of its tickets are still open. Solve them too?`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-col rounded-[8px] border border-[#e7e9e8]">
          {tickets.map((t, i) => {
            const missing = blockedBy(t);
            return (
            <label key={t.id} className={`flex items-center gap-3 px-3 py-[10px] ${missing.length ? 'cursor-default' : 'cursor-pointer hover:bg-[#f6f7f6]'} ${i > 0 ? 'border-t border-[#e7e9e8]' : ''}`}>
              <Checkbox checked={picked.includes(t.id)} disabled={missing.length > 0} onCheckedChange={() => toggle(t.id)} aria-label={`Solve ${t.id}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-[#1b1d1c]">{t.title}</span>
                <span className="flex min-w-0 items-center gap-1 text-xs text-[#848a86]">
                  <span className="shrink-0">{t.id.replace('TKT-', '#')} · {t.assignee ?? 'Unassigned'} ·</span>
                  <StatusIcon status={t.status} label={statusName(t)} className="size-3 shrink-0" />
                  <span className="truncate">{statusName(t)}</span>
                </span>
                {missing.length > 0 && (
                  <span className="block text-xs text-[var(--wati-text-error-default)]">Needs {missing.join(', ')} to solve; stays open</span>
                )}
              </span>
            </label>
            );
          })}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
          <Button onClick={() => onSolve(picked)}>
            {n === 0 ? 'Solve conversation' : `Solve conversation and ${n} ${n === 1 ? 'ticket' : 'tickets'}`}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
