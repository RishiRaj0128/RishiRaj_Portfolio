import { PROFILE } from '../../data/rackData';

interface FooterProps {
  onOpenShortcuts: () => void;
}

export function Footer({ onOpenShortcuts }: FooterProps) {
  return (
    <footer className="relative z-10 mt-auto flex flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-[#14213D]/70 md:pointer-events-none md:fixed md:inset-x-0 md:bottom-0 md:mt-0 md:px-8 md:py-3">
      <p className="pointer-events-auto max-w-xl leading-snug">{PROFILE.role}</p>
      <div className="pointer-events-auto hidden items-center gap-2 text-[11px] font-medium text-[#14213D]/55 md:flex">
        <span>Drag to orbit</span>
        <span aria-hidden="true">·</span>
        <span>
          Keys{' '}
          <kbd className="rounded border border-[#C9D6F2] bg-white/75 px-1 py-0.5 text-[10px] font-semibold text-[#14213D]">
            1–4
          </kbd>{' '}
          blades
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <kbd className="rounded border border-[#C9D6F2] bg-white/75 px-1 py-0.5 text-[10px] font-semibold text-[#14213D]">
            Esc
          </kbd>{' '}
          close
        </span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={onOpenShortcuts}
          aria-label="Show keyboard shortcuts"
          className="inline-flex items-center gap-1 rounded border border-[#C9D6F2] bg-white/75 px-1.5 py-0.5 text-[10px] font-semibold text-[#14213D] transition-colors hover:border-[#2447D8] hover:text-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1"
        >
          ? Shortcuts
        </button>
      </div>
    </footer>
  );
}
