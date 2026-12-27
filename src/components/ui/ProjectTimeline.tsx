import { type BladeId, type BladeItem, BLADES } from '../../data/rackData';

interface ProjectTimelineProps {
  activeBladeId: BladeId | null;
  onSelectBlade: (blade: BladeItem) => void;
}

const TOTAL_MONTHS = 9; // Mar (0) .. Nov (8) 2026
const AXIS_TICKS = ['Mar', 'May', 'Jul', 'Sep', 'Nov'] as const;
const OVERLAP_LEFT_PCT = (1 / TOTAL_MONTHS) * 100; // Apr = 1
const OVERLAP_WIDTH_PCT = (3 / TOTAL_MONTHS) * 100; // Apr, May, Jun = 3 months

// Ordered chronologically: Message Broker (Mar-Jun), URL Shortener (Apr-Jul), CineBook (Aug-Nov)
const TIMELINE_ITEMS = BLADES.filter(
  (blade): blade is BladeItem & { period: NonNullable<BladeItem['period']> } =>
    Boolean(blade.period)
).sort((a, b) => a.period.startMonth - b.period.startMonth);

export function ProjectTimeline({ activeBladeId, onSelectBlade }: ProjectTimelineProps) {
  return (
    <section
      id="projects-timeline"
      aria-label="Projects timeline"
      className="w-full max-w-full overflow-hidden rounded-2xl border border-[#C9D6F2] bg-white/88 p-3 shadow-[0_12px_32px_rgba(20,33,61,0.06)] backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h2 className="text-[11px] font-semibold tracking-[0.12em] text-[#14213D]/60 uppercase">
          Projects
        </h2>
        <span className="text-[11px] font-semibold text-[#14213D]/55">2026</span>
      </div>

      {/* Month axis ticks */}
      <div
        className="mt-2 flex items-center justify-between px-2 text-[10px] font-medium text-[#14213D]/50"
        aria-hidden="true"
      >
        {AXIS_TICKS.map((tick) => (
          <span key={tick}>{tick}</span>
        ))}
      </div>

      {/* Shared Apr–Jun overlap highlight backdrop behind all rows */}
      <div className="relative mt-1">
        <div
          className="pointer-events-none absolute inset-y-0 left-2 right-2"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-md border-x border-dashed border-[#E8457C]/45 bg-[#E8457C]/8"
            style={{
              marginLeft: `${OVERLAP_LEFT_PCT}%`,
              width: `${OVERLAP_WIDTH_PCT}%`,
            }}
          />
        </div>

        {/* Chronological rows */}
        <ul className="relative z-10 space-y-1.5">
          {TIMELINE_ITEMS.map((blade) => {
            const isOpen = activeBladeId === blade.id;
            const span = blade.period.endMonth - blade.period.startMonth + 1;
            const leftPct = (blade.period.startMonth / TOTAL_MONTHS) * 100;
            const widthPct = (span / TOTAL_MONTHS) * 100;
            const isOverlapping = blade.id === 'message-broker' || blade.id === 'url-shortener';

            return (
              <li key={blade.id}>
                <button
                  type="button"
                  onClick={() => onSelectBlade(blade)}
                  aria-pressed={isOpen}
                  aria-label={`${blade.title}, ${blade.period.label}. Open blade ${blade.code}.`}
                  className={[
                    'group w-full rounded-xl px-2 py-1.5 text-left transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1 focus-visible:ring-offset-white',
                    isOpen ? 'bg-white/90 ring-1 ring-[#2447D8]/45' : 'hover:bg-white/70',
                  ].join(' ')}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={[
                        'truncate text-xs font-semibold',
                        isOpen ? 'text-[#2447D8]' : 'text-[#14213D]',
                      ].join(' ')}
                    >
                      {blade.title}
                    </span>
                    <span className="shrink-0 text-[10px] font-medium tabular-nums text-[#14213D]/62">
                      {blade.period.label}
                    </span>
                  </div>

                  {/* Gantt bar track */}
                  <div className="relative mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#C9D6F2]/45">
                    <span
                      className={[
                        'absolute inset-y-0 rounded-full transition-colors',
                        isOpen
                          ? 'bg-[#2447D8]'
                          : isOverlapping
                            ? 'bg-[#14213D] group-hover:bg-[#2447D8]'
                            : 'bg-[#2447D8]/85 group-hover:bg-[#2447D8]',
                      ].join(' ')}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                      }}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Explicit overlap callout */}
      <div className="mt-2 flex items-center gap-1.5 border-t border-[#C9D6F2]/75 px-0.5 pt-2 text-[10px] leading-snug font-medium text-[#14213D]/68">
        <span
          className="inline-block h-2.5 w-3.5 shrink-0 rounded-sm border border-dashed border-[#E8457C]/60 bg-[#E8457C]/14"
          aria-hidden="true"
        />
        <span>Apr–Jun overlap: Message Broker &amp; URL Shortener</span>
      </div>
    </section>
  );
}
