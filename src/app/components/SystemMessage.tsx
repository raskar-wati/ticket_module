import type { ReactNode } from 'react';

// A system message in the conversation thread, in the platform's existing
// style: centred grey text, the time in a lighter grey, and a hairline on
// either side running to the edges of the thread.

export function SystemMessage({
  children, at, icon, afterText, trailing, onClick, title, expanded,
}: {
  children: ReactNode;
  at?: string;
  /** Shown before the text, e.g. the Astra mark for events the AI caused. */
  icon?: ReactNode;
  /** Shown right after the text, before the time, e.g. a warning icon. */
  afterText?: ReactNode;
  /** Shown after the time, e.g. a chevron when the message opens. */
  trailing?: ReactNode;
  onClick?: () => void;
  title?: string;
  expanded?: boolean;
}) {
  // Always one line: long text ends in "…" and the full text shows on hover.
  const hover = title ?? (typeof children === 'string' ? `${children}${at ? ` · ${at}` : ''}` : undefined);
  const body = (
    <>
      {icon && <span className="shrink-0 self-center">{icon}</span>}
      <span className="min-w-0 truncate whitespace-nowrap text-xs text-[#505451]">{children}</span>
      {afterText && <span className="shrink-0 self-center">{afterText}</span>}
      {at && <span className="shrink-0 text-[11px] leading-[18px] text-[#848a86] tabular-nums">{at}</span>}
      {trailing && <span className="shrink-0 self-center">{trailing}</span>}
    </>
  );
  const content = 'flex items-center gap-[8px] min-w-0 max-w-[75%] text-center';

  return (
    <div className="flex items-center gap-[16px]">
      <span className="h-px flex-1 min-w-[24px] bg-[#e7e9e8]" />
      {onClick ? (
        <button type="button" onClick={onClick} title={hover} aria-expanded={expanded} className={`${content} cursor-pointer rounded-[4px] hover:bg-[#f6f7f6] px-[4px] -mx-[4px]`}>
          {body}
        </button>
      ) : (
        <p title={hover} className={content}>{body}</p>
      )}
      <span className="h-px flex-1 min-w-[24px] bg-[#e7e9e8]" />
    </div>
  );
}

export default SystemMessage;
