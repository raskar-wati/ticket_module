import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AI_AGENTS, AiAction, AiConversation, Assignee, BOUTIQUE_ID, DISABLED_AGENT_CONVERSATION, HandoffNote, ME,
  TimelineItem, assigneeName, boutiqueStart, seedOthers,
} from './aiInbox';

// The inbox state for the "Wati shows what Astra is doing" page, and the
// scripted agent that plays the PRD's journey live: the Sales agent picks up
// a broadcast reply, works the lead, fails one HubSpot update and hands over
// to the Sales team. Taking over cancels whatever the agent hadn't sent yet.

type Step = { afterMs: number; run: (c: AiConversation) => AiConversation };

let uid = 0;
const nextId = (p: string) => `${p}-${++uid}`;

const SESSION = 'run-8841';
const AGENT = 'sales';

function withSession(c: AiConversation, sessionId: string, fn: (actions: AiAction[]) => AiAction[], endedAt?: string): AiConversation {
  const before = c.sessions.find((s) => s.id === sessionId)?.actions.length ?? 0;
  const next = {
    ...c,
    sessions: c.sessions.map((s) => (s.id === sessionId ? { ...s, actions: fn(s.actions), endedAt: endedAt ?? s.endedAt } : s)),
  };
  const after = next.sessions.find((s) => s.id === sessionId)?.actions.length ?? 0;
  // Only a new action moves the block; ending the session leaves it in place.
  return after > before ? moveSessionToEnd(next, sessionId) : next;
}

/**
 * The activity block sits at the session's latest action, not where the
 * session started, so it stays next to the newest messages as the agent
 * works. Its failed lines travel with it.
 */
function moveSessionToEnd(c: AiConversation, sessionId: string): AiConversation {
  const ofSession = (t: TimelineItem) => (t.kind === 'session' || t.kind === 'failed') && t.sessionId === sessionId;
  return { ...c, timeline: [...c.timeline.filter((t) => !ofSession(t)), ...c.timeline.filter(ofSession)] };
}

/** Ends the side line of the conversation's latest AI session, if it's still open. */
function closeSpan(c: AiConversation): AiConversation {
  const last = c.sessions[c.sessions.length - 1];
  if (!last) return c;
  const closed = c.timeline.some((t) => t.kind === 'aiSpan' && t.sessionId === last.id && t.edge === 'end');
  return closed ? c : append(c, { kind: 'aiSpan', id: nextId('sp'), sessionId: last.id, edge: 'end' });
}

function append(c: AiConversation, item: TimelineItem, at?: string): AiConversation {
  // The agent's message lands, so it's no longer typing.
  const aiTyping = item.kind === 'message' && item.from === 'ai' ? false : c.aiTyping;
  return { ...c, timeline: [...c.timeline, item], lastAt: at ?? c.lastAt, aiTyping };
}

/** The agent starts writing its next reply. */
const startTyping: Step = { afterMs: 0, run: (c) => ({ ...c, aiTyping: true }) };
const typingAt = (afterMs: number): Step => ({ ...startTyping, afterMs });

/** A failed action also gets its own line, right under its session's block (R2.6). */
function insertFailedLine(c: AiConversation, sessionId: string, actionId: string): AiConversation {
  const i = c.timeline.findIndex((t) => t.kind === 'session' && t.sessionId === sessionId);
  let at = i + 1;
  while (c.timeline[at]?.kind === 'failed') at++;
  const timeline = [...c.timeline];
  timeline.splice(at, 0, { kind: 'failed', id: nextId('f'), sessionId, actionId });
  return { ...c, timeline };
}

function setField(c: AiConversation, label: string, value: string, at: string, actionId: string): AiConversation {
  const setBy = { name: AI_AGENTS[AGENT].name, isAi: true, at, sessionId: SESSION, actionId };
  const exists = c.fields.some((f) => f.label === label);
  return {
    ...c,
    fields: exists
      ? c.fields.map((f) => (f.label === label ? { ...f, value, setBy } : f))
      : [...c.fields, { label, value, setBy }],
  };
}

const aiSays = (text: string, at: string): TimelineItem => ({ kind: 'message', id: nextId('m'), from: 'ai', agentId: AGENT, text, at });
const customerSays = (text: string, at: string): TimelineItem => ({ kind: 'message', id: nextId('m'), from: 'customer', text, at });

const HANDOFF_REASON = 'Customer asked for a discount on 10 pieces for her boutique';

