import { type ReactNode } from 'react';
import { cn } from '../../../lib/utils';

// Cult UI — Floating Control Dock pattern (MIT), pure GPU CSS hover magnification.
interface FloatingDockProps {
  children: ReactNode;
  className?: string;
  isNight?: boolean;
  ariaLabel?: string;
}

export function FloatingDock({
  children,
  className,
  isNight = false,
  ariaLabel = 'Rack control dock',
}: FloatingDockProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full items-center gap-0.5 rounded-2xl border p-1 shadow-[0_16px_44px_rgba(20,33,61,0.14)] backdrop-blur-xl sm:gap-1.5 sm:px-2 sm:py-1.5',
        isNight
          ? 'border-[#C9D6F2]/24 bg-[#14213D]/92 text-[#F3F6FB]'
          : 'border-[#C9D6F2] bg-white/92 text-[#14213D]',
        className
      )}
    >
      {children}
    </nav>
  );
}

interface DockButtonProps {
  label: string;
  tooltip?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  children: ReactNode;
  reducedMotion?: boolean;
  isNight?: boolean;
  className?: string;
  dataSoundToggle?: boolean;
}

export function DockButton({
  label,
  tooltip,
  active = false,
  disabled = false,
  onClick,
  onFocus,
  onBlur,
  children,
  reducedMotion = false,
  isNight = false,
  className,
  dataSoundToggle = false,
}: DockButtonProps) {
  return (
    <div className="group relative flex shrink-0 flex-col items-center">
      {tooltip && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute -top-9 hidden rounded-lg border px-2 py-1 text-[11px] font-semibold whitespace-nowrap opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 sm:block',
            isNight
              ? 'border-[#C9D6F2]/25 bg-[#0C1426] text-[#F3F6FB]'
              : 'border-[#C9D6F2] bg-[#14213D] text-white'
          )}
        >
          {tooltip}
        </span>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        onFocus={onFocus}
        onBlur={onBlur}
        aria-label={label}
        aria-pressed={active || undefined}
        data-sound-toggle={dataSoundToggle ? 'true' : undefined}
        className={cn(
          'flex h-8 min-w-[2rem] items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-semibold sm:h-10 sm:px-3 sm:text-xs',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
          !reducedMotion && 'transition-transform duration-150 hover:-translate-y-0.5 hover:scale-105',
          active
            ? 'bg-[#2447D8] text-white shadow-[0_6px_16px_rgba(36,71,216,0.34)]'
            : isNight
              ? 'text-[#E5EEFF] hover:bg-white/15 hover:text-white'
              : 'text-[#14213D] hover:bg-[#C9D6F2]/45 hover:text-[#14213D]',
          disabled && 'cursor-not-allowed opacity-40',
          className
        )}
      >
        {children}
      </button>
    </div>
  );
}
