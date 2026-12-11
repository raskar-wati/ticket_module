import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, User, Users } from 'lucide-react';
import { AstraLogo } from './AstraLogo';
import { AI_AGENTS, Assignee, TEAMS, TEAMMATES } from '../lib/aiInbox';

// The header's assignee dropdown. AI agents come first, labelled "AI agent"
// and without internal IDs, so they're never mistaken for people (R1.3).

/** Search and the list of AI agents, teams and teammates. */
/** `agents={false}` leaves out the AI agents, for places they can't be picked (tickets). */
export function AssigneeList({ onPick, agents = false }: { onPick: (to: Assignee) => void; agents?: boolean }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const match = (name: string) => !q || name.toLowerCase().includes(q);
  const pick = (to: Assignee) => { onPick(to); setQuery(''); };

  const row = 'w-full flex items-center gap-[10px] px-[12px] py-[8px] text-left text-[14px] text-[#353735] hover:bg-[#f6f7f6] transition-colors';

  return (
    <>
      <div className="flex items-center gap-[8px] px-[12px] py-[10px] border-b border-[#e7e9e8]">
        <Search className="size-[14px] text-[#848a86]" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users…"
          className="flex-1 outline-none text-[14px] placeholder:text-[#b7b9b7]"
        />
      </div>
      <div className="max-h-[300px] overflow-y-auto py-[4px]">
        {agents && Object.values(AI_AGENTS).filter((a) => match(a.name)).map((a) => (
          <button key={a.id} type="button" onClick={() => pick({ kind: 'ai', agentId: a.id })} className={row}>
            <span className="size-[20px] shrink-0 flex items-center justify-center"><AstraLogo className="size-[16px]" variant="brand" /></span>
            <span className="flex-1 min-w-0 truncate">{a.name}</span>
            <span className="shrink-0 text-[11px] font-medium text-[#186d38] bg-[#ebf7f0] rounded-full px-[7px] py-[1px]">AI agent</span>
          </button>
        ))}
        {TEAMS.filter(match).map((t) => (
          <button key={t} type="button" onClick={() => pick({ kind: 'team', name: t })} className={row}>
            <span className="size-[20px] shrink-0 flex items-center justify-center"><Users className="size-[16px] text-[#23a455]" /></span>
            <span className="flex-1 min-w-0 truncate">{t}</span>
          </button>
        ))}
        {TEAMMATES.filter(match).map((m) => (
          <button key={m} type="button" onClick={() => pick({ kind: 'teammate', name: m })} className={row}>
            <span className="size-[20px] shrink-0 flex items-center justify-center"><User className="size-[16px] text-[#23a455] fill-[#23a455]" /></span>
            <span className="flex-1 min-w-0 truncate">{m}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export function AssigneeMenu({ onAssign }: { onAssign: (to: Assignee) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Change assignee"
        aria-expanded={open}
        className="bg-[#f6f7f6] hover:bg-[#eef0ef] rounded-lg p-[10px] flex items-center justify-center transition-colors"
      >
        <ChevronDown className={`size-4 text-[#505451] transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={2} />
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+6px)] z-30 w-[280px] rounded-[10px] border border-[#e7e9e8] bg-white shadow-lg overflow-hidden">
          <AssigneeList onPick={(to) => { onAssign(to); setOpen(false); }} />
        </div>
      )}
    </div>
  );
}

export default AssigneeMenu;
