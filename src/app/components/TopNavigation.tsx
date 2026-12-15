import React from 'react';
import logomark from '../../assets/nav/logomark.svg';
import logotype from '../../assets/nav/logotype.svg';
import meta from '../../assets/nav/meta.svg';
import wallet from '../../assets/nav/wallet.svg';
import announcekit from '../../assets/nav/announcekit.svg';
import person from '../../assets/nav/person.svg';
import { WatiAIPrompt } from './WatiAIPrompt';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { SYSTEM, Ticket, TicketNotification } from '../data/tickets';
import { ME } from '../lib/aiInbox';

// Wati's global header (Figma: Wati AI › Wati App shell › Global Header).
// Brand on the left, the Wati AI prompt in the middle, account and number
// status on the right. Sits on the shell background, above the side rail.

function Separator() {
  return <div className="bg-[#e7e9e8] h-[16px] w-px shrink-0" />;
}

function HeaderIconButton({ label, children }: React.PropsWithChildren<{ label: string }>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="flex items-center justify-center size-[32px] rounded-full shrink-0 hover:bg-black/5 transition-colors"
    >
      {children}
    </button>
  );
}

/** The bell from the header asset, with its green dot only when something's unread. */
function Bell({ unread }: { unread: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="block size-full">
      <path d="M9.99766 6C13.1466 6 15.7416 8.33488 15.9821 11.3554L15.9955 11.5776L16 11.8021L15.999 15.398L16.9244 17.6202C16.947 17.6743 16.9647 17.7302 16.9774 17.7871L16.9926 17.8733L17.0013 18.0046C17.0013 18.4526 16.7048 18.8387 16.2521 18.9677L16.1358 18.9945L16.0013 19.0046L12.4996 19.004L12.4946 19.1653C12.4095 20.469 11.3252 21.5 10 21.5C8.67453 21.5 7.58998 20.4685 7.50533 19.1644L7.49962 19.004L3.99891 19.0046C3.91096 19.0046 3.82358 18.993 3.73902 18.9702L3.61456 18.9277C3.20378 18.7567 2.96181 18.3392 3.01221 17.8757L3.0333 17.7483L3.07572 17.6202L3.99902 15.401L4.0001 11.7928L4.0044 11.5682C4.12702 8.45115 6.77104 6 9.99766 6ZM11.4996 19.004H8.49962L8.50697 19.1454C8.57552 19.8581 9.14275 20.425 9.85556 20.4931L10 20.5C10.7797 20.5 11.4205 19.9051 11.4931 19.1445L11.4996 19.004ZM9.99766 7C7.37511 7 5.22717 8.92372 5.01715 11.385L5.00393 11.5972L5.00002 11.8021V15.5L4.96161 15.6922L3.9989 18.0046L15.9566 18.0066L16.0019 18.0045L15.0384 15.6922L15 15.5L15.0001 11.8124L14.996 11.6083C14.8909 9.0349 12.6947 7 9.99766 7Z" fill="#505451" />
      {unread && <circle cx="21" cy="3" r="3" fill="#23A455" />}
    </svg>
  );
}

/** Ticket notifications (R1.7): newest first, unread marked, each opens its ticket. */
function Notifications({ notifications, open, onOpenChange, ticketOf, onOpenTicket, onMarkAllRead }: TopNavigationProps) {
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          title="Notifications"
          className="flex items-center justify-center size-[32px] rounded-full shrink-0 hover:bg-black/5 transition-colors"
        >
          <span className="relative size-[20px]">
            <span className="absolute inset-[-20%_-20%_0_0]"><Bell unread={unread > 0} /></span>
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[360px] p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#e7e9e8]">
          <p className="text-sm font-semibold text-[#1b1d1c]">Notifications</p>
          {unread > 0 && (
            <button type="button" onClick={onMarkAllRead} className="text-xs font-medium text-[var(--wati-surface-primary-default)] hover:underline">
              Mark all as read
            </button>
          )}
        </div>
        <div className="max-h-[420px] overflow-y-auto py-1">
          {notifications.length === 0 && <p className="px-4 py-6 text-center text-sm text-[#848a86]">No notifications</p>}
          {notifications.map((n) => {
            const t = ticketOf(n.ticketId);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => onOpenTicket(n.ticketId)}
                className="w-full flex items-start gap-3 px-4 py-[10px] text-left hover:bg-[#f6f7f6]"
              >
                <span className={`mt-[7px] size-[6px] shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-[#23a455]'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-[#353735]">
                    {n.by !== SYSTEM && <span className="font-medium text-[#1b1d1c]">{n.by === ME ? 'You' : n.by} </span>}
                    {n.by === SYSTEM ? n.text.charAt(0).toUpperCase() + n.text.slice(1) : n.text}
                  </span>
                  <span className="block mt-[2px] truncate text-xs text-[#848a86]">
                    {t ? `${t.title} · ` : ''}{n.at}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

type TopNavigationProps = {
  notifications: TicketNotification[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketOf: (id: string) => Ticket | undefined;
  onOpenTicket: (id: string) => void;
  onMarkAllRead: () => void;
};

export default function TopNavigation(props: TopNavigationProps) {
  return (
    <header className="h-[44px] shrink-0 flex items-center gap-[16px] font-['Inter',sans-serif]">
      {/* Brand */}
      <div className="flex items-center min-w-[64px] px-[12px] py-[6px] shrink-0">
        <div className="relative h-[32px] w-[79.641px]">
          <div className="absolute left-0 top-0 size-[32px] overflow-clip">
            <img alt="" src={logomark} className="absolute left-[0.37px] top-[2.48px] h-[27.099px] w-[31.494px] max-w-none" />
          </div>
          <img alt="wati" src={logotype} className="absolute left-[36.35px] top-[5.32px] h-[15.807px] w-[43.295px] max-w-none" />
        </div>
      </div>

      {/* Wati AI prompt — also the iteration 3 morning brief */}
      <div className="flex-1 min-w-0 flex justify-center">
        <WatiAIPrompt />
      </div>

      {/* Account + number status */}
      <div className="flex items-center gap-[8px] self-stretch shrink-0">
        <HeaderIconButton label="Meta">
          <img alt="" src={meta} className="size-[20px] max-w-none" />
        </HeaderIconButton>
        <Separator />
        <HeaderIconButton label="Wallet">
          <img alt="" src={wallet} className="size-[20px] max-w-none" />
        </HeaderIconButton>
        <Separator />
        <Notifications {...props} />
        <Separator />
        <div className="flex flex-col items-center justify-center w-[83px] text-[12px] leading-[16px] whitespace-nowrap">
          <p className="font-medium text-[var(--wati-link-default)]">CONNECTED</p>
          <p className="font-semibold text-[#23a455]">+1234567890</p>
        </div>
        <Separator />
        <HeaderIconButton label="What's new">
          <img alt="" src={announcekit} className="size-[20px] max-w-none" />
        </HeaderIconButton>
        <Separator />
        <HeaderIconButton label="Account">
          <img alt="" src={person} className="size-[20px] max-w-none" />
        </HeaderIconButton>
      </div>
    </header>
  );
}
