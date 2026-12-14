import type { TicketConfig, TicketView } from '../data/tickets';
import type { TicketSettingsSection } from '../components/TicketSettings';

// The simulation console's use cases. Each one resets the demo data, then
// puts the prototype in the state that shows the case, so they can be shown
// in any order. The walkthrough plays them in the order listed here.

/** What a use case can do to the prototype. TeamInbox implements it. */
export interface Sim {
  /** Back to the seeded tickets and conversations, nothing open. */
  reset: () => void;
  showTickets: (view: TicketView, ticketId?: string) => void;
  /** Sign in as someone with ticket access only (NF). */
  ticketAccessOnly: () => void;
  showConversation: (conversationId: string) => void;
  /** The quick-create card: from a message, for a whole conversation, or (no id) from the ticket list. */
  createTicket: (conversationId?: string, messageId?: string) => void;
  assignConversation: (conversationId: string, to: string) => void;
  setTicketStatus: (ticketId: string, status: string) => void;
  reply: (conversationId: string, text: string) => void;
  /** Choose Solved in the conversation header. */
  solveConversation: (conversationId: string) => void;
  /** A message from the customer arrives. */
  customerReplies: (conversationId: string, text: string) => void;
  /** Jump ahead in time so the auto-solve and auto-close timers run. */
  advanceDays: (days: number) => void;
  deleteTicket: (ticketId: string) => void;
  openNotifications: () => void;
  showSettings: (section: TicketSettingsSection) => void;
  /** Change Settings › Tickets as an admin would. */
  configure: (fn: (c: TicketConfig) => TicketConfig) => void;
}

export interface UseCase {
  id: string;
  group: string;
  title: string;
  /** The talking points, said while it's on screen. */
  points: string[];
  run: (sim: Sim) => void;
}

