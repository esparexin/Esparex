import React from 'react';
import { ArrowRight, Clock } from '@esparex/ui';

interface StatTileProps {
  label: string;
  value: number | string;
  unit: string;
  subtext?: string;
  expiry?: string | null;
  onClick?: () => void;
  ariaLabel: string;
}

export const StatTile: React.FC<StatTileProps> = ({
  label,
  value,
  unit,
  subtext,
  expiry,
  onClick,
  ariaLabel,
}) => {
  const isClickable = Boolean(onClick);

  return (
    <div
      role={isClickable ? 'button' : 'region'}
      tabIndex={isClickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        isClickable && onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      aria-label={ariaLabel}
      className={`group relative flex flex-col justify-between p-3.5 sm:p-4 rounded-xl border border-border bg-card text-left transition-all ${
        isClickable
          ? 'hover:border-primary/40 hover:bg-muted/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
          : 'cursor-default select-none'
      }`}
    >
      <div className="flex items-center justify-between gap-2 w-full mb-1.5">
        <span className="text-small sm:text-body font-semibold text-foreground truncate">{label}</span>
        {isClickable && (
          <ArrowRight className="hidden sm:block size-[theme(spacing[3.5])] text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
        )}
      </div>

      <div className="flex flex-col gap-1 w-full mt-auto">
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span className="text-body-lg sm:text-h3 font-bold text-foreground tracking-tight tabular-nums">{value}</span>
          <span className="text-caption font-medium text-muted-foreground">{` ${unit}`}</span>
        </div>
        {subtext && (
          <p className="text-tiny font-medium text-muted-foreground truncate">
            {subtext}
          </p>
        )}
        {expiry && (
          <span className="inline-flex items-center gap-1 text-tiny text-foreground-secondary font-medium mt-0.5 truncate">
            <Clock className="w-3 h-3 shrink-0" />
            Expires {expiry}
          </span>
        )}
      </div>
    </div>
  );
};
