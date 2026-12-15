import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, FlaskConical, RotateCcw } from 'lucide-react';
import { USE_CASES } from '../lib/scenarios';
import { getLang, LANGS, setLang } from '../lib/i18n';

// Demo scaffolding, not product UI: a button in the bottom left opens a small
// popover of use cases. Picking one sets the prototype up and closes the
// popover, so the screen stays clean while presenting.

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

export type SimRole = 'admin' | 'operator' | 'tickets';
const ROLES: { id: SimRole; label: string }[] = [{ id: 'admin', label: 'Administrator' }, { id: 'operator', label: 'Operator' }];

export function SimConsole({ open, onOpenChange, active, onRun, onReset, role, onRole }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Index into USE_CASES of the case on screen; -1 before one is picked. */
  active: number;
  onRun: (index: number) => void;
  onReset: () => void;
  /** Who's signed in: an Administrator has Tickets and Settings; an Operator has neither. */
  role: SimRole;
  onRole: (role: SimRole) => void;
}) {
  const root = useRef<HTMLDivElement>(null);

  // ` opens and closes it; [ and ] step back and forward; Esc or a click outside closes it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) { onOpenChange(false); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === '`') { e.preventDefault(); onOpenChange(!open); }
      else if (e.key === ']' && active < USE_CASES.length - 1) onRun(active + 1);
      else if (e.key === '[' && active > 0) onRun(active - 1);
    };
    const onDown = (e: PointerEvent) => {
      if (open && root.current && !root.current.contains(e.target as Node)) onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown, true);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onDown, true); };
  }, [open, active, onOpenChange, onRun]);

  const pick = (i: number) => { onRun(i); onOpenChange(false); };
  const groups = [...new Set(USE_CASES.map((u) => u.group))];

  return (
    // Modal dialogs turn pointer events off outside them; this stays usable.
    <div ref={root} data-sim-console style={{ pointerEvents: 'auto' }} className="fixed left-[16px] bottom-[112px] z-[60]">
      {open && (
        <div
          role="dialog"
          aria-label="Use cases"
          className="absolute bottom-[48px] left-0 flex max-h-[calc(100vh-180px)] w-[300px] flex-col overflow-hidden rounded-[12px] bg-[#1b1d1c] text-[13px] leading-[18px] text-white/80 shadow-[0_20px_25px_-5px_rgba(0,0,0,0.25),0_8px_10px_-6px_rgba(0,0,0,0.2)]"
        >
          <div className="flex items-center gap-[8px] px-[12px] h-[40px] border-b border-white/10 shrink-0">
            <span className="flex-1 font-medium text-white">Use cases</span>
            <button type="button" onClick={() => { onReset(); onOpenChange(false); }} title="Reset demo data" aria-label="Reset demo data"
              className="flex size-[26px] items-center justify-center rounded-[6px] text-white/60 hover:bg-white/10 hover:text-white">
              <RotateCcw className="size-[14px]" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto py-[4px]">
            {groups.map((g) => (
              <div key={g}>
                <p className="px-[12px] pt-[8px] pb-[4px] text-[11px] uppercase tracking-[0.06em] text-white/40">{g}</p>
                {USE_CASES.map((u, i) => u.group !== g ? null : (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => pick(i)}
                    title={u.points.join('\n')}
                    aria-current={i === active ? 'step' : undefined}
                    className={`flex w-full items-center gap-[8px] px-[12px] py-[6px] text-left ${i === active ? 'bg-white/10 text-white' : 'hover:bg-white/5'}`}
                  >
                    <span className={`w-[18px] shrink-0 text-right tabular-nums text-[12px] ${i === active ? 'text-[#69e48e]' : 'text-white/35'}`}>{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{u.title}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-[8px] border-t border-white/10 px-[12px] py-[8px] shrink-0">
            <span className="flex-1 text-[12px] text-white/40">Signed in as</span>
            <div role="radiogroup" aria-label="Signed in as" className="flex rounded-[6px] border border-white/15 p-[2px]">
              {ROLES.map((r) => {
                const on = role === r.id;
                return (
                  <button key={r.id} type="button" role="radio" aria-checked={on} onClick={() => !on && onRole(r.id)}
                    className={`h-[22px] rounded-[4px] px-[8px] text-[12px] ${on ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white'}`}>
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-center gap-[8px] border-t border-white/10 px-[12px] py-[8px] shrink-0">
            <span className="flex-1 text-[12px] text-white/40">Language</span>
            <div role="radiogroup" aria-label="Language" data-no-translate className="flex rounded-[6px] border border-white/15 p-[2px]">
              {LANGS.map((l) => {
                const on = getLang() === l.id;
                return (
                  <button key={l.id} type="button" role="radio" aria-checked={on} onClick={() => !on && setLang(l.id)}
                    className={`h-[22px] rounded-[4px] px-[8px] text-[12px] ${on ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white'}`}>
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-center gap-[6px] border-t border-white/10 px-[12px] py-[8px] shrink-0">
            <span className="flex-1 text-[12px] text-white/40">
              <Kbd>[</Kbd> <Kbd>]</Kbd> back and next
            </span>
            <button type="button" disabled={active <= 0} onClick={() => onRun(active - 1)} aria-label="Previous use case"
              className="flex size-[28px] items-center justify-center rounded-[6px] border border-white/15 hover:bg-white/10 disabled:opacity-30">
              <ChevronLeft className="size-[14px]" />
            </button>
            <button type="button" disabled={active >= USE_CASES.length - 1} onClick={() => onRun(active + 1)} aria-label="Next use case"
              className="flex size-[28px] items-center justify-center rounded-[6px] border border-white/15 hover:bg-white/10 disabled:opacity-30">
              <ChevronRight className="size-[14px]" />
            </button>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        title="Use cases ( ` )"
        aria-label="Use cases"
        aria-expanded={open}
        className="flex h-[40px] items-center gap-[6px] rounded-[10px] bg-[#1b1d1c] px-[11px] text-[13px] text-white shadow-lg hover:bg-[#2c2f2d]"
      >
        <FlaskConical className="size-[18px]" />
        {active >= 0 && <span className="tabular-nums text-white/70">{active + 1}/{USE_CASES.length}</span>}
      </button>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-flex min-w-[18px] justify-center rounded-[4px] border border-white/15 px-[4px] font-sans text-[11px] text-white/60">{children}</kbd>;
}
