import { useEffect, useState } from 'react';
import { AlertTriangle, ChevronDown, ExternalLink, Hash, ThumbsDown, ThumbsUp } from 'lucide-react';
import { AstraLogo } from './AstraLogo';
import { SystemMessage } from './SystemMessage';
import {
  AI_AGENTS, AiSession, HandoffNote, actionRows, astraLogsUrl, noteParts, sessionSummary,
} from '../lib/aiInbox';

// What the agent did in a conversation, as the timeline shows it (PRD R2):
// one line per AI session (level 1) that opens into one row per action
// (level 2), each of which opens into what it changed (level 3). Failed
// actions also get their own line, and the handoff note sits alongside.
// Everything here is visible to the team only.

function LogsLink({ href, label = 'View in Astra logs' }: { href: string; label?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-[3px] text-[12px] text-[#1b74e3] hover:underline whitespace-nowrap"
    >
      {label}
      <ExternalLink className="size-[11px]" />
    </a>
  );
}

/** Level 1 collapsed; click for level 2 rows, click a row for level 3. */
export function AiActivityBlock({ session }: { session: AiSession }) {
  const [open, setOpen] = useState(false);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [flashRow, setFlashRow] = useState<string | null>(null);
  const rows = actionRows(session.actions);
  const { text, failed } = sessionSummary(session);
  // One time: the session's latest action, or when it started if none yet.
  const at = session.actions[session.actions.length - 1]?.at ?? session.startedAt;
  const live = !session.endedAt;

  // The reply box strip's "action failed" link opens this list (R2.6).
  useEffect(() => {
    // Detail is the session id, or { sessionId, actionId } to also open that
    // action's row (a contact attribute's "View in conversation").
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<string | { sessionId: string; actionId?: string }>).detail;
      const sid = typeof d === 'string' ? d : d.sessionId;
      if (sid !== session.id) return;
      setOpen(true);
      const actionId = typeof d === 'string' ? undefined : d.actionId;
      const row = actionId && actionRows(session.actions).find((r) => r.actions.some((a) => a.id === actionId));
      if (row) {
        setOpenRow(row.key);
        setFlashRow(row.key);
        setTimeout(() => setFlashRow((k) => (k === row.key ? null : k)), 1600);
      }
    };
    window.addEventListener('ai-activity-open', onOpen);
    return () => window.removeEventListener('ai-activity-open', onOpen);
  }, [session.id, session.actions]);

  // A system message like the platform's others, with the Astra mark. A
  // failed action shows only as an amber warning here; the details are in
  // the list, which names it and why.
  return (
    <div id={`ai-activity-${session.id}`} className="flex flex-col items-center">
      <div className="w-full">
        <SystemMessage
          at={at}
          icon={<AstraLogo className="size-[13px]" variant="brand" />}
          title={`${text}${failed ? ` · ${failed} failed` : ''} · AI activity, visible to your team only`}
          afterText={failed > 0 ? <AlertTriangle aria-label={`${failed} failed`} className="size-[16px] text-[#c27803]" /> : undefined}
          onClick={rows.length ? () => setOpen((v) => !v) : undefined}
          expanded={open}
          trailing={rows.length > 0
            ? <ChevronDown className={`size-[13px] text-[#848a86] transition-transform ${open ? 'rotate-180' : ''}`} />
            : undefined}
        >
          {text}
          {live && rows.length === 0 && <span className="text-[#848a86]">…</span>}
        </SystemMessage>
      </div>

      {open && (
        <div className="mt-[8px] w-full rounded-[8px] bg-[#f6f7f6] px-[8px] py-[8px]">
          {rows.map((row) => {
            const rowOpen = openRow === row.key;
            const isFailed = row.status === 'failed';
            return (
              <div key={row.key}>
                <button
                  type="button"
                  onClick={() => setOpenRow(rowOpen ? null : row.key)}
                  className={`w-full flex items-center gap-[10px] rounded-[6px] px-[8px] py-[4px] text-left transition-colors duration-500 hover:bg-white ${flashRow === row.key ? 'bg-[#e3eefc]' : ''}`}
                  aria-expanded={rowOpen}
                >
                  <span className="w-[34px] shrink-0 text-[11px] text-[#848a86] tabular-nums">{row.at}</span>
                  <span className="flex-1 min-w-0 truncate text-[12px] text-[#505451]">
                    <span className="font-medium text-[#1b1d1c]">{row.label}{row.count > 1 ? ` ×${row.count}` : ''}</span>
                    {row.targets && <> · {row.targets}</>}
                  </span>
                  {isFailed && <span className="shrink-0 text-[11px] font-semibold text-[#c27803]">Failed</span>}
                </button>
                {isFailed && !rowOpen && (
                  <div className="ml-[52px] mr-[8px] mb-[4px] flex flex-wrap items-baseline gap-x-[6px] text-[12px] leading-[16px] text-[#505451]">
                    <span>{row.actions.find((a) => a.failure)?.failure}</span>
                    <LogsLink href={astraLogsUrl(session.id, row.actions[0].id)} label="View logs" />
                  </div>
                )}
                {rowOpen && (
                  <div className="ml-[52px] mr-[8px] mb-[4px] pl-[10px] border-l-2 border-[#e7e9e8] space-y-[2px]">
                    {row.actions.map((a) => (
                      <div key={a.id} className="space-y-[2px]">
                        {a.changes.map((ch, i) => (
                          <p key={i} className="text-[12px] text-[#353735]">
                            {ch.field}: {ch.from !== undefined ? <>{ch.from} → </> : null}<span className="font-medium">{ch.to}</span>
                          </p>
                        ))}
                        {a.failure && <p className="text-[12px] text-[#c27803]">{a.failure}</p>}
                      </div>
                    ))}
                    <LogsLink href={astraLogsUrl(session.id, row.actions[0].id)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

/** The agent's internal note at handoff, never sent to the customer (R1.8).
 *  Built like the platform's conversation Summary card, in Astra's colours. */
export function HandoffNoteCard({ note, collapsible = false }: {
  note: HandoffNote;
  /** In the Summary tab: a row like the other summaries that opens on click. */
  collapsible?: boolean;
}) {
  const [vote, setVote] = useState<'up' | 'down' | null>(null);
  // Collapsed by default everywhere; the teammate opens it to read it.
  const [open, setOpen] = useState(false);
  const agent = AI_AGENTS[note.agentId].name;

  if (collapsible) {
    return (
      <div className={`w-full rounded-[8px] border bg-white shadow-[0px_1px_2px_0px_rgba(27,29,28,0.05)] transition-colors ${open ? 'border-[#9cc2f3]' : 'border-[#f6f7f6]'}`}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="w-full flex items-center gap-[12px] px-[12px] py-[8px] text-left"
        >
          <AstraLogo className="size-[16px] shrink-0" variant="brand" />
          <span className="flex-1 min-w-0 py-[4px] flex flex-col gap-[4px]">
            <span className="text-[14px] leading-[20px] font-medium text-[#505451]">Agent Summary – {agent}</span>
            <span className="text-[10.5px] leading-[14px] text-[#505451]">{note.at}</span>
          </span>
          <ChevronDown className={`size-[14px] shrink-0 text-[#505451] transition-transform ${open ? 'rotate-180' : '-rotate-90'}`} />
        </button>
        {open && <div className="px-[16px] pb-[10px] pt-[2px] border-t border-[#f0f1f0]">{body()}</div>}
      </div>
    );
  }

  return (
    <div className={`rounded-[12px] border border-[#9cc2f3] bg-white px-[16px] ${open ? 'pt-[14px] pb-[10px]' : 'py-[12px]'}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center gap-[8px] text-left"
      >
        <AstraLogo className="size-[16px] shrink-0" variant="brand" />
        <span className="text-[14px] font-medium text-[#1b1d1c]">Agent Summary</span>
        <span className="ml-auto text-[11px] text-[#848a86]">{agent} · {note.at}</span>
        <ChevronDown className={`size-[14px] shrink-0 text-[#848a86] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && body()}
    </div>
  );

  function body() {
    return (
    <>
      <div className="mt-[10px] space-y-[12px]">
        {noteParts(note).map((p) => {
          // "A · B · C" reads as a list; a single sentence stays a sentence.
          const items = p.text.split(' · ').map((t) => t.trim()).filter(Boolean);
          return (
            <section key={p.label}>
              <h4 className="flex items-center gap-[6px] text-[13px] font-normal text-[#6a6f6c]">
                <Hash className="size-[13px] text-[#a3a8a5]" />
                {p.label}
              </h4>
              {items.length > 1 ? (
                <ol className="mt-[4px] list-decimal pl-[20px] space-y-[2px] text-[13px] leading-[19px] text-[#353735]">
                  {items.map((t) => <li key={t}>{t}</li>)}
                </ol>
              ) : (
                <p className="mt-[4px] text-[13px] leading-[19px] text-[#353735]">{items[0]}</p>
              )}
            </section>
          );
        })}
      </div>

      <div className="mt-[12px] pt-[8px] border-t border-[#e8f0fb] flex items-center gap-[8px] text-[12px] text-[#848a86]">
        Was this helpful?
        {(['up', 'down'] as const).map((v) => {
          const Icon = v === 'up' ? ThumbsUp : ThumbsDown;
          return (
            <button
              key={v}
              type="button"
              aria-label={v === 'up' ? 'Helpful' : 'Not helpful'}
              aria-pressed={vote === v}
              onClick={() => setVote(vote === v ? null : v)}
              className={`p-[2px] rounded-[4px] hover:text-[#505451] ${vote === v ? 'text-[#1b74e3]' : ''}`}
            >
              <Icon className="size-[14px]" />
            </button>
          );
        })}
      </div>
    </>
    );
  }
}
