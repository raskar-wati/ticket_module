import React, { useState, useEffect, useMemo, useCallback } from 'react';
import TopNavigation from './components/TopNavigation';
import { SideNavigation } from './components/SideNavigation';
import { Sidebar } from './components/Sidebar';
import { ChatList } from './components/ChatList';
import { ContactInfo } from './components/ContactInfo';
import { ChatInterface } from './components/ChatInterface';
import { TicketSettingsSection, useTicketConfig } from './components/TicketSettings';
import { InboxSettingsModal, InboxSettingsTab } from './components/InboxSettingsModal';
import { AnalyticsPage } from './components/AnalyticsPage';
import { DateFilter, DateRange } from './components/DateFilter';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from './components/ui/resizable';
import { CallWidget } from './components/CallWidget';
import { ScorecardBuilder } from './components/scorecard/ScorecardBuilder';
import { VoipDialer } from './components/VoipDialer';
import { AstraAdoptionProvider, useAstraAdoption } from './lib/AstraAdoptionContext';
import { AiInboxProvider, agentIsDisabled, useAiInbox } from './lib/AiInboxContext';
import { AI_AGENTS, AiConversation, Assignee, ME, TEAMS, assigneeName, lastCustomerFacingText } from './lib/aiInbox';
import { AiConversationTimeline } from './components/AiConversationTimeline';
import { AssigneeMenu } from './components/AssigneeMenu';
import { WhatsAppCallsAnalytics } from './components/WhatsAppCallsAnalytics';
import { VoipCallDetail } from './components/VoipCallDetail';
import { VoipContactInfo } from './components/VoipContactInfo';
import { VOIP_CALLS } from './data/voipCalls';
import { ConversationLink, ConversationTickets, NewTicketForm, QuickCreateTicket, Segment, TicketsView, contactsOf, matchesFilters, ticketFromForm } from './components/TicketsView';
import { EventIcon, getTicketConfig, STATUS_OPTIONS, SYSTEM, missingRequired, resetTicketConfig, setTicketConfig, TICKET_VIEWS, Ticket, TicketNotification, TicketView, applyPatch, inView, isOpen, nextTicketId, nowLabel, runTimers, sampleNotifications, sampleTickets, watchersOf } from './data/tickets';
import { ResolveConversationDialog } from './components/ResolveConversationDialog';
import { Toaster, toast } from 'sonner';
import { SimConsole, type SimRole } from './components/SimConsole';
import { Sim, USE_CASES } from './lib/scenarios';
import { boutiqueStart, seedOthers } from './lib/aiInbox';
import { showInfoToast, showSuccessToast } from './components/HarmonyToast';

// Types
interface Chat {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  timestamp: string;
  date: Date;
  status: 'Open' | 'Solved' | 'Broadcast';
  channel: 'WhatsApp' | 'Instagram' | 'Messenger' | 'SMS' | 'RCS' | 'Broadcast';
  isOnline: boolean;
  unread: boolean;
  category: string;
}

interface Message {
  id: string;
  text: string;
  sender: 'customer' | 'agent';
  timestamp: string;
  type?: 'message' | 'call-record';
  callData?: {
    callType: 'inbound' | 'outbound' | 'missed';
    duration: string;
    audioLength: string;
  };
}

interface ContactInfoData {
  name: string;
  phoneNumber: string;
  displayName: string;
  username: string;
  source: string;
  attributes: {
    tracking_url: string;
    discount_code: string;
  };
}

interface ChatCounts {
  all: number;
  whatsapp: number;
  whatsappCalling: number;
  voip: number;
  instagram: number;
  messenger: number;
  sms: number;
  rcs: number;
}

// Mock Data
const CHATS: Chat[] = [
  {
    id: '1',
    name: 'Priya Sharma',
    avatar: 'PS',
    lastMessage: 'Hey, I need help with my order',
    timestamp: '2:30 PM',
    date: new Date('2024-02-20T14:30:00'),
    status: 'Open',
    channel: 'WhatsApp',
    isOnline: true,
    unread: true,
    category: 'sales'
  },
  {
    id: '2',
    name: 'Rahul Mehta',
    avatar: 'RM',
    lastMessage: 'Thanks for the update!',
    timestamp: '1:45 PM',
    date: new Date('2024-02-20T13:45:00'),
    status: 'Solved',
    channel: 'Instagram',
    isOnline: false,
    unread: false,
    category: 'support'
  },
  {
    id: '3',
    name: 'Addison Smith',
    avatar: 'AS',
    lastMessage: 'Can we schedule a call?',
    timestamp: '12:15 PM',
    date: new Date('2024-02-20T12:15:00'),
    status: 'Open',
    channel: 'WhatsApp',
    isOnline: true,
    unread: true,
    category: 'support'
  },
  {
    id: '4',
    name: 'Sarah Johnson',
    avatar: 'SJ',
    lastMessage: 'Thank you for your help',
    timestamp: '11:30 AM',
    date: new Date('2024-02-20T11:30:00'),
    status: 'Solved',
    channel: 'WhatsApp',
    isOnline: false,
    unread: false,
    category: 'support'
  },
  {
    id: '5',
    name: 'April Boyer',
    avatar: 'AB',
    lastMessage: 'Missed call',
    timestamp: '1:45 PM',
    date: new Date('2024-02-20T13:45:00'),
    status: 'Open',
    channel: 'WhatsApp',
    isOnline: false,
    unread: true,
    category: 'support'
  },
  {
    id: '6',
    name: 'Marcus Allen',
    avatar: 'MA',
    lastMessage: 'Looking forward to it!',
    timestamp: '10:15 AM',
    date: new Date('2024-02-20T10:15:00'),
    status: 'Open',
    channel: 'WhatsApp',
    isOnline: true,
    unread: false,
    category: 'sales'
  },
  {
    id: '7',
    name: 'David Chen',
    avatar: 'DC',
    lastMessage: 'Perfect, thanks!',
    timestamp: '2:00 PM',
    date: new Date('2024-02-20T14:00:00'),
    status: 'Solved',
    channel: 'WhatsApp',
    isOnline: false,
    unread: false,
    category: 'support'
  }
];

