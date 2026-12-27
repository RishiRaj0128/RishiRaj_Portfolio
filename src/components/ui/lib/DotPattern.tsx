import { cn } from '../../../lib/utils';

// Magic UI — Dot Pattern background effect (MIT), subtle architectural grid.
interface DotPatternProps {
  className?: string;
  isNight?: boolean;
}

export function DotPattern({ className, isNight = false }: DotPatternProps) {
  const dotColor = isNight ? 'rgba(201, 214, 242, 0.14)' : 'rgba(20, 33, 61, 0.08)';
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none fixed inset-0 z-0', className)}
      style={{
        backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`,
        backgroundSize: '28px 28px',
        maskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, black 15%, transparent 90%)',
        WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, black 15%, transparent 90%)',
      }}
    />
  );
}
