import { type KeyboardEvent, type RefObject } from 'react';
import { type BladeId, type BladeItem, type FailurePhase, BLADES } from '../../data/rackData';

interface BladeIndexProps {
  activeBladeId: BladeId | null;
  failureBladeId?: BladeId | null;
  failurePhase?: FailurePhase;
  onToggleBlade: (blade: BladeItem) => void;
  onBladeFocusChange?: (bladeId: BladeId | null) => void;
  bladeButtonRefs: RefObject<Partial<Record<BladeId, HTMLButtonElement | null>>>;
}

export function BladeIndex({
  activeBladeId,
  failureBladeId = null,
  failurePhase = 'idle',
  onToggleBlade,
  onBladeFocusChange,
  bladeButtonRefs,
}: BladeIndexProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const enabled = BLADES.filter((b) => b.implemented);
    if (enabled.length <= 1) return;

    const currentIdx = enabled.findIndex(
      (b) => bladeButtonRefs.current[b.id] === document.activeElement
    );
    if (currentIdx === -1) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = enabled[(currentIdx + 1) % enabled.length];
      bladeButtonRefs.current[next.id]?.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = enabled[(currentIdx - 1 + enabled.length) % enabled.length];
      bladeButtonRefs.current[prev.id]?.focus();
    }
  };

  return (
    <nav
      aria-label="Server rack blades"
      className="w-full max-w-full"
    >
      <div className="w-full max-w-full overflow-hidden rounded-2xl border border-[#C9D6F2] bg-white/84 p-2 shadow-[0_12px_32px_rgba(20,33,61,0.06)] backdrop-blur-md md:p-2.5">
        <div className="mb-1.5 hidden items-center justify-between px-2 text-[11px] font-semibold tracking-[0.12em] text-[#14213D]/55 uppercase md:flex">
          <span>Rack Bays</span>
          <span>4U</span>
        </div>

        <ul
          onKeyDown={handleKeyDown}
          className="grid grid-cols-2 gap-1.5 p-0.5 md:flex md:flex-col md:gap-1"
        >
          {BLADES.map((blade) => {
            const isOpen = activeBladeId === blade.id;
            const disabled = !blade.implemented;
            const bladePhase = failureBladeId === blade.id ? failurePhase : 'idle';
            const isFault = bladePhase === 'fault';
            const isRecovered = bladePhase === 'recovered';

            return (
              <li key={blade.id} className="min-w-0">
                <button
                  ref={(el) => {
                    bladeButtonRefs.current[blade.id] = el;
                  }}
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleBlade(blade)}
                  onFocus={() => blade.implemented && onBladeFocusChange?.(blade.id)}
                  onBlur={() => onBladeFocusChange?.(null)}
                  aria-pressed={blade.implemented ? isOpen : undefined}
                  aria-controls={blade.implemented && isOpen ? 'case-study-panel' : undefined}
                  aria-label={
                    blade.implemented
                      ? `Bay ${blade.code}: ${blade.title} (${
                          isFault ? 'Fault simulation' : isRecovered ? 'Recovered' : blade.statusLabel
                        })`
                      : `Bay ${blade.code}: ${blade.title} (pending approval)`
                  }
                  className={[
                    'group flex w-full min-w-0 items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 text-left transition-all md:gap-2.5 md:px-3',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2 focus-visible:ring-offset-white',
                    isOpen && isFault
                      ? 'bg-[#E8457C] text-white shadow-[0_6px_16px_rgba(232,69,124,0.28)]'
                      : isOpen
                        ? 'bg-[#2447D8] text-white shadow-[0_6px_16px_rgba(36,71,216,0.28)]'
                        : disabled
                          ? 'cursor-not-allowed text-[#14213D]/40'
                          : 'text-[#14213D] hover:bg-[#C9D6F2]/40',
                  ].join(' ')}
                >
                  <span className="flex min-w-0 items-center gap-1.5 md:gap-2.5">
                    <span
                      className={[
                        'h-2 w-2 shrink-0 rounded-full',
                        isOpen
                          ? 'bg-white ring-2 ring-white/40'
                          : isFault
                            ? 'bg-[#E8457C]'
                            : disabled
                              ? 'bg-[#9BB0D4]/60'
                              : 'bg-[#2447D8]',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                    <span
                      className={[
                        'font-display shrink-0 text-[11px] font-semibold tabular-nums md:text-xs',
                        isOpen ? 'text-white/80' : 'text-[#14213D]/48',
                      ].join(' ')}
                    >
                      {blade.code}
                    </span>
                    <span className="truncate text-[13px] font-medium md:text-sm">{blade.title}</span>
                  </span>

                  {isFault ? (
                    <span className="hidden rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none text-white md:inline-block">
                      Fault
                    </span>
                  ) : isRecovered ? (
                    <span className="hidden rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none text-white md:inline-block">
                      OK
                    </span>
                  ) : blade.implemented ? (
                    <kbd
                      className={[
                        'hidden rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-none md:inline-block',
                        isOpen
                          ? 'border-white/30 bg-white/15 text-white'
                          : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D]/65',
                      ].join(' ')}
                    >
                      {blade.slot}
                    </kbd>
                  ) : (
                    <span className="hidden text-[10px] font-medium tracking-wide uppercase text-[#14213D]/38 md:inline">
                      Next
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {/* Explicit LED status legend so blue = healthy and coral = alert/fault channel */}
        <div
          className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#C9D6F2]/75 px-2 pt-2 text-[11px] font-medium text-[#14213D]/65"
          aria-label="LED status legend"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2447D8]" aria-hidden="true" />
            <span>Healthy</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#E8457C]" aria-hidden="true" />
            <span>Alert / fault</span>
          </span>
        </div>
      </div>
    </nav>
  );
}
