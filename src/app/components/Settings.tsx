import React from 'react';
import { Building2, Settings as SettingsIcon, Tags, Upload, Trash2, Users, FileText } from 'lucide-react';
import Frame18 from '../imports/Frame1984077723';
import { TICKET_SETTINGS_SECTIONS, TicketSettings, TicketSettingsSection } from './TicketSettings';
import type { Ticket } from '../data/tickets';

interface SettingsProps {
  onClose?: () => void;
  section: SettingsSection;
  onSectionChange: (s: SettingsSection) => void;
  /** For ticket settings: renames carry through to tickets, and rows show how many use each value. */
  tickets: Ticket[];
  setTickets: React.Dispatch<React.SetStateAction<Ticket[]>>;
}

export type SettingsSection =
  | TicketSettingsSection
  | 'business-profile'
  | 'general'
  | 'tags-attributes'
  | 'import-export'
  | 'message-deletion'
  | 'team-inbox-settings'
  | 'attribute-settings';

export function Settings({ section: activeSection, onSectionChange: setActiveSection, tickets, setTickets }: SettingsProps) {
  const isTickets = activeSection.startsWith('tickets-');

  const sidebarItems = [
    { id: 'business-profile', label: 'Business Profile', icon: Building2 },
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'tags-attributes', label: 'Tags and Attributes', icon: Tags },
    { id: 'import-export', label: 'Import/Export chats', icon: Upload },
    { id: 'message-deletion', label: 'Message Deletion', icon: Trash2 },
    { id: 'team-inbox-settings', label: 'Team Inbox Settings', icon: Users },
    { id: 'attribute-settings', label: 'Attribute Settings', icon: FileText },
  ];

  return (
    <div className="flex h-full bg-white">
      {/* Left Sidebar */}
      <div className="w-64 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">Settings</h2>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id as SettingsSection)}
                className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                  isActive
                    ? 'bg-green-50 text-green-700 border-r-2 border-green-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium">{item.label}</span>
              </button>
            );
          })}
          {/* Settings › Tickets (PRD R1.5, R1.9, R5.1, R9) */}
          <p className="px-4 pt-4 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-gray-400">Tickets</p>
          {TICKET_SETTINGS_SECTIONS.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center px-4 py-2 pl-11 text-left transition-colors ${
                activeSection === item.id ? 'bg-green-50 text-green-700 border-r-2 border-green-700' : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {isTickets && (
        <div className="flex-1 overflow-y-auto bg-white">
          <TicketSettings section={activeSection as TicketSettingsSection} tickets={tickets} setTickets={setTickets} />
        </div>
      )}

      {/* Main Content Area */}
      {!isTickets && <div className="w-[640px] overflow-y-auto bg-white">
        {activeSection === 'team-inbox-settings' && (
          <div className="p-6">
            <Frame18 />
          </div>
        )}

        {/* Other sections placeholder */}
        {activeSection !== 'team-inbox-settings' && (
          <div className="p-6">
            <h1 className="text-xl font-semibold text-gray-900 mb-4">
              {sidebarItems.find(item => item.id === activeSection)?.label}
            </h1>
            <div className="text-center text-gray-500 py-12">
              This section is under development
            </div>
          </div>
        )}
      </div>}
    </div>
  );
}