const MESSAGES: Record<string, Message[]> = {
  '1': [
    { 
      id: 'call-1', 
      text: '',
      sender: 'agent', 
      timestamp: '2:25 PM',
      type: 'call-record',
      callData: {
        callType: 'outbound',
        duration: '13 mins',
        audioLength: '00:37'
      }
    },
    { id: '1', text: 'Hey, I need help with my order', sender: 'customer', timestamp: '2:30 PM' },
    { id: '2', text: 'Of course! I\'d be happy to help. What\'s your order number?', sender: 'agent', timestamp: '2:31 PM' }
  ],
  '2': [
    { id: '1', text: 'Thanks for the update!', sender: 'customer', timestamp: '1:45 PM' },
    { id: '2', text: 'You\'re welcome! Let me know if you need anything else.', sender: 'agent', timestamp: '1:46 PM' }
  ]
};

const CONTACT_INFO: Record<string, ContactInfoData> = {
  '1': {
    name: 'Priya Sharma',
    phoneNumber: '+91 98765 43210',
    displayName: 'Priya S',
    username: '@priya_sharma',
    source: 'Instagram',
    attributes: {
      tracking_url: 'https://example.com/track',
      discount_code: 'SAVE20'
    }
  },
  '2': {
    name: 'Rahul Mehta',
    phoneNumber: '+91 87654 32109',
    displayName: 'Rahul M',
    username: '@rahul_mehta',
    source: 'WhatsApp',
    attributes: {
      tracking_url: 'https://example.com/track',
      discount_code: 'FIRST10'
    }
  }
};

/** An AI-inbox conversation in the shape the list row reads, with its AI state. */
function toListChat(c: AiConversation, status = 'Open') {
  return {
    id: c.id,
    name: c.name,
    avatar: c.name.split(' ').map((n) => n[0]).join(''),
    // A handed-over conversation previews the reason, not the last message (R1.4).
    lastMessage: lastCustomerFacingText(c),
    timestamp: c.lastAt,
    date: new Date(),
    status: status as 'Open',
    channel: 'WhatsApp' as const,
    isOnline: false,
    unread: c.unread,
    category: 'sales',
    assigneeName: assigneeName(c.assignee),
    assigneeIsAi: c.assignee.kind === 'ai',
    aiTag: c.aiState === 'handling' ? 'handling' as const : c.aiState === 'handedOver' ? 'handedOver' as const : undefined,
    aiTouched: c.aiTouched,
  };
}

/** The header's assignee: the agent with an AI label, or the team it was handed to. */
function headerAssignee(c: AiConversation, agentDisabled: boolean, onAssign: Parameters<typeof AssigneeMenu>[0]['onAssign']) {
  const menu = <AssigneeMenu onAssign={onAssign} />;
  if (c.assignee.kind === 'ai') {
    const disabled = agentIsDisabled(c, agentDisabled);
    return { name: AI_AGENTS[c.assignee.agentId].name, subtitle: disabled ? 'Turned off in Astra' : 'Handling this conversation', isAi: true, menu };
  }
  return { name: c.assignee.name, subtitle: 'Available', menu };
}