export const USE_CASES: UseCase[] = [
  // --- Tickets module ---------------------------------------------------------
  {
    id: 'views',
    group: 'Tickets module',
    title: 'Ticket list and views',
    points: [
      'Tickets sit next to Team Inbox, one tab away.',
      'Opens on My open. Views: My open, All open, Unassigned, Overdue, All tickets; Deleted and Archived below.',
      'Filters can be saved as a custom filter, as in Team Inbox; it shows in the side nav.',
      'Each row shows contact, priority, due date and assignee.',
    ],
    run: (sim) => sim.showTickets('All open', 'TKT-1042'),
  },
  {
    id: 'detail',
    group: 'Tickets module',
    title: 'Ticket details and activity',
    points: [
      'Status, priority, assignee, due date, category and custom fields.',
      'Comments and History sit on their own tabs; comments take @mentions.',
      'The linked conversation and its source message are one click away.',
    ],
    run: (sim) => sim.showTickets('All open', 'TKT-1041'),
  },
  {
    id: 'overdue',
    group: 'Tickets module',
    title: 'Overdue tickets',
    points: [
      'Open tickets past their due date collect in Overdue.',
      'The due date turns red in the list.',
    ],
    run: (sim) => sim.showTickets('Overdue'),
  },
  {
    id: 'create-list',
    group: 'Tickets module',
    title: 'Create a ticket from the list',
    points: [
      'No conversation to start from, so the card asks for the contact and number.',
      'Title and contact are required; the rest can wait.',
    ],
    run: (sim) => { sim.showTickets('All open'); sim.createTicket(); },
  },

  {
    id: 'ticket-only',
    group: 'Tickets module',
    title: 'Ticket access only',
    points: [
      'Omar in the warehouse has ticket access, not inbox access.',
      'Team Inbox opens straight on tickets, with no Team Inbox tab.',
      'He sees the ticket, note and comments, not the conversation. Request access asks an admin.',
    ],
    run: (sim) => { sim.ticketAccessOnly(); sim.showTickets('All open', 'TKT-1039'); },
  },
  // --- In the conversation ----------------------------------------------------
  {
    id: 'create-message',
    group: 'In the conversation',
    title: 'Create a ticket from a message',
    points: [
      'Hover a message, open its menu, Create ticket.',
      'The message is quoted and becomes the title.',
      'Assignee follows the conversation until someone changes it.',
    ],
    run: (sim) => { sim.showConversation('helena'); sim.createTicket('helena', 'h0'); },
  },
  {
    id: 'create-conversation',
    group: 'In the conversation',
    title: 'Ticket for the whole conversation',
    points: [
      'The + in the contact panel’s Tickets section.',
      'No message is quoted; the title starts from the last customer message.',
    ],
    run: (sim) => { sim.showConversation('sofia'); sim.createTicket('sofia'); },
  },
  {
    id: 'no-ticket',
    group: 'In the conversation',
    title: 'Conversation without a ticket',
    points: ['Most chats never need a ticket. The panel says so in one line.'],
    run: (sim) => sim.showConversation('sofia'),
  },
  {
    id: 'current',
    group: 'In the conversation',
    title: 'Current ticket in the contact panel',
    points: [
      'The newest open ticket is the current one.',
      'Status, assignee and category change right here, without leaving the chat.',
    ],
    run: (sim) => sim.showConversation('daniel'),
  },
  {
    id: 'several',
    group: 'In the conversation',
    title: 'Several open tickets on one chat',
    points: [
      'Mira asked for two things: an address change and a GST invoice.',
      'Each is its own ticket. The newest is current, the other is listed below.',
    ],
    run: (sim) => sim.showConversation('mira'),
  },
  {
    id: 'follows',
    group: 'In the conversation',
    title: 'Reassign the chat, the ticket follows',
    points: [
      'Ananya’s chat goes from Sales team to Jeff He.',
      'Her ticket follows: assigned to Jeff He and moved to In progress.',
      'A ticket assigned by hand keeps its own assignee.',
    ],
    run: (sim) => { sim.showConversation('ananya'); sim.assignConversation('ananya', 'Jeff He'); },
  },
  {
    id: 'history',
    group: 'In the conversation',
    title: 'Ticket changes in the chat history',
    points: [
      'Daniel’s ticket moves to Waiting on customer from the panel.',
      'The change is written into the conversation as a system line.',
    ],
    run: (sim) => { sim.showConversation('daniel'); sim.setTicketStatus('TKT-1041', 'Waiting on customer'); },
  },
  {
    id: 'reply-feed',
    group: 'In the conversation',
    title: 'Replies land in the ticket’s activity',
    points: [
      'A reply sent while a ticket is current is added to that ticket’s activity.',
      'Whoever opens the ticket sees what the customer was told.',
    ],
    run: (sim) => {
      sim.reply('daniel', 'Size L is in stock. I’ve sent you an exchange label.');
      sim.showTickets('All open', 'TKT-1041');
    },
  },
  {
    id: 'solve',
    group: 'In the conversation',
    title: 'Solve the chat with tickets open',
    points: [
      'Choosing Solved lists the chat’s open tickets, all ticked.',
      'Untick any that still need work; solving the chat solves the rest.',
    ],
    run: (sim) => { sim.showConversation('mira'); sim.solveConversation('mira'); },
  },

  // --- Ticket lifecycle -------------------------------------------------------
  {
    id: 'customer-reply',
    group: 'Ticket lifecycle',
    title: 'Customer replies, waiting tickets move on',
    points: [
      'Mira writes back. Both her open tickets were waiting: one on the team, one on her.',
      'Her message goes into each ticket’s activity and both go back to In progress.',
      'The chat history says so, and the assignee gets a notification.',
    ],
    run: (sim) => {
      sim.customerReplies('mira', 'Any update on the address change? I’m travelling from Friday.');
      sim.showTickets('All open', 'TKT-1039');
    },
  },
  {
    id: 'auto-solve',
    group: 'Ticket lifecycle',
    title: 'Auto-solve and auto-close, three days later',
    points: [
      'A ticket waiting on the customer shows when it will solve itself.',
      'Three days on with no reply from Helena, it solves; the feed says why.',
      'Solved tickets close after four days and become read only.',
    ],
    run: (sim) => { sim.advanceDays(3); sim.showTickets('All tickets', 'TKT-1037'); },
  },
  {
    id: 'no-action',
    group: 'Ticket lifecycle',
    title: 'Archive a ticket',
    points: [
      'Archive from ⋯ on the ticket: solves it without a category.',
      'Left out of reports and exports by default.',
      'Reopening it takes it out of the archive.',
    ],
    run: (sim) => sim.showTickets('All open', 'TKT-1042'),
  },
  {
    id: 'delete',
    group: 'Ticket lifecycle',
    title: 'Deleted tickets and restoring',
    points: [
      'Owners and admins delete mistaken or duplicate tickets from ⋯.',
      'They wait in Deleted for 30 days, read only, then go for good.',
      'Restore puts it back where it was.',
    ],
    run: (sim) => { sim.deleteTicket('TKT-1036'); sim.showTickets('Deleted', 'TKT-1036'); },
  },
  {
    id: 'closed',
    group: 'Ticket lifecycle',
    title: 'Closed tickets are read only',
    points: [
      'Closed four days after solving. Nothing can be edited or commented.',
      'A new request from the customer gets a new ticket.',
    ],
    run: (sim) => sim.showTickets('All tickets', 'TKT-1008'),
  },
  {
    id: 'note',
    group: 'Ticket lifecycle',
    title: 'Note and comments',
    points: [
      'The note holds where things stand now; it’s overwritten, never sent to the customer.',
      'Comments are the back-and-forth. Your own can be edited or deleted.',
    ],
    run: (sim) => sim.showTickets('All open', 'TKT-1039'),
  },
  {
    id: 'notifications',
    group: 'Ticket lifecycle',
    title: 'Notifications',
    points: [
      'Assignees and followers hear about assignments, status changes, customer replies, comments and due dates.',
      'Nobody is told about their own changes. Clicking one opens the ticket.',
    ],
    run: (sim) => {
      sim.customerReplies('mira', 'Any update on the address change? I’m travelling from Friday.');
      sim.showTickets('All open', 'TKT-1039');
      sim.openNotifications();
    },
  },

  // --- Ticket settings --------------------------------------------------------
  {
    id: 'settings-general',
    group: 'Ticket settings',
    title: 'Auto-solve and auto-close timers',
    points: [
      'Team Inbox settings › Tickets › General. Waiting on customer solves after 3 days by default, or Off.',
      'Solved closes after 4 days; it can’t be turned off.',
      'A new number only applies to tickets that start counting afterwards.',
    ],
    run: (sim) => sim.showSettings('tickets-general'),
  },
  {
    id: 'settings-statuses',
    group: 'Ticket settings',
    title: 'Custom statuses',
    points: [
      'Six fixed categories. Custom statuses go under In progress, both Waiting and Solved.',
      'Defaults can be renamed, not turned off. Custom ones carry a description for the team.',
      'Turning one off moves its tickets to the category’s default.',
    ],
    run: (sim) => sim.showSettings('tickets-statuses'),
  },
  {
    id: 'settings-categories',
    group: 'Ticket settings',
    title: 'Categories, up to three levels',
    points: [
      'Each branch can stop at one, two or three levels.',
      'Rename and every ticket shows the new name. Turned off: can’t be picked, tickets keep it.',
      'Each row shows how many tickets use it.',
    ],
    run: (sim) => sim.showSettings('tickets-categories'),
  },
  {
    id: 'settings-fields',
    group: 'Ticket settings',
    title: 'Fields, tags and required fields',
    points: [
      'Built-in attributes and custom fields in one table, with Required to create and Required to solve.',
      'Custom fields: text, number, date, drop-down, multi-select, yes / no.',
      'Ticket tags are separate from contact tags; operators only pick from this list.',
    ],
    run: (sim) => sim.showSettings('tickets-fields'),
  },
  {
    id: 'required-create',
    group: 'Ticket settings',
    title: 'Required to create',
    points: [
      'Category and Order number are required to create.',
      'The card marks them with * and won’t create until they’re filled in.',
    ],
    run: (sim) => {
      sim.configure((c) => ({ ...c, requiredToCreate: ['Category', 'Order number'] }));
      sim.showConversation('helena');
      sim.createTicket('helena', 'h0');
    },
  },
  {
    id: 'required-solve',
    group: 'Ticket settings',
    title: 'Required to solve',
    points: [
      'Order number is required to solve. Ananya’s ticket doesn’t have one yet.',
      'Solving the chat leaves that ticket open and says why.',
      'On the ticket page the field is marked *, and choosing Solved points to what’s missing.',
    ],
    run: (sim) => {
      sim.configure((c) => ({ ...c, requiredToSolve: ['Order number'] }));
      sim.showConversation('ananya');
      sim.solveConversation('ananya');
    },
  },
];