const HANDOFF_NOTE: HandoffNote = {
  agentId: AGENT,
  at: '02:06',
  reason: 'Customer asked for a discount on 10 pieces for her boutique.',
  collected: 'Size M · Budget $80 per piece · Quantity 10 pieces · Lead Stage Ready to buy',
  promised: 'A teammate will confirm the bulk price here shortly.',
  openQuestions: 'Confirm which colours she wants for the 10 pieces.',
  signals: 'Wants to order before the weekend.',
};

/** The journey, step by step, from the moment the agent picks the conversation up. */
const SCRIPT: Step[] = [
  typingAt(200),
  { afterMs: 1200, run: (c) => append(c, aiSays('Yes, we do! For a bulk order, could you tell me the sizes, how many pieces and your budget per piece?', '02:02'), '02:02') },
  { afterMs: 3000, run: (c) => ({ ...append(c, customerSays('Mostly size M, about 10 pieces. Around $80 a piece.', '02:03'), '02:03'), unread: true }) },
  {
    afterMs: 4600,
    run: (c) => setField(withSession(c, SESSION, (a) => [...a, {
      id: 'a1', type: 'update_contact', target: 'Size', status: 'done', at: '02:04',
      changes: [{ field: 'Size', from: '—', to: 'M' }],
    }]), 'Size', 'M', '02:04', 'a1'),
  },
  {
    afterMs: 5600,
    run: (c) => setField(setField(withSession(c, SESSION, (a) => [...a, {
      id: 'a2', type: 'update_contact', target: 'Budget, Lead Stage', status: 'done', at: '02:04',
      changes: [{ field: 'Budget', from: '—', to: '$80 per piece' }, { field: 'Lead Stage', from: 'New', to: 'Ready to buy' }],
    }]), 'Budget', '$80 per piece', '02:04', 'a2'), 'Lead Stage', 'Ready to buy', '02:04', 'a2'),
  },
  typingAt(5800),
  { afterMs: 6600, run: (c) => append(c, aiSays('Perfect, I’ve noted that. Let me check what we can do on price.', '02:04'), '02:04') },
  {
    afterMs: 7700,
    run: (c) => withSession(c, SESSION, (a) => [...a, {
      id: 'a3', type: 'sheets_add_row', target: '“Wholesale leads”', status: 'done', at: '02:05',
      changes: [
        { field: 'Sheet', to: 'Wholesale leads, row 48' },
        { field: 'Name', to: 'Ananya Rao' },
        { field: 'Size', to: 'M' },
        { field: 'Quantity', to: '10' },
        { field: 'Budget', to: '$80 per piece' },
      ],
    }]),
  },
  {
    afterMs: 8700,
    run: (c) => insertFailedLine(withSession(c, SESSION, (a) => [...a, {
      id: 'a4', type: 'hubspot_update', target: 'Lead status', status: 'failed', at: '02:05',
      changes: [{ field: 'Lead status', from: 'Subscriber', to: 'Sales qualified lead (not written)' }],
      failure: 'The HubSpot connection has expired. Update the contact by hand or reconnect HubSpot.',
    }]), SESSION, 'a4'),
  },
  { afterMs: 10200, run: (c) => ({ ...append(c, customerSays('Can I get a discount if I order 10?', '02:05'), '02:05'), unread: true }) },
  typingAt(10800),
  {
    afterMs: 11800,
    run: (c) => {
      let next = withSession(c, SESSION, (a) => [...a, {
        id: 'a5', type: 'handover', target: 'Sales team', status: 'done', at: '02:06',
        changes: [{ field: 'Reason', to: HANDOFF_REASON }],
      }], '02:06');
      next = append(next, { kind: 'handoffNote', id: nextId('n'), note: HANDOFF_NOTE });
      next = append(next, aiSays('Thanks! I’ve passed your bulk order to our Sales team. They’ll reply here shortly.', '02:06'));
      next = append(next, { kind: 'aiSpan', id: nextId('sp'), sessionId: SESSION, edge: 'end' });
      next = append(next, { kind: 'event', id: nextId('e'), text: 'Sales agent assigned this conversation to Sales team', at: '02:06' }, '02:06');
      return {
        ...next,
        assignee: { kind: 'team', name: 'Sales team' },
        aiState: 'handedOver',
        handoff: { to: 'Sales team', reason: HANDOFF_REASON },
        unread: true,
      };
    },
  },
];

/** Step 1 of the journey: the agent is mid-session, one action has already failed. */
const HANDLING_SNAPSHOT_STEPS = 9;

function applySteps(c: AiConversation, count: number): AiConversation {
  return SCRIPT.slice(0, count).reduce((acc, s) => s.run(acc), c);
}

