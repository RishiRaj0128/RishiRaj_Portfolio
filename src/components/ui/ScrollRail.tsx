import { type BladeId, BLADES } from '../../data/rackData';
import { cn } from '../../lib/utils';

interface ScrollRailProps {
  activeSection: number; // 0=Room, 1..4=Blades, 5=Contact
  activeBladeId: BladeId | null;
  isNight: boolean;
  onSelectSection: (section: number) => void;
}

const RAIL_STOPS = [
  { section: 0, code: '00', label: 'Room' },
  ...BLADES.map((blade) => ({
    section: blade.slot,
    code: blade.code,
    label: blade.title,
  })),
  { section: 5, code: '05', label: 'Contact' },
] as const;

export function ScrollRail({
  activeSection,
  activeBladeId,
  isNight,
  onSelectSection,
}: ScrollRailProps) {
  const current = activeBladeId
    ? (BLADES.find((b) => b.id === activeBladeId)?.slot ?? activeSection)
    : activeSection;

  return (
    <nav
      aria-label="Section progress rail"
      className="absolute left-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-1 lg:flex"
    >
      <div
        className={cn(
          'relative flex flex-col gap-2 py-1',
          'before:pointer-events-none before:absolute before:left-[7px] before:top-3 before:bottom-3 before:w-px',
          isNight ? 'before:bg-[#C9D6F2]/18' : 'before:bg-[#14213D]/28'
        )}
      >
        {RAIL_STOPS.map((stop) => {
          const isActive = current === stop.section;
          return (
            <button
              key={stop.code}
              type="button"
              onClick={() => onSelectSection(stop.section)}
              aria-label={`Jump to ${stop.label}`}
              aria-current={isActive ? 'step' : undefined}
              className={cn(
                'group relative flex items-center gap-2.5 rounded-full py-1 pr-2.5 pl-0.5 text-left',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2'
              )}
            >
              <span
                className={cn(
                  'relative z-10 h-3 w-3 shrink-0 rounded-full border-2 transition-transform',
                  isActive
                    ? 'scale-110 border-[#2447D8] bg-[#2447D8] shadow-[0_0_10px_rgba(36,71,216,0.55)]'
                    : isNight
                      ? 'border-[#C9D6F2]/40 bg-[#0C1426] group-hover:border-[#8AA8FF]'
                      : 'border-[#14213D]/30 bg-[#EDF2FA] group-hover:border-[#2447D8]'
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap backdrop-blur-md transition-opacity',
                  isNight
                    ? 'border-[#C9D6F2]/22 bg-[#0C1426]/88 text-[#F3F6FB]'
                    : 'border-[#C9D6F2] bg-white/90 text-[#14213D]',
                  isActive
                    ? 'opacity-0 xl:opacity-100 group-hover:opacity-100 group-focus-visible:opacity-100'
                    : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                )}
              >
                {stop.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
