import { Moon, Sun } from 'lucide-react';
import { cn } from '../../../lib/utils';

// Animate UI — Toggle pattern (MIT), lightweight CSS without framer-motion.
interface ThemeToggleProps {
  isNight: boolean;
  onToggle: () => void;
  reducedMotion?: boolean;
  className?: string;
}

export function ThemeToggle({
  isNight,
  onToggle,
  reducedMotion = false,
  className,
}: ThemeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isNight ? 'Switch to day mode' : 'Switch to night mode'}
      aria-pressed={isNight}
      className={cn(
        'relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border sm:h-10 sm:w-10',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
        !reducedMotion && 'transition-transform duration-150 hover:scale-105 active:scale-95',
        isNight
          ? 'border-[#C9D6F2]/28 bg-[#0C1426] text-[#E5EEFF] hover:border-[#2447D8] hover:text-white'
          : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D] hover:border-[#2447D8] hover:text-[#2447D8]',
        className
      )}
    >
      {isNight ? <Moon className="h-4 w-4" aria-hidden="true" /> : <Sun className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
}
