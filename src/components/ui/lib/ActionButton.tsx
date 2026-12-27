import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../../lib/utils';

// Kokonut UI (free MIT) — Micro-animated action button primitive (pure CSS GPU transform).
interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'dark' | 'ghost' | 'fault';
  children: ReactNode;
  reducedMotion?: boolean;
}

export function ActionButton({
  variant = 'primary',
  className,
  children,
  reducedMotion = false,
  ...props
}: ActionButtonProps) {
  const styles = {
    primary:
      'border-[#2447D8] bg-[#2447D8] text-white hover:bg-[#1C38B2] shadow-[0_6px_18px_rgba(36,71,216,0.24)]',
    dark:
      'border-[#14213D] bg-[#14213D] text-white hover:border-[#2447D8] hover:bg-[#2447D8]',
    ghost:
      'border-[#C9D6F2] bg-white/85 text-[#14213D] hover:border-[#2447D8] hover:text-[#2447D8]',
    fault:
      'border-[#E8457C] bg-[#E8457C]/10 text-[#14213D] hover:bg-[#E8457C] hover:text-white',
  }[variant];

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2',
        !reducedMotion && 'transition-transform duration-150 hover:-translate-y-px active:scale-[0.97]',
        styles,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
