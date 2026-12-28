import { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  RotateCcw,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { soundEngine } from '../../../lib/soundEngine';
import { cn } from '../../../lib/utils';

type SeatStatus = 'available' | 'held' | 'booked';

interface LogEntry {
  kind: 'hold' | 'protected' | 'booked';
  text: string;
}

const ROWS = ['A', 'B', 'C'] as const;
const COLS = [1, 2, 3, 4] as const;
const ALL_SEATS = ROWS.flatMap((row) => COLS.map((col) => `${row}${col}`));

interface CineBookDemoProps {
  isNight: boolean;
  reducedMotion: boolean;
  onStatusChange?: (phase: 'idle' | 'fault' | 'recovered') => void;
}

export function CineBookDemo({
  isNight,
  reducedMotion,
  onStatusChange,
}: CineBookDemoProps) {
  const [heldSeat, setHeldSeat] = useState<string | null>(null);
  const [otherTried, setOtherTried] = useState(false);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);
  const [headlineMsg, setHeadlineMsg] = useState<string>(
    'Tap any open seat to hold it for You.'
  );
  const [showTech, setShowTech] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const seatRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Which of the 3 numbered steps is highlighted right now
  const activeStep: 1 | 2 | 3 = !heldSeat ? 1 : !otherTried ? 2 : 3;

  const getStatus = (seat: string): SeatStatus => {
    if (bookedSeats.includes(seat)) return 'booked';
    if (heldSeat === seat) return 'held';
    return 'available';
  };

  const handleSelectSeat = (seat: string) => {
    const status = getStatus(seat);
    if (status === 'booked') {
      setHeadlineMsg(`Seat ${seat} is booked. Nobody else can take it now.`);
      soundEngine.playClick(340);
      setLogs((prev) => [
        ...prev.slice(-4),
        { kind: 'protected', text: `Another person tried booked seat ${seat} — prevented.` },
      ]);
      return;
    }

    if (heldSeat === seat) {
      setHeldSeat(null);
      setOtherTried(false);
      setHeadlineMsg(`Released seat ${seat}. Pick any open seat to try again.`);
      onStatusChange?.('idle');
      setLogs((prev) => [
        ...prev.slice(-4),
        { kind: 'hold', text: `You released the lock on seat ${seat}.` },
      ]);
      return;
    }

    setHeldSeat(seat);
    setOtherTried(false);
    soundEngine.playClick(480);
    // Stay healthy blue (never coral/Fault — holding a seat is normal protection)
    onStatusChange?.('idle');
    setHeadlineMsg(`You are holding seat ${seat}. Now let another person try it.`);
    setLogs((prev) => [
      ...prev.slice(-4),
      {
        kind: 'hold',
        text: heldSeat
          ? `Released ${heldSeat}; You acquired a pessimistic row lock on seat ${seat}.`
          : `You acquired a pessimistic row lock on seat ${seat} (SELECT ... FOR UPDATE).`,
      },
    ]);
  };

  const handleSecondPerson = () => {
    if (!heldSeat) return;
    setOtherTried(true);
    soundEngine.playClick(360);
    // Blocked seat means the system is WORKING — use Protected (blue), never Fault (coral)!
    onStatusChange?.('recovered');
    setHeadlineMsg("Blocked: you're holding this seat.");
    setLogs((prev) => [
      ...prev.slice(-4),
      {
        kind: 'protected',
        text: `Another person tried seat ${heldSeat} and was blocked because You hold the row lock.`,
      },
    ]);
  };

  const handleConfirmBooking = () => {
    if (!heldSeat) return;
    const seat = heldSeat;
    setBookedSeats((prev) => (prev.includes(seat) ? prev : [...prev, seat]));
    setHeldSeat(null);
    setOtherTried(false);
    soundEngine.playRecover();
    onStatusChange?.('recovered');
    setHeadlineMsg('Booked. Nobody else can take it now.');
    setLogs((prev) => [
      ...prev.slice(-4),
      {
        kind: 'booked',
        text: `You committed seat ${seat}. Row lock released; booking confirmed.`,
      },
    ]);
  };

  const handleReset = () => {
    setHeldSeat(null);
    setOtherTried(false);
    setBookedSeats([]);
    setLogs([]);
    setHeadlineMsg('Tap any open seat to hold it for You.');
    onStatusChange?.('idle');
  };

  const handleGridKeyDown = (event: React.KeyboardEvent, idx: number) => {
    const cols = COLS.length;
    let nextIdx = idx;
    if (event.key === 'ArrowRight') nextIdx = Math.min(ALL_SEATS.length - 1, idx + 1);
    else if (event.key === 'ArrowLeft') nextIdx = Math.max(0, idx - 1);
    else if (event.key === 'ArrowDown') nextIdx = Math.min(ALL_SEATS.length - 1, idx + cols);
    else if (event.key === 'ArrowUp') nextIdx = Math.max(0, idx - cols);
    else return;
    event.preventDefault();
    seatRefs.current[ALL_SEATS[nextIdx]]?.focus();
  };

  const badgeLabel = otherTried
    ? 'Protected'
    : heldSeat
      ? `Holding ${heldSeat}`
      : bookedSeats.length > 0
        ? 'Booked'
        : 'Ready';

  const STEPS = [
    { num: 1, label: 'Pick a seat' },
    { num: 2, label: 'Let a second person try it' },
    { num: 3, label: 'Confirm your booking' },
  ] as const;

  return (
    <section
      id="cinebook-demo-section"
      tabIndex={-1}
      aria-label="Can two people book the same seat? Simulation"
      className="mt-5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
    >
      {/* Header: Simulation + Protected / Ready badge (blue, never coral) */}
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
            otherTried
              ? 'border-[#2447D8] bg-[#2447D8] text-white'
              : heldSeat || bookedSeats.length > 0
                ? isNight
                  ? 'border-[#5C85FF]/60 bg-[#0C1426] text-[#9EB7FF]'
                  : 'border-[#2447D8]/45 bg-[#EDF2FA] text-[#2447D8]'
                : isNight
                  ? 'border-[#C9D6F2]/25 bg-[#0C1426] text-[#C9D6F2]'
                  : 'border-[#C9D6F2] bg-white text-[#14213D]/70'
          )}
        >
          {otherTried ? (
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          ) : (
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                heldSeat || bookedSeats.length > 0 ? 'bg-[#2447D8]' : 'bg-[#C9D6F2]'
              )}
              aria-hidden="true"
            />
          )}
          <span>{badgeLabel}</span>
        </span>
      </div>

      {/* Plain-English Title */}
      <h3 className="font-display mt-2 text-lg font-bold tracking-tight">
        Can two people book the same seat?
      </h3>

      {/* Three numbered steps — one highlighted at a time */}
      <ol
        aria-label="Demo steps"
        className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3"
      >
        {STEPS.map((step) => {
          const isCurrent = activeStep === step.num;
          const isDone = activeStep > step.num || (step.num === 3 && bookedSeats.length > 0 && !heldSeat);
          return (
            <li
              key={step.num}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-semibold leading-snug transition-colors',
                isCurrent
                  ? 'border-[#2447D8] bg-[#2447D8] text-white shadow-[0_6px_14px_rgba(36,71,216,0.25)]'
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

      {/* Two named avatars: "You" and "Another person" */}
      <div className="mt-3 grid grid-cols-2 gap-2" aria-label="Visitors">
        <div
          className={cn(
            'flex items-center gap-2 rounded-xl border px-2.5 py-2',
            heldSeat || bookedSeats.length > 0
              ? isNight
                ? 'border-[#5C85FF]/70 bg-[#162547] text-white'
                : 'border-[#2447D8] bg-[#EDF2FA] text-[#14213D]'
              : isNight
                ? 'border-[#C9D6F2]/18 bg-[#0C1426]/70 text-[#C9D6F2]'
                : 'border-[#C9D6F2] bg-white text-[#14213D]'
          )}
        >
          <span
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2447D8] text-white"
            aria-hidden="true"
          >
            <User className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold leading-tight">You</div>
            <div
              className={cn(
                'truncate text-[10px]',
                isNight ? 'text-[#C9D6F2]/75' : 'text-[#14213D]/65'
              )}
            >
              {heldSeat ? `Holding ${heldSeat}` : bookedSeats.length > 0 ? `Booked ${bookedSeats[bookedSeats.length - 1]}` : 'Ready'}
            </div>
          </div>
        </div>

        <div
          className={cn(
            'flex items-center gap-2 rounded-xl border px-2.5 py-2',
            otherTried
              ? isNight
                ? 'border-[#5C85FF]/55 bg-[#111E3A] text-white'
                : 'border-[#14213D]/40 bg-[#F3F6FB] text-[#14213D]'
              : isNight
                ? 'border-[#C9D6F2]/18 bg-[#0C1426]/70 text-[#C9D6F2]'
                : 'border-[#C9D6F2] bg-white text-[#14213D]'
          )}
        >
          <span
            className={cn(
              'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white',
              otherTried ? 'bg-[#14213D]' : 'bg-[#64748B]'
            )}
            aria-hidden="true"
          >
            <Users className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold leading-tight">Another person</div>
            <div
              className={cn(
                'truncate text-[10px]',
                isNight ? 'text-[#C9D6F2]/75' : 'text-[#14213D]/65'
              )}
            >
              {otherTried && heldSeat ? `Blocked on ${heldSeat}` : 'Waiting'}
            </div>
          </div>
        </div>
      </div>

      {/* Mini cinema seat grid */}
      <div
        className={cn(
          'mt-3 rounded-xl border p-3',
          isNight
            ? 'border-[#C9D6F2]/20 bg-[#0C1426]/90'
            : 'border-[#C9D6F2] bg-[#F3F6FB]'
        )}
      >
        <div className="mb-3 flex flex-col items-center" aria-hidden="true">
          <div className="h-1.5 w-3/4 rounded-full bg-[#2447D8]/70" />
          <span
            className={cn(
              'mt-1 text-[10px] font-semibold tracking-[0.2em] uppercase',
              isNight ? 'text-[#C9D6F2]/55' : 'text-[#14213D]/55'
            )}
          >
            Screen
          </span>
        </div>

        <div
          role="group"
          aria-label="Cinema seat grid (use arrow keys to move)"
          className="grid grid-cols-4 gap-2"
        >
          {ALL_SEATS.map((seat, idx) => {
            const status = getStatus(seat);
            const isHeld = status === 'held';
            const isBooked = status === 'booked';
            const isProtected = isHeld && otherTried;

            return (
              <button
                key={seat}
                ref={(el) => {
                  seatRefs.current[seat] = el;
                }}
                type="button"
                aria-pressed={isHeld || isBooked}
                aria-label={`Seat ${seat} — ${
                  isBooked
                    ? 'booked'
                    : isProtected
                      ? 'protected, you are holding this seat'
                      : isHeld
                        ? 'held by you'
                        : 'available'
                }`}
                onClick={() => handleSelectSeat(seat)}
                onKeyDown={(e) => handleGridKeyDown(e, idx)}
                className={cn(
                  'flex h-10 items-center justify-center gap-1 rounded-lg border text-xs font-semibold transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
                  !reducedMotion && 'active:scale-95',
                  isProtected
                    ? 'border-[#2447D8] bg-[#2447D8] text-white ring-2 ring-[#7AA2FF]'
                    : isHeld
                      ? 'border-[#2447D8] bg-[#2447D8] text-white shadow-[0_4px_12px_rgba(36,71,216,0.3)]'
                      : isBooked
                        ? isNight
                          ? 'border-[#5C85FF]/50 bg-[#1B2B4F] text-[#9EB7FF]'
                          : 'border-[#14213D] bg-[#14213D] text-white'
                        : isNight
                          ? 'border-[#C9D6F2]/25 bg-[#14213D]/80 text-[#E5EEFF] hover:border-[#5C85FF]'
                          : 'border-[#C9D6F2] bg-white text-[#14213D] hover:border-[#2447D8]'
                )}
              >
                {isBooked ? (
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : isProtected ? (
                  <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : isHeld ? (
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : null}
                <span className="tabular-nums">{seat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Plain-English status message */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          'mt-3 rounded-xl border px-3 py-2.5 text-sm font-medium',
          otherTried
            ? isNight
              ? 'border-[#5C85FF]/65 bg-[#162547] text-white'
              : 'border-[#2447D8]/50 bg-[#EDF2FA] text-[#14213D]'
            : bookedSeats.length > 0 && !heldSeat
              ? isNight
                ? 'border-[#5C85FF]/50 bg-[#12203E] text-[#E5EEFF]'
                : 'border-[#2447D8]/40 bg-[#EDF2FA] text-[#14213D]'
              : isNight
                ? 'border-[#C9D6F2]/18 bg-[#0C1426] text-[#E5EEFF]'
                : 'border-[#C9D6F2] bg-white text-[#14213D]'
        )}
      >
        {headlineMsg}
      </div>

      {/* Action buttons */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!heldSeat}
          onClick={handleSecondPerson}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
            heldSeat
              ? 'border-[#14213D] bg-[#14213D] text-white hover:border-[#2447D8] hover:bg-[#2447D8]'
              : isNight
                ? 'cursor-not-allowed border-[#C9D6F2]/18 bg-[#0C1426]/60 text-[#C9D6F2]/40'
                : 'cursor-not-allowed border-[#C9D6F2] bg-white/60 text-[#14213D]/35'
          )}
        >
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Let another person try</span>
        </button>

        <button
          type="button"
          disabled={!heldSeat}
          onClick={handleConfirmBooking}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
            heldSeat
              ? 'border-[#2447D8] bg-[#2447D8] text-white hover:bg-[#1C38B2]'
              : isNight
                ? 'cursor-not-allowed border-[#C9D6F2]/18 bg-[#0C1426]/60 text-[#C9D6F2]/40'
                : 'cursor-not-allowed border-[#C9D6F2] bg-white/60 text-[#14213D]/35'
          )}
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Confirm booking</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className={cn(
            'inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
            isNight
              ? 'border-[#C9D6F2]/24 bg-[#0C1426] text-[#F3F6FB] hover:border-[#5C85FF]'
              : 'border-[#C9D6F2] bg-white text-[#14213D] hover:border-[#2447D8]'
          )}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {/* Why it matters — single calm sentence */}
      <p
        className={cn(
          'mt-3 text-xs font-semibold',
          isNight ? 'text-[#9EB7FF]' : 'text-[#2447D8]'
        )}
      >
        This stops two people paying for the same seat.
      </p>

      {/* Collapsible "How it works" disclosure hiding technical term & log */}
      <div className="mt-3">
        <button
          type="button"
          aria-expanded={showTech}
          onClick={() => setShowTech((prev) => !prev)}
          className={cn(
            'inline-flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
            isNight
              ? 'border-[#C9D6F2]/20 bg-[#0C1426]/80 text-[#DCE6F8] hover:border-[#5C85FF]'
              : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D] hover:border-[#2447D8]'
          )}
        >
          <span>How it works</span>
          {showTech ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        {showTech && (
          <div
            className={cn(
              'mt-2 overflow-hidden rounded-xl border border-[#14213D] bg-[#14213D] font-mono text-xs text-[#F3F6FB]'
            )}
          >
            <div className="border-b border-white/12 px-3 py-2 font-sans text-xs leading-relaxed text-[#C9D6F2]">
              Uses <strong className="text-white">pessimistic locking</strong>: the database locks the chosen seat row while checkout runs, so a second request waits or gets blocked until the lock is released.
            </div>
            <ol
              className="space-y-2 p-3"
              role="log"
              aria-live="polite"
              aria-label="Technical locking log"
            >
              {logs.length === 0 ? (
                <li className="text-[#C9D6F2]/75">
                  $ ready — actions above will appear here.
                </li>
              ) : (
                logs.map((entry, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span
                      className={cn(
                        'mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase',
                        entry.kind === 'protected'
                          ? 'bg-[#5C85FF] text-white'
                          : 'bg-[#2447D8] text-white'
                      )}
                    >
                      {entry.kind === 'protected'
                        ? 'PROTECTED'
                        : entry.kind === 'hold'
                          ? 'LOCK'
                          : 'BOOKED'}
                    </span>
                    <span className="min-w-0 break-words text-[#F3F6FB]/94">{entry.text}</span>
                  </li>
                ))
              )}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
