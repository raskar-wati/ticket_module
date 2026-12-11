import { CircleCheck, Info, X } from 'lucide-react';
import { toast } from 'sonner';

// Harmony "Toast Message" (State=success and State=Info): white card, 20px
// icon, 14px medium text, dismiss X, and a bar along the bottom that runs down
// while the toast is shown. Rendered through sonner, which places it top right.
// Sizes are in px: this project's root font is 14px, so rem sizes would shrink.

const DURATION = 6000;

type Variant = 'success' | 'info';
type Action = { label: string; onClick: () => void };

const BAR: Record<Variant, string> = {
  success: 'var(--wati-surface-primary-default,#23a455)',
  info: '#505451',
};

function HarmonyToast({ id, variant, message, action }: { id: string | number; variant: Variant; message: string; action?: Action }) {
  return (
    <div className="relative flex h-[64px] w-[400px] items-center gap-[12px] overflow-hidden rounded-[4px] border border-[var(--wati-surface-subtle,#f6f7f6)] bg-white p-[12px] shadow-[0_20px_25px_-5px_rgba(27,29,28,0.1),0_8px_10px_-6px_rgba(27,29,28,0.1)]">
      {variant === 'success'
        ? <CircleCheck className="size-[20px] shrink-0 fill-[var(--wati-surface-primary-default,#23a455)] text-white" />
        : <Info className="size-[20px] shrink-0 fill-[#505451] text-white" />}
      <p className="flex-1 min-w-0 line-clamp-2 text-[14px] leading-[20px] font-medium text-[#353735]">{message}</p>
      {action && (
        <button
          type="button"
          onClick={() => { action.onClick(); toast.dismiss(id); }}
          className="shrink-0 text-[14px] leading-[20px] font-medium text-[var(--wati-surface-primary-default,#23a455)] hover:underline"
        >
          {action.label}
        </button>
      )}
      <button type="button" onClick={() => toast.dismiss(id)} aria-label="Dismiss" className="shrink-0 text-[#505451] hover:text-[#1b1d1c]">
        <X className="size-[16px]" />
      </button>
      {/* Time left */}
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-[4px] w-full origin-left rounded-bl-[4px]"
        style={{ background: BAR[variant], animation: `harmony-toast-timer ${DURATION}ms linear forwards` }}
      />
      <style>{'@keyframes harmony-toast-timer { from { transform: scaleX(1); } to { transform: scaleX(0); } }'}</style>
    </div>
  );
}

function show(variant: Variant, message: string, action?: Action) {
  toast.custom((id) => <HarmonyToast id={id} variant={variant} message={message} action={action} />, { duration: DURATION, unstyled: true });
}

/** A success toast in the Harmony style, with an optional action. */
export const showSuccessToast = (message: string, action?: Action) => show('success', message, action);
/** An info toast in the Harmony style, with an optional action (e.g. Undo). */
export const showInfoToast = (message: string, action?: Action) => show('info', message, action);
