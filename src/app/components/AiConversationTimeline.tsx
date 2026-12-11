import { useEffect, useRef, type PropsWithChildren, type ReactNode } from 'react';
import { BookOpenCheck, Copy, MoreVertical, Ticket } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { AstraLogo } from './AstraLogo';
import { ChatBubble } from './ChatBubble';
import { SystemMessage } from './SystemMessage';
import { AiActivityBlock, HandoffNoteCard } from './AiActivity';
import { AI_AGENTS, AiConversation, TimelineItem } from '../lib/aiInbox';

// A conversation's timeline in the "Wati shows what Astra is doing" inbox:
// customer and team messages in the usual bubbles, with the agent signing its
// own as "{agent} · AI" (R2.7), plus the team-only items — internal notes,
// system events with the real actor, the AI activity block, failed actions
// and the handoff note.

export function EventLine({ text, at }: { text: string; at: string }) {
  // Events an AI agent caused carry its mark, as the actor (R2.7).
  const byAi = Object.values(AI_AGENTS).some((a) => text.startsWith(a.name));
  return (
    <SystemMessage at={at} icon={byAi ? <AstraLogo className="size-[13px]" variant="brand" /> : undefined}>
      {text}
    </SystemMessage>
  );
}

export function InternalNote({ text, by, at, label = 'Internal note' }: { text: ReactNode; by: string; at: string; label?: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-xs lg:max-w-md rounded-lg rounded-tr-none border border-[#f5d98b] bg-[#fffaeb] px-3 lg:px-4 py-2">
        <p className="text-[11px] font-semibold text-[#8a5a00] mb-[2px]">{label}</p>
        <p className="text-[14px] text-[#333333]">{text}</p>
        <p className="text-xs mt-1 text-[#8a5a00]/80">{by} · {at}</p>
      </div>
    </div>
  );
}

/** The AI agent is writing a reply: three dots in an agent-side bubble. */
function TypingIndicator({ agent }: { agent: string }) {
  return (
    <div className="flex justify-end" role="status" aria-label={`${agent} is typing`}>
      <div className="rounded-lg rounded-tr-none bg-[#DCF0E4] px-4 py-[10px]">
        <div className="flex items-center gap-[4px] h-[20px]">
          {[0, 150, 300].map((d) => (
            <span
              key={d}
              className="size-[6px] rounded-full bg-[#6a8f78] animate-bounce"
              style={{ animationDelay: `${d}ms`, animationDuration: '1s' }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export type PickedMessage = { id: string; text: string; at: string };

/**
 * A message with the ⋮ menu that shows on hover, next to the bubble: Copy link,
 * Add to Knowledge Base, and Create ticket (PRD R2.1 ①), which links the ticket
 * to this message. The first two aren't wired up in this prototype.
 */
function MessageWithMenu({ side, message, onCreateTicket, children }: PropsWithChildren<{
  side: 'customer' | 'agent'; message: PickedMessage; onCreateTicket?: (m: PickedMessage) => void;
}>) {
  const menu = (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Message actions"
          className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-[#f6f7f6] text-[#505451] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 hover:bg-[#e7e9e8]"
        >
          <MoreVertical className="size-[14px]" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={side === 'customer' ? 'start' : 'end'} className="min-w-[220px]">
        <DropdownMenuItem className="gap-2"><Copy className="size-4" /> Copy link</DropdownMenuItem>
        <DropdownMenuItem className="gap-2">
          <BookOpenCheck className="size-4" /> Add to Knowledge Base
          <span className="ml-1 rounded bg-[#fdecec] px-[6px] py-[1px] text-[11px] font-medium text-[var(--wati-text-error-default)]">New</span>
        </DropdownMenuItem>
        {onCreateTicket && (
          <DropdownMenuItem className="gap-2" onSelect={() => onCreateTicket(message)}>
            <Ticket className="size-4" /> Create ticket
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  return (
    <div className={`group flex items-start gap-2 ${side === 'customer' ? 'justify-start' : 'justify-end'}`}>
      {side === 'agent' && menu}
      {children}
      {side === 'customer' && menu}
    </div>
  );
}

export function AiConversationTimeline({ conversation, onCreateTicket }: {
  conversation: AiConversation;
  /** Shows "Create ticket" in each message's menu. */
  onCreateTicket?: (message: PickedMessage) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [conversation.timeline.length, conversation.id, conversation.aiTyping]);

  const session = (id: string) => conversation.sessions.find((s) => s.id === id);

  const renderItem = (item: TimelineItem) => {
    switch (item.kind) {
      case 'message': {
        if (item.from === 'customer') {
          return (
            <MessageWithMenu key={item.id} side="customer" message={item} onCreateTicket={onCreateTicket}>
              <ChatBubble sender="customer" channel="WhatsApp" timestamp={item.at}>{item.text}</ChatBubble>
            </MessageWithMenu>
          );
        }
        const signature = item.from === 'ai'
          ? `${AI_AGENTS[item.agentId!].name} · AI · ${item.at}`
          : `${item.by} · ${item.at}`;
        return (
          <MessageWithMenu key={item.id} side="agent" message={item} onCreateTicket={onCreateTicket}>
            <ChatBubble sender="agent" channel="WhatsApp" timestamp={signature}>{item.text}</ChatBubble>
          </MessageWithMenu>
        );
      }
      case 'note':
        return <InternalNote key={item.id} text={item.text} by={item.by} at={item.at} />;
      case 'event':
        return <EventLine key={item.id} text={item.text} at={item.at} />;
      case 'session': {
        const s = session(item.sessionId);
        if (!s) return null;
        return <AiActivityBlock key={item.id} session={s} />;
      }
      case 'failed':
        // Drawn by its session's activity line, which hides it while open.
        return null;
      case 'handoffNote':
        return <HandoffNoteCard key={item.id} note={item.note} />;
      default:
        return null;
    }
  };

  // aiSpan markers are kept in the data but no longer drawn (the side line was removed).
  return (
    <div className="space-y-4">
      {conversation.timeline.map(renderItem)}
      {conversation.aiTyping && conversation.assignee.kind === 'ai' && (
        <TypingIndicator agent={AI_AGENTS[conversation.assignee.agentId].name} />
      )}
      <div ref={endRef} />
    </div>
  );
}

export default AiConversationTimeline;
