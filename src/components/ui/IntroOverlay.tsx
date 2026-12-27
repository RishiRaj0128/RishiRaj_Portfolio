import { useEffect, useState } from 'react';
import { PROFILE } from '../../data/rackData';

interface IntroOverlayProps {
  onComplete: () => void;
}

const STAGES = [
  { key: 'build', label: 'build' },
  { key: 'test', label: 'test' },
  { key: 'deploy', label: 'deploy' },
] as const;

const TOTAL_MS = 3000;
const STAGE_MS = TOTAL_MS / STAGES.length;

export function IntroOverlay({ onComplete }: IntroOverlayProps) {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStageIndex(1), STAGE_MS);
    const t2 = window.setTimeout(() => setStageIndex(2), STAGE_MS * 2);
    const t3 = window.setTimeout(() => onComplete(), TOTAL_MS);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onComplete();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onComplete]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio pipeline intro"
      className="studio-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center px-6"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#C9D6F2] bg-white/92 p-6 shadow-[0_24px_60px_rgba(20,33,61,0.1)] backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#2447D8]" aria-hidden="true" />
              <span className="font-display text-lg font-semibold tracking-tight text-[#14213D]">
                {PROFILE.brand}
              </span>
            </div>
            <p className="mt-0.5 pl-4 text-xs font-medium text-[#14213D]/65">
              {PROFILE.name} · {PROFILE.focusShort}
            </p>
          </div>

          <button
            type="button"
            onClick={onComplete}
            autoFocus
            className="rounded-lg border border-[#C9D6F2] bg-[#F3F6FB] px-3 py-1.5 text-xs font-semibold text-[#14213D] transition-colors hover:border-[#2447D8] hover:bg-[#2447D8] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
          >
            Skip
          </button>
        </div>

        {/* 3-stage pipeline: build -> test -> deploy */}
        <ol className="mt-6 grid grid-cols-3 gap-2" aria-live="polite">
          {STAGES.map((stage, idx) => {
            const active = idx === stageIndex;
            const done = idx < stageIndex;

            return (
              <li
                key={stage.key}
                className={[
                  'flex flex-col items-start rounded-xl border p-3 transition-all duration-300',
                  active
                    ? 'border-[#2447D8] bg-[#2447D8] text-white shadow-[0_6px_16px_rgba(36,71,216,0.22)]'
                    : done
                      ? 'border-[#2447D8]/35 bg-[#F3F6FB] text-[#14213D]'
                      : 'border-[#C9D6F2] bg-white text-[#14213D]/45',
                ].join(' ')}
              >
                <span
                  className={[
                    'h-2 w-2 rounded-full',
                    active ? 'bg-white' : done ? 'bg-[#2447D8]' : 'bg-[#C9D6F2]',
                  ].join(' ')}
                  aria-hidden="true"
                />
                <span className="font-display mt-2.5 text-sm font-semibold tracking-tight">
                  {stage.label}
                </span>
              </li>
            );
          })}
        </ol>

        {/* Continuous 3-second progress rail */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#C9D6F2]/55">
          <div
            className="h-full rounded-full bg-[#2447D8] transition-all duration-700 ease-out"
            style={{ width: `${((stageIndex + 1) / STAGES.length) * 100}%` }}
          />
        </div>

        <p className="mt-3 text-center text-[11px] font-medium text-[#14213D]/52">
          Press <kbd className="rounded border border-[#C9D6F2] bg-[#F3F6FB] px-1 py-0.5 text-[10px] font-semibold text-[#14213D]/70">Esc</kbd> or click Skip anytime
        </p>
      </div>
    </div>
  );
}
