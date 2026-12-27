import { useEffect, useRef } from 'react';
import { cn } from '../../../lib/utils';

// Magic UI — Number Ticker pattern (MIT), implemented without framer-motion (~50 kB gz saved).
interface NumberTickerProps {
  value: number;
  suffix?: string;
  prefix?: string;
  className?: string;
  reducedMotion?: boolean;
}

export function NumberTicker({
  value,
  suffix = '',
  prefix = '',
  className,
  reducedMotion = false,
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reducedMotion) {
      node.textContent = `${prefix}${value}${suffix}`;
      return;
    }

    const durationMs = 620;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = `${prefix}${Math.round(value * eased)}${suffix}`;
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefix, suffix, reducedMotion]);

  return (
    <span ref={ref} className={cn('font-display tabular-nums', className)}>
      {prefix}
      {reducedMotion ? value : 0}
      {suffix}
    </span>
  );
}