/**
 * When something the teammate does happens, on the conversation's own clock:
 * a minute after its last activity, so it reads in order with the scripted
 * times. Conversations stamped "Yesterday" fall back to the real time.
 */
function stamp(c: AiConversation): string {
  const m = /^(\d{2}):(\d{2})$/.exec(c.lastAt);
  if (!m) return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const mins = (Number(m[1]) * 60 + Number(m[2]) + 1) % (24 * 60);
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}

// --- Context ---------------------------------------------------------------------

interface AiInboxValue {
  conversations: AiConversation[];
  selectedId: string;
  select: (id: string) => void;
  agentDisabled: boolean;

  /** Teammate actions */
  takeOver: (id: string) => void;
  sendReply: (id: string, text: string) => void;
  sendNote: (id: string, text: string) => void;
  /** A message from the customer arrives (for the demo). */
  receiveMessage: (id: string, text: string) => void;
  assign: (id: string, to: Assignee) => void;
  /** A line in the conversation history, e.g. a ticket created from it (PRD R2.6). */
  logEvent: (id: string, text: string) => void;

  /** Demo jumps */
  playJourney: () => void;
  showHandling: () => void;
  showHandedOver: () => void;
  showTakenOver: () => void;
  setAgentDisabled: (disabled: boolean) => void;
  reset: () => void;
}

const Ctx = createContext<AiInboxValue | null>(null);

function initial(): AiConversation[] {
  return [boutiqueStart(), ...seedOthers()];
}

