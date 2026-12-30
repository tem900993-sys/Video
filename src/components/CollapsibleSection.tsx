import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  badge?: string | number;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  subtitle,
  icon,
  defaultOpen = true,
  badge,
  headerExtra,
  children,
  className = '',
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition-colors ${className}`}
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[var(--bg-surface)]/70">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex flex-1 min-w-0 items-center justify-between gap-2 text-right cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            {icon && <span className="shrink-0 text-[var(--gold)]">{icon}</span>}
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                  {title}
                </span>
                {badge !== undefined && badge !== '' && (
                  <span className="shrink-0 rounded bg-[var(--gold-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--gold)] tabular-nums">
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && (
                <span className="text-[10px] text-[var(--text-muted)] truncate">
                  {subtitle}
                </span>
              )}
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
              open ? 'rotate-180 text-[var(--gold)]' : ''
            }`}
          />
        </button>
        {headerExtra && <div className="shrink-0 flex items-center gap-1.5">{headerExtra}</div>}
      </div>

      {open && (
        <div className="border-t border-[var(--border-subtle)] p-3.5 flex flex-col gap-3">
          {children}
        </div>
      )}
    </div>
  );
};