function TeamInbox() {
  const {
    page, setPage, iteration, segment, lowPickup, afterHours, requestNudge, pendingChannel, clearPendingChannel,
    closeAstraPage,
  } = useAstraAdoption();
  const [selectedView, setSelectedView] = useState<'home' | 'settings'>('home');
  // Team Inbox settings modal, from Settings at the bottom of the inbox sidebar.
  const [inboxSettingsOpen, setInboxSettingsOpen] = useState(false);
  // Analytics in the rail: the Dashboard with ticket reports (R7).
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [inboxSettingsTab, setInboxSettingsTab] = useState<InboxSettingsTab>('chat');
  const [ticketSettingsSection, setTicketSettingsSection] = useState<TicketSettingsSection>('tickets-general');
  // Every screen re-reads Settings › Tickets when an admin changes it.
  useTicketConfig();

  // The demo controls ask for a channel so a surface is shown in context
  // rather than over whatever happened to be open.
  useEffect(() => {
    if (!pendingChannel) return;
    // Every surface asked for this way lives in the Team Inbox.
    setPage('inbox');
    setSelectedView('home');
    setSelectedChannel(pendingChannel);
    clearPendingChannel();
  }, [pendingChannel, clearPendingChannel, setPage]);

  // Contextual nudges arrive where the PRD puts them — in the Team Inbox, while
  // someone is looking at the call log. The morning-after nudge wins when both
  // qualify: it greets you on the first load of the day. requestNudge applies
  // the fatigue policy, so this asking every render costs nothing.
  useEffect(() => {
    // Only iteration 1 interrupts, and only in the Team Inbox.
    if (iteration !== 1 || page !== 'inbox') return;
    const trigger = afterHours.fires ? 'after_hours' : lowPickup.fires ? 'low_pickup_rate' : null;
    if (!trigger) return;
    // Let the inbox paint first; landing on a cold modal reads as an error.
    const id = window.setTimeout(() => requestNudge(trigger), 1200);
    return () => window.clearTimeout(id);
  }, [iteration, page, afterHours.fires, lowPickup.fires, requestNudge]);
  const [selectedChannel, setSelectedChannel] = useState<string>('All Channels');
  const [selectedChatId, setSelectedChatId] = useState<string | null>('1');
  const [selectedCallId, setSelectedCallId] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRange>({ from: undefined, to: undefined });
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [showCallWidget, setShowCallWidget] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('All Chats');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [customFilters, setCustomFilters] = useState<any[]>([]);
  const [showScorecardBuilder, setShowScorecardBuilder] = useState(false);
  const [showVoipDialer, setShowVoipDialer] = useState(false);
  const [voipDialerNumber, setVoipDialerNumber] = useState('');

  // --- Tickets ---------------------------------------------------------------
  // The drawer on the right (contact panel, or ticket details) can be hidden.
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [inboxMode, setInboxMode] = useState<'inbox' | 'tickets'>('tickets');
  // Ticket access only (NF): no Team Inbox tab, no conversations.
  // Who's signed in (demo): an Administrator has Tickets and Settings; an Operator has
  // neither; 'tickets' is the ticket-access-only role (PRD NF).
  const [role, setRole] = useState<SimRole>('admin');
  const ticketsOnly = role === 'tickets';
  const canTickets = role !== 'operator';
  const changeRole = (r: SimRole) => {
    setRole(r);
    setInboxMode(r === 'tickets' ? 'tickets' : r === 'operator' ? 'inbox' : inboxMode);
    setInboxSettingsOpen(false);
    setCreating(null);
  };
  const [tickets, setTickets] = useState<Ticket[]>(sampleTickets);
  // Lands on My open (R6.1).
  const [ticketView, setTicketView] = useState<string>('My open');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(() => sampleTickets().find((t) => inView(t, 'My open'))?.id ?? null);
  // Custom filters saved from the filter dialog, as in Team Inbox; only their creator sees them.
  const [ticketCustomViews, setTicketCustomViews] = useState<{ id: string; name: string; filters: Segment[]; oldFirst: boolean }[]>([]);
  const inAnyView = (t: Ticket, view: string) => {
    if ((TICKET_VIEWS as readonly string[]).includes(view)) return inView(t, view as TicketView);
    const v = ticketCustomViews.find((c) => c.name === view);
    return !!v && !t.deleted && matchesFilters(t, v.filters);
  };
  const countOf = (name: string) => tickets.filter((t) => inAnyView(t, name)).length;
  const presets = TICKET_VIEWS.filter((v) => v !== 'Solved' && v !== 'Archived');
  const ticketViews = [
    ...presets.map((name) => ({ name, count: countOf(name) })),
    ...ticketCustomViews.map((c) => ({ name: c.name, count: countOf(c.name), customId: c.id })),
    { name: 'Solved', count: countOf('Solved') },
    { name: 'Archived', count: countOf('Archived') },
  ];
  const viewTickets = (() => {
    const list = tickets.filter((t) => inAnyView(t, ticketView));
    return ticketCustomViews.find((c) => c.name === ticketView)?.oldFirst ? [...list].reverse() : list;
  })();
  const saveTicketView = (name: string, filters: Segment[], oldFirst: boolean) => {
    const unique = ticketCustomViews.some((c) => c.name === name) || (TICKET_VIEWS as readonly string[]).includes(name) ? `${name} 2` : name;
    setTicketCustomViews((all) => [...all, { id: `v${Date.now()}`, name: unique, filters, oldFirst }]);
    setTicketView(unique);
    const first = tickets.find((t) => !t.deleted && matchesFilters(t, filters));
    setSelectedTicketId(first?.id ?? null);
    showSuccessToast(`Custom filter “${unique}” saved`);
  };
  const deleteTicketView = (id: string) => {
    const v = ticketCustomViews.find((c) => c.id === id);
    setTicketCustomViews((all) => all.filter((c) => c.id !== id));
    if (v && v.name === ticketView) handleTicketViewChange('My open');
  };
  // The quick-create card: from a message (with its conversation) or from the list.
  const [creating, setCreating] = useState<{ link?: ConversationLink } | null>(null);
  const openTicket = (t: Ticket) => {
    setAnalyticsOpen(false);
    setInboxMode('tickets');
    if (!inAnyView(t, ticketView)) setTicketView('All tickets');
    setSelectedTicketId(t.id);
  };
  const createTicket = (form: NewTicketForm) => {
    const link = creating?.link;
    const t = ticketFromForm(form, link, nextTicketId(tickets));
    // The new ticket becomes the conversation's current one; earlier tickets stay open.
    setTickets((all) => [t, ...all]);
    setCreating(null);
    const num = t.id.replace('TKT-', '');
    if (!link) { openTicket(t); return; }
    // Written to the conversation history (R2.6, AC-2.7).
    aiInbox.logEvent(link.conversationId, `${ME} created ticket #${num} · ${t.title}`);
    showSuccessToast(`Ticket #${num} created`, { label: 'View', onClick: () => openTicket(t) });
  };
  const linkFor = (c: AiConversation, message?: { text: string; at: string }): ConversationLink => {
    const lastCustomer = [...c.timeline].reverse().find((t) => t.kind === 'message' && t.from === 'customer');
    return {
      message: message && { text: message.text, at: message.at },
      conversationId: c.id,
      contact: { id: c.id, name: c.name, phone: c.phone },
      channel: 'WhatsApp',
      number: '+1234567890',
      title: message?.text ?? (lastCustomer && lastCustomer.kind === 'message' ? lastCustomer.text : ''),
      // A ticket isn't assigned to an AI agent (R1.2).
      assignee: c.assignee.kind === 'ai' ? null : assigneeName(c.assignee),
    };
  };
  const handleTicketViewChange = (view: string) => {
    setTicketView(view);
    // Keep the open ticket if it's in the new view, else open the view's first.
    const inNew = tickets.filter((t) => inAnyView(t, view));
    if (!inNew.some((t) => t.id === selectedTicketId)) setSelectedTicketId(inNew[0]?.id ?? null);
  };

  const filteredChats = useMemo(() => {
    return CHATS.filter(chat => {
      const matchesSearch = chat.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesChannel = selectedChannel === 'All Channels' || chat.channel === selectedChannel;
      const matchesDateRange = 
        (!dateRange.from || chat.date >= dateRange.from) &&
        (!dateRange.to || chat.date <= dateRange.to);
      const matchesStatus = statusFilter.length === 0 || statusFilter.includes(chat.status);
      
      return matchesSearch && matchesChannel && matchesDateRange && matchesStatus;
    });
  }, [searchQuery, selectedChannel, dateRange, statusFilter]);

  const chatCounts: ChatCounts = useMemo(() => ({
    all: CHATS.length,
    whatsapp: CHATS.filter(c => c.channel === 'WhatsApp').length,
    whatsappCalling: 1,
    voip: 0,
    instagram: CHATS.filter(c => c.channel === 'Instagram').length,
    messenger: CHATS.filter(c => c.channel === 'Messenger').length,
    sms: CHATS.filter(c => c.channel === 'SMS').length,
    rcs: CHATS.filter(c => c.channel === 'RCS').length
  }), []);

  // --- "Wati shows what Astra is doing" (demo page "AI handoff") ------------
  // The same list, conversation and contact panel, fed by the AI inbox: who's
  // handling each conversation, the agent's activity and the handoff note.
  const aiInbox = useAiInbox();
  const handoffPage = page === 'handoff';
  const [convStatus, setConvStatus] = useState<Record<string, string>>({});
  const aiChats = useMemo(
    () => aiInbox.conversations.map((c) => toListChat(c, convStatus[c.id])),
    [aiInbox.conversations, convStatus],
  );
  const aiViewFilters = [
  ];
  const aiListChats = aiChats.filter((chat) => {
    const c = aiInbox.conversations.find((x) => x.id === chat.id)!;
    return true;
  });
  const aiConversation = aiInbox.conversations.find((c) => c.id === aiInbox.selectedId);

  // --- Tickets follow the conversation (R1.13) --------------------------------
  // A conversation's current ticket is its newest open one. Its assignee
  // follows the conversation's, replies sent while it's current go in its feed,
  // and what's done to it is written to the conversation's history (R2.6).
  const live = (t: Ticket) => !t.deleted;
  const currentTicketOf = (conversationId: string) =>
    tickets.find((t) => live(t) && t.conversationId === conversationId && isOpen(t.status));
  const num = (t: Ticket) => t.id.replace('TKT-', '#');
  /** "Ivy Li changed status to Solved on ticket #1031" / "Ivy Li assigned ticket #1031 to Jeff He". */
  const logTicket = (t: Ticket, event: { action: string; value?: string }) => {
    if (!t.conversationId) return;
    const line = event.action.includes('this ticket')
      ? `${ME} ${event.action.replace('this ticket', `ticket ${num(t)}`)}${event.value ? ` ${event.value}` : ''}`
      : `${ME} ${event.action}${event.value ? ` ${event.value}` : ''} on ticket ${num(t)}`;
    aiInbox.logEvent(t.conversationId, line);
  };
  const ticketEvent = (icon: EventIcon, action: string, value?: string) =>
    ({ kind: 'event' as const, id: `e${Date.now()}${Math.random().toString(36).slice(2, 6)}`, by: ME, at: nowLabel(), icon, action, value });
  /** A tracked change to one ticket: its feed and, when linked, the conversation's history. */
  const patchTicket = (t: Ticket, patch: Partial<Ticket>, icon: EventIcon, action: string, value?: string, log = true) => {
    setTickets((all) => all.map((x) => x.id !== t.id ? x : { ...applyPatch(x, patch), activity: [...x.activity, ticketEvent(icon, action, value)] }));
    if (log) logTicket(t, { action, value });
  };

  // --- Notifications (R1.7) ---------------------------------------------------
  // The assignee and followers hear about changes others make; nobody is told
  // about their own.
  const [notifications, setNotifications] = useState<TicketNotification[]>(sampleNotifications);
  const notify = (t: Ticket, by: string, text: string) => {
    if (by === ME || !watchersOf(t).includes(ME)) return;
    setNotifications((all) => [{ id: `n${Date.now()}${Math.random().toString(36).slice(2, 6)}`, ticketId: t.id, by, text, at: nowLabel(), read: false }, ...all]);
  };

  // --- Customer replies (R1.4) -------------------------------------------------
  // A message from the customer goes in the feed of the conversation's open
  // tickets; any waiting on the customer or the team go back to In progress.
  const customerReplied = (conversationId: string, text: string, from: Ticket[] = tickets) => {
    aiInbox.receiveMessage(conversationId, text);
    const quote = `“${text.length > 80 ? `${text.slice(0, 80)}…` : text}”`;
    const affected = from.filter((t) => live(t) && t.conversationId === conversationId && isOpen(t.status));
    setTickets((all) => all.map((x) => {
      if (!affected.some((a) => a.id === x.id)) return x;
      const reply = { ...ticketEvent('reply', 'replied', quote), by: x.contactName };
      if (x.status !== 'Waiting on customer' && x.status !== 'Waiting on team') return { ...x, activity: [...x.activity, reply] };
      return {
        ...applyPatch(x, { status: 'In progress', statusName: undefined }),
        activity: [...x.activity, reply, { ...ticketEvent('status', 'changed status to', 'In progress'), by: SYSTEM }],
      };
    }));
    affected.forEach((t) => {
      const waiting = t.status === 'Waiting on customer' || t.status === 'Waiting on team';
      notify(t, t.contactName, waiting ? `replied on ${num(t)}; it’s back In progress` : `replied on ${num(t)}`);
      if (waiting) aiInbox.logEvent(conversationId, `Ticket ${num(t)} moved back to In progress after ${t.contactName} replied`);
    });
  };

  const solveTicket = (t: Ticket) => patchTicket(t, { status: 'Solved', statusName: undefined }, 'status', 'changed status to', 'Solved');
  const asAssignee = (name: string): Assignee =>
    (TEAMS as readonly string[]).includes(name) ? { kind: 'team', name } : { kind: 'teammate', name };
  /** Reassigning a conversation takes its following tickets along; an AI agent never gets a ticket (R1.2). */
  const assignConversation = (conversationId: string, to: Assignee) => {
    aiInbox.assign(conversationId, to);
    // With "Tickets follow the conversation" off, assignees stop syncing (R1.13).
    if (to.kind === 'ai' || !getTicketConfig().followConversation) return;
    const name = assigneeName(to);
    setTickets((all) => all.map((t) => (
      live(t) && t.conversationId === conversationId && t.followsConversation && isOpen(t.status) && t.assignee !== name
        ? { ...t, assignee: name, status: t.status === 'New' ? 'In progress' : t.status, activity: [...t.activity, ticketEvent('assignee', 'assigned this ticket to', name)] }
        : t
    )));
  };
  const sendReply = (conversationId: string, text: string) => {
    aiInbox.sendReply(conversationId, text);
    const t = currentTicketOf(conversationId);
    if (!t) return;
    const quote = `“${text.length > 80 ? `${text.slice(0, 80)}…` : text}”`;
    setTickets((all) => all.map((x) => x.id !== t.id ? x : { ...x, activity: [...x.activity, ticketEvent('reply', 'replied', quote)] }));
  };
  // Conversation status. Solving one with open tickets asks whether to solve them too (R2.5).
  const [resolving, setResolving] = useState<string | null>(null);
  const setConversationStatus = (conversationId: string, value: string) => {
    const open = tickets.filter((t) => live(t) && t.conversationId === conversationId && isOpen(t.status));
    if (value === 'Solved' && open.length > 0 && canTickets) { setResolving(conversationId); return; }
    setConvStatus((s) => ({ ...s, [conversationId]: value }));
    aiInbox.logEvent(conversationId, `${ME} changed the conversation status to ${value}`);
  };
  const solveConversation = (conversationId: string, ticketIds: string[]) => {
    tickets.filter((t) => ticketIds.includes(t.id)).forEach(solveTicket);
    setConvStatus((s) => ({ ...s, [conversationId]: 'Solved' }));
    aiInbox.logEvent(conversationId, `${ME} changed the conversation status to Solved`);
    setResolving(null);
    if (ticketIds.length) showSuccessToast(`Conversation and ${ticketIds.length} ${ticketIds.length === 1 ? 'ticket' : 'tickets'} solved`);
  };

  const selectedChat = handoffPage
    ? aiChats.find((c) => c.id === aiInbox.selectedId) ?? null
    : selectedChatId ? CHATS.find(c => c.id === selectedChatId) : null;
  const messages = selectedChatId ? MESSAGES[selectedChatId] || [] : [];
  const contactInfo = handoffPage && aiConversation
    ? { name: aiConversation.name, phoneNumber: aiConversation.phone, displayName: aiConversation.name, username: '—', source: 'WhatsApp', attributes: {} as ContactInfoData['attributes'] }
    : selectedChatId ? CONTACT_INFO[selectedChatId] : null;

  // VoIP is an independent channel with its own center + contact panels.
  const isVoip = selectedChannel === 'VoIP';
  const selectedVoipCall = selectedCallId ? VOIP_CALLS.find(c => c.id === selectedCallId) : undefined;

  // Clear any selected call recording when the channel changes so a VoIP
  // call id can't leak into WhatsApp Calls (or vice versa).
  useEffect(() => {
    setSelectedCallId(undefined);
  }, [selectedChannel]);

  const handleSendMessage = useCallback((message: string) => {
    console.log('Sending message:', message);
  }, []);

  const handleEndCall = () => {
    setShowCallWidget(false);
  };

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  const handleCustomFilterDelete = (filterId: string) => {
    setCustomFilters(prev => prev.filter(f => f.id !== filterId));
  };

  const handleCustomFilterApply = (filters: any[], showOldChatsFirst: boolean, saveAsCustom?: boolean, customFilterName?: string) => {
    console.log('Custom filter applied', filters);
  };

  const handleSelectChat = (chat: any) => {
    if (handoffPage) { aiInbox.select(chat.id); return; }
    setSelectedChatId(chat.id);
    // Leaving a call record — return to the messages view
    setSelectedCallId(undefined);
    closeAstraPage();
  };

  const handleSelectCallTranscription = (chat: any, callId: string) => {
    // Select the chat and open the call recording + transcription in the
    // center content area (shared with WhatsApp Calls).
    setSelectedChatId(chat.id);
    setSelectedCallId(callId);
  };

  // Outbound VoIP call to a known contact — opens the dialer prefilled.
  const handleVoipCall = (phoneNumber: string) => {
    setVoipDialerNumber(phoneNumber);
    setShowVoipDialer(true);
  };

  const handleStartCall = () => {
    console.log('Starting call...');
    setShowCallWidget(true);
  };

  // --- Simulation console ------------------------------------------------------
  // Each use case starts from the seeded data, so the order they're shown in
  // doesn't matter. Lookups use the seeds, not state, for the same reason.
  const [simOpen, setSimOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [simCase, setSimCase] = useState(-1);
  const seedTicket = (id: string) => sampleTickets().find((t) => t.id === id)!;
  const seedConversation = (id: string) => [boutiqueStart(), ...seedOthers()].find((c) => c.id === id)!;
  const sim: Sim = {
    reset: () => {
      toast.dismiss();
      aiInbox.reset();
      resetTicketConfig();
      setInboxSettingsOpen(false);
      setTickets(sampleTickets());
      setNotifications(sampleNotifications());
      setConvStatus({});
      setCreating(null);
      setResolving(null);
      setSelectedView('home');
      setPage('handoff');
      setSelectedChannel('All Channels');
      setSelectedFilter('All Chats');
      setRightPanelOpen(true);
      setRole('admin');
      setTicketCustomViews([]);
    },
    ticketAccessOnly: () => changeRole('tickets'),
    showTickets: (view, id) => {
      setInboxMode('tickets');
      setTicketView(view);
      setSelectedTicketId(id ?? sampleTickets().find((t) => inView(t, view))?.id ?? null);
    },
    showConversation: (id) => { setInboxMode('inbox'); aiInbox.select(id); },
    createTicket: (conversationId, messageId) => {
      if (!conversationId) { setCreating({}); return; }
      const c = seedConversation(conversationId);
      const m = c.timeline.find((t) => t.kind === 'message' && t.id === messageId);
      setCreating({ link: linkFor(c, m && m.kind === 'message' ? { text: m.text, at: m.at } : undefined) });
    },
    assignConversation: (id, to) => assignConversation(id, asAssignee(to)),
    setTicketStatus: (id, name) => {
      const opt = STATUS_OPTIONS.find((o) => o.name === name)!;
      patchTicket(seedTicket(id), { status: opt.category, statusName: opt.isDefault ? undefined : name }, 'status', 'changed status to', name);
    },
    reply: (conversationId, text) => {
      aiInbox.sendReply(conversationId, text);
      const t = sampleTickets().find((x) => x.conversationId === conversationId && isOpen(x.status));
      if (!t) return;
      setTickets((all) => all.map((x) => x.id !== t.id ? x : { ...x, activity: [...x.activity, ticketEvent('reply', 'replied', `“${text}”`)] }));
    },
    solveConversation: (id) => setResolving(id),
    customerReplies: (conversationId, text) => customerReplied(conversationId, text, sampleTickets()),
    advanceDays: (days) => {
      // From the seeds, as the other steps are.
      const now = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      const { tickets: next, changes } = runTimers(sampleTickets(), now);
      setTickets(next);
      changes.forEach(({ ticket: t, to }) => {
        notify(t, SYSTEM, to === 'Solved' ? `${num(t)} solved itself after no reply from ${t.contactName}` : `${num(t)} closed`);
        if (t.conversationId) aiInbox.logEvent(t.conversationId, to === 'Solved' ? `Ticket ${num(t)} was solved automatically` : `Ticket ${num(t)} was closed automatically`);
      });
    },
    deleteTicket: (id) => setTickets((all) => all.map((t) => (t.id !== id ? t : {
      ...t, deleted: { by: ME, at: new Date() }, activity: [...t.activity, ticketEvent('deleted', 'deleted this ticket')],
    }))),
    openNotifications: () => setNotificationsOpen(true),
    showSettings: (section) => { setInboxSettingsTab('tickets'); setTicketSettingsSection(section); setInboxSettingsOpen(true); },
    configure: (fn) => setTicketConfig(fn),
  };
  const runCase = (i: number) => {
    setSimCase(i);
    sim.reset();
    USE_CASES[i].run(sim);
  };

  return (
    <div className="flex flex-col h-screen bg-[#f5f6fa] overflow-hidden">
      <SimConsole open={simOpen} onOpenChange={setSimOpen} active={simCase} onRun={runCase} onReset={() => { setSimCase(-1); sim.reset(); }} role={role} onRole={changeRole} />
      {/* App shell: global header, product rail, then the module in a card */}
      <InboxSettingsModal
        open={inboxSettingsOpen}
        onOpenChange={setInboxSettingsOpen}
        tab={inboxSettingsTab}
        onTabChange={setInboxSettingsTab}
        ticketSection={ticketSettingsSection}
        onTicketSectionChange={setTicketSettingsSection}
        tickets={tickets}
        setTickets={setTickets}
      />
      <TopNavigation
        notifications={notifications}
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        ticketOf={(id) => tickets.find((t) => t.id === id)}
        onOpenTicket={(id) => {
          const t = tickets.find((x) => x.id === id);
          setNotifications((all) => all.map((n) => (n.ticketId === id ? { ...n, read: true } : n)));
          setNotificationsOpen(false);
          if (t) { setSelectedView('home'); setPage('handoff'); openTicket(t); }
        }}
        onMarkAllRead={() => setNotifications((all) => all.map((n) => ({ ...n, read: true })))}
      />
      <div className="flex flex-1 min-h-0">
      <SideNavigation
        active={inboxSettingsOpen ? 'settings' : analyticsOpen ? 'analytics' : 'inbox'}
        onNavigate={(m) => {
          // Settings is the Team Inbox settings modal, same as the sidebar's Settings.
          if (m === 'settings') { setInboxSettingsTab(inboxMode === 'tickets' ? 'tickets' : 'chat'); setInboxSettingsOpen(true); }
          // This branch demos the AI handoff inbox only; the Team Inbox and
          // Analytics nudge pages belong to another requirement.
          if (m === 'analytics') setAnalyticsOpen(true);
          if (m === 'inbox') { setAnalyticsOpen(false); setSelectedView('home'); setPage('handoff'); }
        }}
      />
      <div className="flex flex-1 min-w-0 mr-[8px] bg-white border border-b-0 border-[#e7e9e8] rounded-t-[8px] overflow-hidden">
      {analyticsOpen ? (
        <AnalyticsPage />
      ) : page === 'analytics' ? (
        <WhatsAppCallsAnalytics />
      ) : (
      <>
      {/* Sidebar */}
      <Sidebar 
        selectedFilter={selectedFilter}
        setSelectedFilter={setSelectedFilter}
        selectedChannel={selectedChannel}
        setSelectedChannel={setSelectedChannel}
        isCollapsed={isSidebarCollapsed}
        chatCounts={chatCounts}
        customFilters={customFilters}
        onCustomFilterDelete={handleCustomFilterDelete}
        // Settings are for Owners and Administrators only.
        onSettingsClick={role !== 'admin' ? undefined : () => { setInboxSettingsTab(inboxMode === 'tickets' ? 'tickets' : 'chat'); setInboxSettingsOpen(true); }}
        onOpenScorecardBuilder={() => setShowScorecardBuilder(true)}
        onOpenVoipDialer={() => { setVoipDialerNumber(''); setShowVoipDialer(true); }}
        extraFilters={handoffPage ? aiViewFilters : undefined}
        mode={inboxMode}
        onModeChange={role !== 'admin' ? undefined : (m) => { setInboxMode(m); setSelectedView('home'); }}
        ticketViews={ticketViews}
        selectedTicketView={ticketView}
        onTicketViewChange={handleTicketViewChange}
        onTicketViewDelete={deleteTicketView}
      />

      {/* Main Content */}
      <div className="flex flex-col flex-1 min-w-0">

        {/* Content Area */}
        {inboxMode === 'tickets' ? (
          <TicketsView
            tickets={tickets}
            listTickets={viewTickets}
            setTickets={setTickets}
            listTitle={ticketView}
            selectedId={selectedTicketId}
            onSelect={setSelectedTicketId}
            onToggleSidebar={handleToggleSidebar}
            isDetailsOpen={rightPanelOpen}
            onToggleDetails={() => setRightPanelOpen((v) => !v)}
            onNew={() => setCreating({})}
            onActivity={logTicket}
            onOpenConversation={(id) => { setInboxMode('inbox'); setPage('handoff'); aiInbox.select(id); }}
            canSeeConversations={!ticketsOnly}
            onSaveView={saveTicketView}
            conversationOf={(id) => {
              const c = aiInbox.conversations.find((x) => x.id === id);
              return c && { assignee: assigneeName(c.assignee), status: convStatus[c.id] ?? 'Open' };
            }}
          />
        ) : (
          <ResizablePanelGroup direction="horizontal" className="flex-1">
            {/* Chat List Panel */}
            <ResizablePanel id="list" order={1} defaultSize={25} minSize={20} maxSize={35}>
              <div className="h-full flex flex-col bg-white border-r border-gray-200">
                <ChatList
                  chats={handoffPage ? aiListChats : filteredChats}
                  selectedChat={selectedChat!}
                  onSelectChat={handleSelectChat}
                  isSidebarCollapsed={isSidebarCollapsed}
                  onToggleSidebar={handleToggleSidebar}
                  dateRange={dateRange}
                  onDateRangeChange={setDateRange}
                  onDateFilterClear={() => setDateRange({ from: undefined, to: undefined })}
                  onCustomFilterApply={handleCustomFilterApply}
                  selectedFilter={selectedFilter}
                  selectedChannel={selectedChannel}
                  allChats={CHATS}
                  onSelectCallTranscription={handleSelectCallTranscription}
                  onCallContact={handleVoipCall}
                  onSelectVoipCall={setSelectedCallId}
                />
              </div>
            </ResizablePanel>

            <ResizableHandle />

            {/* Center Content Panel */}
            <ResizablePanel id="center" order={2} defaultSize={50} minSize={40}>
              {isVoip ? (
                <VoipCallDetail call={selectedVoipCall} onCallContact={handleVoipCall} />
              ) : handoffPage && aiConversation && selectedChat ? (
                <ChatInterface
                  key={aiConversation.id}
                  selectedChat={selectedChat}
                  messages={[]}
                  assignee={headerAssignee(aiConversation, aiInbox.agentDisabled, (to) => assignConversation(aiConversation.id, to))}
                  status={{ value: convStatus[aiConversation.id] ?? 'Open', onChange: (v) => setConversationStatus(aiConversation.id, v) }}
                  timeline={<AiConversationTimeline conversation={aiConversation} onCreateTicket={canTickets ? (m) => setCreating({ link: linkFor(aiConversation, m) }) : undefined} />}
                  onSendMessage={(text) => sendReply(aiConversation.id, text)}
                  onSendNote={(text) => aiInbox.sendNote(aiConversation.id, text)}
                  onToggleContactInfo={() => setRightPanelOpen((v) => !v)}
                  isContactInfoVisible={rightPanelOpen}
                  isMobile={false}
                  onStartCall={handleStartCall}
                />
              ) : selectedChat ? (
                <ChatInterface
                  selectedChat={selectedChat}
                  messages={messages}
                  onSendMessage={handleSendMessage}
                  onToggleContactInfo={() => setRightPanelOpen((v) => !v)}
                  isContactInfoVisible={rightPanelOpen}
                  isMobile={false}
                  onStartCall={handleStartCall}
                  initialActiveView={selectedCallId ? 'transcription' : undefined}
                  initialSelectedCallId={selectedCallId}
                />
              ) : (
                <div className="h-full flex items-center justify-center bg-gray-50">
                  <p className="text-gray-500">Select a conversation to start messaging</p>
                </div>
              )}
            </ResizablePanel>

            {rightPanelOpen && <>
            <ResizableHandle />

            {/* Contact Info Panel */}
            <ResizablePanel id="right" order={3} defaultSize={25} minSize={20} maxSize={35}>
              {isVoip ? (
                <VoipContactInfo call={selectedVoipCall} />
              ) : selectedChat && contactInfo ? (
                <ContactInfo
                  contact={contactInfo}
                  chatId={selectedChatId!}
                  attributeList={handoffPage ? aiConversation?.fields : undefined}
                  {...(handoffPage && aiConversation && canTickets ? (() => {
                    const current = currentTicketOf(aiConversation.id);
                    const others = tickets.filter((t) => live(t) && t.contactId === aiConversation.id && isOpen(t.status) && t.id !== current?.id);
                    return {
                      ticketCount: others.length + (current ? 1 : 0),
                      onNewTicket: () => setCreating({ link: linkFor(aiConversation) }),
                      tickets: (
                        <ConversationTickets
                          current={current}
                          others={others}
                          onOpen={openTicket}
                          onStatus={(t, name) => {
                            const opt = STATUS_OPTIONS.find((o) => o.name === name)!;
                            // Required to solve (R9.7): the ticket page shows which fields are missing.
                            const missing = opt.category === 'Solved' ? missingRequired(t, 'solve') : [];
                            if (missing.length) {
                              showInfoToast(`Fill in ${missing.join(', ')} to solve ${num(t)}`, { label: 'Open ticket', onClick: () => openTicket(t) });
                              return;
                            }
                            patchTicket(t, { status: opt.category, statusName: opt.isDefault ? undefined : name }, 'status', 'changed status to', name);
                          }}
                          onAssignee={(t, name) => {
                            // The current ticket and its conversation share an assignee: changing one changes both.
                            if (t.followsConversation && t.conversationId) assignConversation(t.conversationId, asAssignee(name));
                            else patchTicket(t, { assignee: name }, 'assignee', 'assigned this ticket to', name);
                          }}
                          onCategory={(t, p) => patchTicket(t, { category: p }, 'category', 'set category to', p.filter(Boolean).join(' › '))}
                        />
                      ),
                    };
                  })() : {})}
                />
              ) : (
                <div className="h-full flex items-center justify-center bg-gray-50 border-l border-gray-200">
                  <p className="text-gray-500">No contact selected</p>
                </div>
              )}
            </ResizablePanel>
            </>}
          </ResizablePanelGroup>
        )}
      </div>
      </>
      )}

      </div>
      </div>

      {/* Call Widget Overlay */}
      {showCallWidget && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black/40 z-40" />
          
          {/* Call Widget */}
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50">
            <CallWidget onEndCall={handleEndCall} />
          </div>
        </>
      )}

      

      {/* Scorecard Builder Overlay */}
      {showScorecardBuilder && (
        <ScorecardBuilder onClose={() => setShowScorecardBuilder(false)} />
      )}

      {/* VoIP Dialer Overlay */}
      {showVoipDialer && (
        <VoipDialer
          initialNumber={voipDialerNumber}
          onClose={() => { setShowVoipDialer(false); setVoipDialerNumber(''); }}
        />
      )}

      {/* Below the top bar, as in the product */}
      {creating && (
        <QuickCreateTicket
          link={creating.link}
          contacts={contactsOf(tickets)}
          nextId={nextTicketId(tickets)}
          onCreate={createTicket}
          onClose={() => setCreating(null)}
        />
      )}
      {resolving && (
        <ResolveConversationDialog
          tickets={tickets.filter((t) => live(t) && t.conversationId === resolving && isOpen(t.status))}
          onSolve={(ids) => solveConversation(resolving, ids)}
          onCancel={() => setResolving(null)}
        />
      )}
      <Toaster position="top-right" offset={{ top: 64, right: 16 }} richColors style={{ '--width': '400px' } as React.CSSProperties} />
    </div>
  );
}

export default function App() {
  return (
    <AstraAdoptionProvider>
      <AiInboxProvider>
        <TeamInbox />
      </AiInboxProvider>
    </AstraAdoptionProvider>
  );
}