export function AiInboxProvider({ children }: React.PropsWithChildren) {
  const [conversations, setConversations] = useState<AiConversation[]>(initial);
  const [selectedId, setSelectedId] = useState(BOUTIQUE_ID);
  const [agentDisabled, setAgentDisabledState] = useState(false);
  const timers = useRef<number[]>([]);

  const update = useCallback((id: string, fn: (c: AiConversation) => AiConversation) => {
    setConversations((list) => list.map((c) => (c.id === id ? fn(c) : c)));
  }, []);

  /** Anything the agent hadn't sent yet is dropped (AC-1.12). */
  const stopAgent = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => stopAgent, [stopAgent]);

  const select = useCallback((id: string) => {
    setSelectedId(id);
    update(id, (c) => ({ ...c, unread: false }));
  }, [update]);

  const endActiveSession = (c: AiConversation, at: string): AiConversation => ({
    ...c,
    sessions: c.sessions.map((s, i) => (i === c.sessions.length - 1 && !s.endedAt ? { ...s, endedAt: at } : s)),
  });

  const takeOver = useCallback((id: string) => {
    if (id === BOUTIQUE_ID) stopAgent();
    update(id, (c) => {
      if (c.aiState !== 'handling' || c.assignee.kind !== 'ai') return c;
      const agent = AI_AGENTS[c.assignee.agentId].name;
      const at = stamp(c);
      // Two system updates, one after the other: the AI's session ends, then the chat is reassigned.
      return append(
        append(
          closeSpan({ ...endActiveSession(c, at), assignee: { kind: 'teammate', name: ME }, aiState: null, handoff: undefined, aiTyping: false }),
          { kind: 'event', id: nextId('e'), text: `${agent} session ended`, at },
          at,
        ),
        { kind: 'event', id: nextId('e'), text: `Chat is now assigned to ${ME}`, at },
        at,
      );
    });
  }, [stopAgent, update]);

  const sendReply = useCallback((id: string, text: string) => {
    const target = conversations.find((c) => c.id === id);
    // Replying while the AI is handling is a take-over (R1.6).
    if (target?.aiState === 'handling') takeOver(id);
    update(id, (c) => {
      const at = stamp(c);
      const replied = append(c, { kind: 'message', id: nextId('m'), from: 'teammate', by: ME, text, at }, at);
      // A handed-over conversation leaves "Handed over by AI" once a teammate replies (AC-1.5).
      return replied.aiState === 'handedOver' ? { ...replied, aiState: null, handoff: undefined } : replied;
    });
  }, [conversations, takeOver, update]);

  const sendNote = useCallback((id: string, text: string) => {
    // Internal notes never change who's handling the conversation (AC-1.8).
    update(id, (c) => append(c, { kind: 'note', id: nextId('note'), text, at: stamp(c), by: ME }));
  }, [update]);

  const receiveMessage = useCallback((id: string, text: string) => {
    update(id, (c) => {
      const at = stamp(c);
      return append(c, { kind: 'message', id: nextId('m'), from: 'customer', text, at }, at);
    });
  }, [update]);

  const logEvent = useCallback((id: string, text: string) => {
    update(id, (c) => append(c, { kind: 'event', id: nextId('e'), text, at: stamp(c) }));
  }, [update]);

  const assign = useCallback((id: string, to: Assignee) => {
    if (id === BOUTIQUE_ID) stopAgent();
    update(id, (c) => {
      const at = stamp(c);
      const base = c.aiState === 'handling' ? closeSpan(endActiveSession(c, at)) : c;
      const event: TimelineItem = { kind: 'event', id: nextId('e'), text: `${ME} assigned this conversation to ${assigneeName(to)}`, at };
      if (to.kind === 'ai') {
        // A new AI session starts a new block (AC-2.14).
        const sessionId = nextId('run');
        return {
          ...append(append(append(base, event), { kind: 'aiSpan', id: nextId('sp'), sessionId, edge: 'start' }), { kind: 'session', id: nextId('s'), sessionId }, at),
          assignee: to,
          aiState: 'handling',
          handoff: undefined,
          aiTouched: true,
          sessions: [...base.sessions, { id: sessionId, agentId: to.agentId, startedAt: at, actions: [] }],
        };
      }
      return { ...append(base, event, at), assignee: to, aiState: null, handoff: undefined };
    });
    if (to.kind === 'ai' && !(agentDisabled && to.agentId === 'booking')) {
      const timer = window.setTimeout(() => {
        update(id, (c) => (c.assignee.kind === 'ai' && c.assignee.agentId === to.agentId
          ? append(c, { kind: 'message', id: nextId('m'), from: 'ai', agentId: to.agentId, text: 'Hi, I’m picking this up from the team. How can I help?', at: stamp(c) }, stamp(c))
          : c));
      }, 1500);
      timers.current.push(timer);
    }
  }, [agentDisabled, stopAgent, update]);

  const replaceBoutique = useCallback((c: AiConversation) => {
    setConversations((list) => list.map((x) => (x.id === BOUTIQUE_ID ? c : x)));
    setSelectedId(BOUTIQUE_ID);
  }, []);

  const playJourney = useCallback(() => {
    stopAgent();
    replaceBoutique(boutiqueStart());
    timers.current = SCRIPT.map((step) => window.setTimeout(() => update(BOUTIQUE_ID, step.run), step.afterMs));
  }, [replaceBoutique, stopAgent, update]);

  const showHandling = useCallback(() => {
    stopAgent();
    replaceBoutique(applySteps(boutiqueStart(), HANDLING_SNAPSHOT_STEPS));
  }, [replaceBoutique, stopAgent]);

  const showHandedOver = useCallback(() => {
    stopAgent();
    replaceBoutique(applySteps(boutiqueStart(), SCRIPT.length));
  }, [replaceBoutique, stopAgent]);

  const showTakenOver = useCallback(() => {
    stopAgent();
    const handling = applySteps(boutiqueStart(), HANDLING_SNAPSHOT_STEPS);
    replaceBoutique(append(
      append(
        closeSpan({ ...endActiveSession(handling, '02:05'), assignee: { kind: 'teammate', name: ME }, aiState: null, aiTyping: false }),
        { kind: 'event', id: nextId('e'), text: 'Sales agent session ended', at: '02:05' },
      ),
      { kind: 'event', id: nextId('e'), text: `Chat is now assigned to ${ME}`, at: '02:05' },
    ));
  }, [replaceBoutique, stopAgent]);

  const setAgentDisabled = useCallback((disabled: boolean) => {
    setAgentDisabledState(disabled);
    if (disabled) setSelectedId(DISABLED_AGENT_CONVERSATION);
  }, []);

  const reset = useCallback(() => {
    stopAgent();
    setConversations(initial());
    setSelectedId(BOUTIQUE_ID);
    setAgentDisabledState(false);
  }, [stopAgent]);

  const value = useMemo<AiInboxValue>(() => ({
    conversations, selectedId, select, agentDisabled,
    takeOver, sendReply, sendNote, receiveMessage, assign, logEvent,
    playJourney, showHandling, showHandedOver, showTakenOver, setAgentDisabled, reset,
  }), [conversations, selectedId, select, agentDisabled, takeOver, sendReply, sendNote, receiveMessage, assign, logEvent,
    playJourney, showHandling, showHandedOver, showTakenOver, setAgentDisabled, reset]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAiInbox(): AiInboxValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAiInbox must be used inside AiInboxProvider');
  return ctx;
}

/** Whether an AI-assigned conversation's agent can't act (turned off in Astra). */
export function agentIsDisabled(c: AiConversation, agentDisabled: boolean): boolean {
  return agentDisabled && c.assignee.kind === 'ai' && c.assignee.agentId === 'booking';
}
