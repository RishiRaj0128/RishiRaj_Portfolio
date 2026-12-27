import { type BladeId, type BladeItem, type FailurePhase, BLADES } from '../../data/rackData';

interface FallbackRack2DProps {
  activeBladeId: BladeId | null;
  failureBladeId?: BladeId | null;
  failurePhase?: FailurePhase;
  onToggleBlade: (blade: BladeItem) => void;
  reason: 'unsupported' | 'context-lost';
}

export function FallbackRack2D({
  activeBladeId,
  failureBladeId = null,
  failurePhase = 'idle',
  onToggleBlade,
  reason,
}: FallbackRack2DProps) {
  return (
    <div className="flex h-full w-full items-center justify-center px-4 py-6 md:py-24">
      <div className="w-full max-w-sm md:max-w-md">
        <p className="mb-3 text-center text-xs font-medium text-[#14213D]/60">
          {reason === 'unsupported'
            ? '2D rack view (WebGL unavailable in this browser)'
            : '2D rack view (graphics context reset)'}
        </p>

        {/* Architectural 2D server rack frame */}
        <div
          className="rounded-2xl border-[6px] border-[#14213D] bg-[#C9D6F2]/55 p-3 shadow-[0_24px_48px_rgba(20,33,61,0.12)]"
          aria-label="2D server rack fallback"
        >
          {/* Header bezel: Blue = Healthy, Pale Blue = Link, Unlit Coral = Alert channel */}
          <div className="mb-2.5 flex items-center justify-between rounded-lg bg-[#14213D] px-3 py-2">
            <span className="h-1.5 w-16 rounded-full bg-[#2447D8]" aria-hidden="true" />
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-[#2447D8]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#C9D6F2]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#6E304C]" />
            </span>
          </div>

          {/* 4 Blades */}
          <div className="space-y-2">
            {BLADES.map((blade) => {
              const isOpen = activeBladeId === blade.id;
              const disabled = !blade.implemented;
              const bladePhase = failureBladeId === blade.id ? failurePhase : 'idle';
              const isFault = bladePhase === 'fault';
              const isRecovered = bladePhase === 'recovered';

              const statusText = disabled
                ? 'Pending'
                : isFault
                  ? 'Fault (sim)'
                  : isRecovered
                    ? 'Recovered'
                    : blade.statusLabel;

              return (
                <button
                  key={blade.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleBlade(blade)}
                  aria-pressed={blade.implemented ? isOpen : undefined}
                  className={[
                    'flex w-full items-center justify-between rounded-xl border-2 px-3 py-3 text-left transition-transform md:py-4',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2',
                    disabled
                      ? 'cursor-not-allowed border-[#9BB0D4] bg-[#DDE6F6] text-[#14213D]/45'
                      : isFault
                        ? 'translate-x-2 border-[#E8457C] bg-white text-[#14213D] shadow-[0_10px_24px_rgba(232,69,124,0.2)]'
                        : isOpen
                          ? 'translate-x-2 border-[#2447D8] bg-white text-[#14213D] shadow-[0_10px_24px_rgba(36,71,216,0.18)]'
                          : 'border-[#14213D] bg-[#EEF3FB] text-[#14213D] hover:translate-x-1',
                  ].join(' ')}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={[
                        'h-6 w-2 rounded-sm',
                        isFault ? 'bg-[#E8457C]' : disabled ? 'bg-[#9BB0D4]' : 'bg-[#2447D8]',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                    <div>
                      <div className="font-display text-xs font-semibold tracking-wider text-[#14213D]/55 uppercase">
                        Bay {blade.code}
                      </div>
                      <div className="font-display text-base font-semibold">{blade.title}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={[
                        'text-[10px] font-semibold tracking-wide uppercase',
                        isFault ? 'text-[#14213D]' : 'text-[#14213D]/55',
                      ].join(' ')}
                    >
                      {statusText}
                    </span>
                    <span
                      className={[
                        'h-2.5 w-2.5 rounded-full',
                        isFault ? 'bg-[#E8457C]' : disabled ? 'bg-[#9BB0D4]/60' : 'bg-[#2447D8]',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom PSU plate */}
          <div className="mt-2.5 h-5 rounded-lg bg-[#14213D]/90" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
