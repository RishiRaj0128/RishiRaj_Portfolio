import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  Link2,
  Power,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../../../lib/soundEngine';
import { cn } from '../../../lib/utils';

type RoutePath = 'idle' | 'redis' | 'db';

interface UrlShortenerDemoProps {
  isNight: boolean;
  reducedMotion: boolean;
  onStatusChange?: (phase: 'idle' | 'fault' | 'recovered') => void;
}

export function UrlShortenerDemo({
  isNight,
  reducedMotion,
  onStatusChange,
}: UrlShortenerDemoProps) {
  const [redisOn, setRedisOn] = useState(true);
  const [route, setRoute] = useState<RoutePath>('idle');
  const [openedOnce, setOpenedOnce] = useState(false);
  const [openedAfterOff, setOpenedAfterOff] = useState(false);
  const [showTech, setShowTech] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const activeStep: 1 | 2 | 3 = !openedOnce ? 1 : redisOn ? 2 : 3;

  const pushLog = (line: string) => setLogs((prev) => [...prev.slice(-4), line]);

  const handleOpenLink = () => {
    setOpenedOnce(true);
    if (redisOn) {
      setRoute('redis');
      soundEngine.playClick(520);
      onStatusChange?.('idle');
      pushLog('GET /short -> read from Redis cache (fast path).');
    } else {
      setRoute('db');
      setOpenedAfterOff(true);
      soundEngine.playRecover();
      onStatusChange?.('recovered');
      pushLog('GET /short -> circuit breaker bypassed Redis; read from PostgreSQL.');
    }
  };

  const handleToggleRedis = () => {
    const next = !redisOn;
    setRedisOn(next);
    setRoute('idle');
    if (!next) {
      soundEngine.playFault();
      onStatusChange?.('fault');
      pushLog('Redis switched off. Next request will fall back to PostgreSQL.');
    } else {
      soundEngine.playRecover();
      onStatusChange?.('recovered');
      pushLog('Redis back online. Fast memory ready again.');
    }
  };

  const handleReset = () => {
    setRedisOn(true);
    setRoute('idle');
    setOpenedOnce(false);
    setOpenedAfterOff(false);
    setLogs([]);
    onStatusChange?.('idle');
  };

  const message =
    route === 'redis'
      ? 'Link opened from Redis (fast memory).'
      : route === 'db'
        ? 'The link still works because it was read from the database.'
        : !redisOn
          ? 'Redis is off. Press "Open short link" to see the backup path.'
          : 'Press "Open short link" to follow the request.';

  const STEPS = [
    { num: 1, label: 'Open a short link' },
    { num: 2, label: 'Switch Redis off' },
    { num: 3, label: 'Open it again' },
  ] as const;

  return (
    <section
      id="url-shortener-demo-section"
      tabIndex={-1}
      aria-label="What if the fast memory stops working? Simulation"
      className="mt-5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={cn(
            'rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase',
            isNight
              ? 'border-[#C9D6F2]/25 bg-[#0C1426] text-[#E5EEFF]'
              : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D]/78'
          )}
        >
          Simulation
        </span>
        <span
          aria-live="polite"
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
            !redisOn && route === 'db'
              ? 'border-[#2447D8] bg-[#2447D8] text-white'
              : !redisOn
                ? isNight
                  ? 'border-[#E8457C]/70 bg-[#E8457C]/20 text-white'
                  : 'border-[#E8457C]/55 bg-[#E8457C]/10 text-[#14213D]'
                : isNight
                  ? 'border-[#5C85FF]/60 bg-[#0C1426] text-[#9EB7FF]'
                  : 'border-[#2447D8]/40 bg-[#EDF2FA] text-[#2447D8]'
          )}
        >
          {!redisOn && route === 'db' ? (
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          ) : (
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                !redisOn ? 'bg-[#E8457C]' : 'bg-[#2447D8]'
              )}
              aria-hidden="true"
            />
          )}
          <span>{!redisOn && route === 'db' ? 'Backup active' : !redisOn ? 'Redis off' : 'Redis on'}</span>
        </span>
      </div>

      <h3 className="font-display mt-2 text-lg font-bold tracking-tight">
        What if the fast memory stops working?
      </h3>

      {/* Plain-English definitions */}
      <p className={cn('mt-1 text-xs leading-relaxed', isNight ? 'text-[#C9D6F2]/75' : 'text-[#14213D]/72')}>
        <strong>Redis</strong>: fast temporary memory · <strong>Database</strong>: permanent storage.
      </p>

      {/* 3 numbered steps */}
      <ol aria-label="Demo steps" className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {STEPS.map((step) => {
          const isCurrent = activeStep === step.num;
          const isDone = activeStep > step.num || (step.num === 3 && openedAfterOff);
          return (
            <li
              key={step.num}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-semibold leading-snug',
                isCurrent
                  ? 'border-[#2447D8] bg-[#2447D8] text-white'
                  : isDone
                    ? isNight
                      ? 'border-[#5C85FF]/40 bg-[#14213D] text-[#9EB7FF]'
                      : 'border-[#2447D8]/35 bg-[#EDF2FA] text-[#2447D8]'
                    : isNight
                      ? 'border-[#C9D6F2]/18 bg-[#0C1426]/65 text-[#C9D6F2]/65'
                      : 'border-[#C9D6F2] bg-white text-[#14213D]/60'
              )}
            >
              <span
                className={cn(
                  'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                  isCurrent
                    ? 'bg-white text-[#2447D8]'
                    : isDone
                      ? 'bg-[#2447D8] text-white'
                      : isNight
                        ? 'bg-white/10 text-[#C9D6F2]'
                        : 'bg-[#F3F6FB] text-[#14213D]/65'
                )}
              >
                {isDone ? <Check className="h-3 w-3" aria-hidden="true" /> : step.num}
              </span>
              <span>{step.label}</span>
            </li>
          );
        })}
      </ol>

      {/* Simple visual route */}
      <div
        className={cn(
          'mt-3 space-y-2 rounded-xl border p-3',
          isNight ? 'border-[#C9D6F2]/20 bg-[#0C1426]/90' : 'border-[#C9D6F2] bg-[#F3F6FB]'
        )}
      >
        <div
          className={cn(
            'flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold',
            !reducedMotion && 'transition-colors',
            !redisOn
              ? isNight
                ? 'border-[#E8457C]/50 bg-[#E8457C]/15 text-[#FFD0E0]'
                : 'border-[#E8457C]/45 bg-[#E8457C]/10 text-[#14213D]'
              : route === 'redis'
                ? 'border-[#2447D8] bg-[#2447D8] text-white'
                : isNight
                  ? 'border-[#C9D6F2]/20 bg-[#14213D] text-[#E5EEFF]'
                  : 'border-[#C9D6F2] bg-white text-[#14213D]'
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Redis (fast memory)
          </span>
          <span className="text-[10px] font-bold uppercase">
            {!redisOn ? 'Off' : route === 'redis' ? 'Served' : 'Ready'}
          </span>
        </div>

        <div
          className={cn(
            'flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold',
            !reducedMotion && 'transition-colors',
            route === 'db'
              ? 'border-[#2447D8] bg-[#2447D8] text-white'
              : isNight
                ? 'border-[#C9D6F2]/20 bg-[#14213D] text-[#E5EEFF]'
                : 'border-[#C9D6F2] bg-white text-[#14213D]'
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Database (permanent storage)
          </span>
          <span className="text-[10px] font-bold uppercase">
            {route === 'db' ? (
              <span className="inline-flex items-center gap-1">
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                Served
              </span>
            ) : (
              'Backup'
            )}
          </span>
        </div>
      </div>

      {/* Result message */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          'mt-3 rounded-xl border px-3 py-2.5 text-sm font-medium',
          route === 'db' || route === 'redis'
            ? isNight
              ? 'border-[#5C85FF]/55 bg-[#162547] text-white'
              : 'border-[#2447D8]/45 bg-[#EDF2FA] text-[#14213D]'
            : isNight
              ? 'border-[#C9D6F2]/18 bg-[#0C1426] text-[#E5EEFF]'
              : 'border-[#C9D6F2] bg-white text-[#14213D]'
        )}
      >
        {message}
      </div>

      {/* Controls */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleOpenLink}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#2447D8] bg-[#2447D8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1C38B2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Open short link</span>
        </button>

        <button
          type="button"
          aria-pressed={!redisOn}
          onClick={handleToggleRedis}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
            redisOn
              ? 'border-[#14213D] bg-[#14213D] text-white hover:border-[#E8457C] hover:bg-[#E8457C]'
              : isNight
                ? 'border-[#5C85FF] bg-[#14213D] text-[#9EB7FF] hover:bg-[#2447D8] hover:text-white'
                : 'border-[#2447D8] bg-white text-[#2447D8] hover:bg-[#2447D8] hover:text-white'
          )}
        >
          <Power className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{redisOn ? 'Switch Redis off' : 'Switch Redis on'}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className={cn(
            'inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
            isNight
              ? 'border-[#C9D6F2]/24 bg-[#0C1426] text-[#F3F6FB] hover:border-[#5C85FF]'
              : 'border-[#C9D6F2] bg-white text-[#14213D] hover:border-[#2447D8]'
          )}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <p className={cn('mt-3 text-xs font-semibold', isNight ? 'text-[#9EB7FF]' : 'text-[#2447D8]')}>
        Visitors still reach their destination even when fast memory stops.
      </p>

      {/* Collapsible How it works */}
      <div className="mt-3">
        <button
          type="button"
          aria-expanded={showTech}
          onClick={() => setShowTech((p) => !p)}
          className={cn(
            'inline-flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
            isNight
              ? 'border-[#C9D6F2]/20 bg-[#0C1426]/80 text-[#DCE6F8] hover:border-[#5C85FF]'
              : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D] hover:border-[#2447D8]'
          )}
        >
          <span>How it works</span>
          {showTech ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {showTech && (
          <div className="mt-2 overflow-hidden rounded-xl border border-[#14213D] bg-[#14213D] font-mono text-xs text-[#F3F6FB]">
            <div className="border-b border-white/12 px-3 py-2 font-sans text-xs leading-relaxed text-[#C9D6F2]">
              A <strong className="text-white">circuit breaker</strong> bypasses Redis when it fails so redirects fall back to PostgreSQL. Click events publish asynchronously via Redis Streams.
            </div>
            <ol className="space-y-1.5 p-3" role="log" aria-live="polite">
              {logs.length === 0 ? (
                <li className="text-[#C9D6F2]/75">$ ready — actions above will appear here.</li>
              ) : (
                logs.map((line, i) => <li key={i} className="break-words text-[#F3F6FB]/92">{line}</li>)
              )}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
