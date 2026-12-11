import { AlertTriangle } from 'lucide-react';
import { AstraLogo } from './AstraLogo';
import { AI_AGENTS, AiConversation } from '../lib/aiInbox';

// One subtle grey line peeking out from behind the reply box's top edge (R1.1). It shows only while the AI is
// handling or has just handed over; a taken-over or closed conversation has
// no strip at all.

export function AiStatusStrip({
  conversation, agentDisabled, onTakeOver,
}: {
  conversation: AiConversation;
  agentDisabled: boolean;
  onTakeOver: () => void;
}) {
  const { aiState, assignee, handoff } = conversation;

  // Failed actions are repeated here, where the teammate is looking, and
  // jump to their line in the timeline (R2.6).
  const latest = [...conversation.sessions].reverse()[0];
  const failedActions = latest?.actions.filter((a) => a.status === 'failed') ?? [];
  const failedLink = failedActions.length > 0 && (
    <button
      type="button"
      onClick={() => {
        window.dispatchEvent(new CustomEvent('ai-activity-open', { detail: latest!.id }));
        setTimeout(() => document.getElementById(`ai-activity-${latest!.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      }}
      className="shrink-0 inline-flex items-center gap-[4px] font-medium text-[#c27803] hover:underline"
    >
      <AlertTriangle className="size-[14px] text-[#c27803]" />
      {failedActions.length} action{failedActions.length === 1 ? '' : 's'} failed
    </button>
  );

  if (aiState === 'handling' && assignee.kind === 'ai') {
    const agent = AI_AGENTS[assignee.agentId].name;
    return (
      <div className="flex items-center gap-[8px] text-[12px] leading-[16px] text-[#6a6f6c]">
        <AstraLogo className="size-[13px] shrink-0" variant="brand" />
        {agentDisabled ? (
          <p className="flex-1 min-w-0 truncate">
            <span className="font-medium text-[#353735]">{agent} is turned off and isn’t replying.</span>
          </p>
        ) : (
          <>
            <p className="flex-1 min-w-0 truncate">
              <span className="font-medium text-[#353735]">{agent} is handling this conversation.</span>
            </p>
            {failedLink}
            <button type="button" onClick={onTakeOver} className="shrink-0 font-medium text-[#1b74e3] hover:underline">
              Take over
            </button>
          </>
        )}
      </div>
    );
  }

  if (aiState === 'handedOver' && handoff) {
    const agentId = latest?.agentId;
    const agent = agentId ? AI_AGENTS[agentId].name : 'The agent';
    return (
      <div className="flex items-center gap-[8px] text-[12px] leading-[16px] text-[#6a6f6c]">
        <AstraLogo className="size-[13px] shrink-0" variant="brand" />
        <p className="flex-1 min-w-0 truncate">
          <span className="font-medium text-[#353735]">{agent} handed this conversation to {handoff.to}.</span>
        </p>
        {failedLink}
      </div>
    );
  }

  return null;
}

export default AiStatusStrip;
