import React, { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Switch } from './ui/switch';
import { SettingRow, TicketSettings, TicketSettingsSection } from './TicketSettings';
import type { Ticket } from '../data/tickets';

// Team Inbox settings, opened from Settings at the bottom of the inbox sidebar
// (Figma: Settings IA – TI filter, "Team inbox settings"). Chat, Call and Groups
// are today's tabs; Tickets is new. The modal is wider than today's 720px so
// the ticket tables fit.

export type InboxSettingsTab = 'chat' | 'call' | 'groups' | 'tickets';
const TABS: { id: InboxSettingsTab; label: string }[] = [
  { id: 'chat', label: 'Chat' },
  { id: 'call', label: 'Call' },
  { id: 'groups', label: 'Groups' },
  { id: 'tickets', label: 'Tickets' },
];

const CHAT_SETTINGS = [
  { id: 'agent-name', title: 'Show agent name', help: 'Allow the agent name to be shown to the customer in WhatsApp.', on: true },
  { id: 'owner', title: 'Make assignee as contact owner', help: 'If the assignee is changed the contact owner will be auto-assigned.', on: false },
  { id: 'typing', title: 'Show typing indicator to customers', help: 'Customers will see a typing indicator when the operator is typing.', on: false },
  { id: 'media', title: 'Hide media saving', help: 'When enabled, operators and agents cannot save or download media files. Admins are not affected.', on: false },
  { id: 'spam', title: 'Allow operators to Spam & Block contacts', help: 'When disabled, only admins can Spam & Block or Unblock contacts in Team Inbox. Applies to all non-admin users.', on: true },
];

function ChatTab() {
  const [on, setOn] = useState(() => Object.fromEntries(CHAT_SETTINGS.map((s) => [s.id, s.on])));
  return (
    <div className="flex flex-col gap-3">
      {CHAT_SETTINGS.map((s) => (
        <SettingRow key={s.id} title={s.title} help={s.help}>
          <Switch checked={on[s.id]} onCheckedChange={(v) => setOn((x) => ({ ...x, [s.id]: v }))} aria-label={s.title} />
        </SettingRow>
      ))}
    </div>
  );
}

export function InboxSettingsModal({ open, onOpenChange, tab, onTabChange, ticketSection, onTicketSectionChange, tickets, setTickets }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: InboxSettingsTab;
  onTabChange: (tab: InboxSettingsTab) => void;
  ticketSection: TicketSettingsSection;
  onTicketSectionChange: (s: TicketSettingsSection) => void;
  tickets: Ticket[];
  setTickets: React.Dispatch<React.SetStateAction<Ticket[]>>;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          // Picking a use case in the simulation console shouldn't close it.
          onInteractOutside={(e) => { if ((e.target as Element | null)?.closest?.('[data-sim-console]')) e.preventDefault(); }}
          className="fixed left-1/2 top-1/2 z-50 flex h-[min(760px,calc(100vh-32px))] w-[min(880px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[16px] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.2)] focus:outline-none"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-black/[0.06] px-5 py-4">
            <DialogPrimitive.Title className="text-base font-medium leading-6 tracking-[-0.006em] text-[var(--wati-text-title)]">Team Inbox settings</DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label="Close" className="flex size-7 items-center justify-center rounded-full text-[#505451] hover:bg-black/5">
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          <div className="flex min-h-0 flex-1 flex-col p-5">
            <div role="tablist" aria-label="Settings" className="grid shrink-0 grid-cols-4 gap-1 rounded-[12px] bg-[#f6f7f6] p-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => onTabChange(t.id)}
                  className={`rounded-[8px] py-[6px] text-[14px] leading-[20px] tracking-[-0.006em] ${
                    tab === t.id ? 'bg-white font-medium text-[var(--wati-text-title)] shadow-[0_1px_1px_rgba(0,0,0,0.06)]' : 'text-[var(--wati-text-subtitle)] hover:text-[var(--wati-text-title)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="-mx-5 mt-4 min-h-0 flex-1 overflow-y-auto px-5 pb-1">
              {tab === 'chat' && <ChatTab />}
              {(tab === 'call' || tab === 'groups') && (
                <p className="px-1 py-6 text-[12px] text-[var(--wati-text-caption)]">{tab === 'call' ? 'Call' : 'Groups'} settings aren’t part of this prototype.</p>
              )}
              {tab === 'tickets' && (
                <TicketSettings section={ticketSection} onSectionChange={onTicketSectionChange} tickets={tickets} setTickets={setTickets} />
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
