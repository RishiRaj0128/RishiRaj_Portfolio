import { useEffect, useRef } from 'react';
import { type FailurePhase, type FailureScenario } from '../../data/rackData';

export type SimulationRunState = 'idle' | 'running' | 'stopped' | 'complete';

interface FailureLabProps {
  scenario: FailureScenario;
  runState: SimulationRunState;
  phase: FailurePhase;
  visibleCount: number;
  reducedMotion: boolean;
  isNight?: boolean;
  onRun: () => void;
  onStop: () => void;
  onReplay: () => void;
}

export function FailureLab({
  scenario,
  runState,
  phase,
  visibleCount,
  reducedMotion,
  isNight = false,
  onRun,
  onStop,
  onReplay,
}: FailureLabProps) {
  const terminalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visibleCount > 0 && terminalRef.current) {
      terminalRef.current.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }, [visibleCount, reducedMotion]);
  const statusText =
    phase === 'fault'
      ? 'Fault active'
      : phase === 'recovered'
        ? runState === 'running'
          ? 'Recovering'
          : 'Recovered'
        : runState === 'stopped'
          ? 'Stopped'
          : 'Ready';

  const statusDotClass =
    phase === 'fault'
      ? 'bg-[#E8457C]'
      : phase === 'recovered'
        ? 'bg-[#2447D8]'
        : 'bg-[#C9D6F2]';

  const shownSteps = scenario.steps.slice(0, visibleCount);

  return (
    <section
      id="failure-lab-section"
      tabIndex={-1}
      aria-label="Failure lab simulation"
      className="mt-6 border-t border-[#C9D6F2]/80 pt-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2 rounded-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className={`text-[11px] font-semibold tracking-[0.14em] uppercase ${isNight ? 'text-[#C9D6F2]/75' : 'text-[#14213D]/60'}`}>
            Failure Lab
          </h3>
          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${isNight ? 'border-[#C9D6F2]/25 bg-[#0C1426] text-[#E5EEFF]' : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D]/78'}`}>
            Simulation
          </span>
        </div>

        <span
          className={[
            'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
            phase === 'fault'
              ? isNight
                ? 'border-[#E8457C]/70 bg-[#E8457C]/20 text-white'
                : 'border-[#E8457C]/50 bg-[#E8457C]/10 text-[#14213D]'
              : phase === 'recovered'
                ? isNight
                  ? 'border-[#5C85FF]/60 bg-[#0C1426] text-[#8AA8FF]'
                  : 'border-[#2447D8]/40 bg-[#F3F6FB] text-[#2447D8]'
                : isNight
                  ? 'border-[#C9D6F2]/25 bg-[#0C1426] text-[#C9D6F2]'
                  : 'border-[#C9D6F2] bg-white text-[#14213D]/65',
          ].join(' ')}
          aria-live="polite"
        >
          <span className={`h-2 w-2 rounded-full ${statusDotClass}`} aria-hidden="true" />
          <span>{statusText}</span>
        </span>
      </div>

      <p className={`mt-1.5 text-xs ${isNight ? 'text-[#C9D6F2]/72' : 'text-[#14213D]/68'}`}>
        {scenario.title}
      </p>

      {/* Controls: Run / Stop / Replay */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {runState === 'idle' && (
          <button
            type="button"
            onClick={onRun}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#14213D] bg-[#14213D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#2447D8] hover:bg-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
          >
            <span aria-hidden="true">▸</span>
            <span>Run failure test</span>
          </button>
        )}

        {runState === 'running' && (
          <button
            type="button"
            onClick={onStop}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8457C] bg-[#F3F6FB] px-3.5 py-2 text-xs font-semibold text-[#14213D] transition-colors hover:bg-[#E8457C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
          >
            <span aria-hidden="true">■</span>
            <span>Stop</span>
          </button>
        )}

        {(runState === 'complete' || runState === 'stopped') && (
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2447D8] bg-[#2447D8] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#14213D] hover:bg-[#14213D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
          >
            <span aria-hidden="true">↺</span>
            <span>Replay</span>
          </button>
        )}

        {reducedMotion && (
          <span className="text-[11px] font-medium text-[#14213D]/55">
            Reduced motion: steps shown directly
          </span>
        )}
      </div>

      {/* Terminal-style scripted log readout */}
      <div
        ref={terminalRef}
        className="mt-3 overflow-hidden rounded-xl border border-[#14213D] bg-[#14213D] font-mono text-xs text-[#F3F6FB]"
        role="log"
        aria-live="polite"
        aria-label={`${scenario.title} simulation output`}
      >
        <div className="flex items-center justify-between border-b border-white/12 px-3 py-1.5 text-[10px] tracking-wider text-[#C9D6F2]/80 uppercase">
          <span>failure-lab · simulation</span>
          <span>
            {visibleCount}/{scenario.steps.length} steps
          </span>
        </div>

        <ol className="space-y-2 p-3">
          {shownSteps.length === 0 ? (
            <li className="text-[#C9D6F2]/70">
              $ ready — click &ldquo;Run failure test&rdquo; to play scripted steps.
            </li>
          ) : (
            shownSteps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-2 leading-relaxed">
                <span
                  className={[
                    'mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase',
                    step.phase === 'fault'
                      ? 'bg-[#E8457C] text-white'
                      : 'bg-[#2447D8] text-white',
                  ].join(' ')}
                >
                  {step.phase === 'fault' ? 'FAULT' : 'OK'}
                </span>
                <span className="min-w-0 break-words text-[#F3F6FB]/94">{step.text}</span>
              </li>
            ))
          )}
        </ol>
      </div>
    </section>
  );
}
