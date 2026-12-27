import { CONTACT_LINKS, PROFILE } from '../../data/rackData';

interface HeaderProps {
  onOpenQuickJump: () => void;
}

const resumeUrl = `${import.meta.env.BASE_URL}resume.pdf`;

export function Header({ onOpenQuickJump }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[#C9D6F2]/60 bg-[#F3F6FB]/92 px-4 py-3 backdrop-blur-md md:pointer-events-none md:fixed md:inset-x-0 md:top-0 md:flex-nowrap md:items-start md:border-b-0 md:bg-transparent md:px-8 md:py-6 md:backdrop-blur-none">
      <div className="pointer-events-auto flex min-w-0 flex-col">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#2447D8]"
            title="Healthy status"
            aria-hidden="true"
          />
          <h1 className="font-display text-lg font-semibold tracking-tight whitespace-nowrap text-[#14213D] sm:text-xl">
            {PROFILE.brand}
          </h1>
          <span className="hidden rounded-full border border-[#C9D6F2] bg-white/75 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#14213D]/75 uppercase backdrop-blur-sm sm:inline-flex">
            4U Rack
          </span>
        </div>
        <p className="mt-0.5 pl-4 text-xs font-medium text-[#14213D]/70 sm:pl-4.5 sm:text-sm">
          {PROFILE.name} · {PROFILE.focusShort}
        </p>
      </div>

      <nav
        aria-label="Hero actions and contact links"
        className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1.5 sm:gap-2"
      >
        <button
          type="button"
          onClick={onOpenQuickJump}
          aria-label="Open quick jump menu (Ctrl+K or Cmd+K)"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#C9D6F2] bg-white/86 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#14213D] shadow-[0_6px_24px_rgba(20,33,61,0.06)] backdrop-blur-md transition-colors hover:border-[#2447D8] hover:text-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2 sm:px-3 sm:text-sm"
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <span>Jump</span>
          <kbd className="hidden rounded border border-[#C9D6F2] bg-[#F3F6FB] px-1 py-0.5 text-[10px] font-semibold leading-none text-[#14213D]/65 sm:inline-block">
            Ctrl K
          </kbd>
        </button>

        {__RESUME_AVAILABLE__ && (
          <a
            href={resumeUrl}
            download="Rishi_Raj_Resume.pdf"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#2447D8] bg-[#2447D8] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-[0_6px_18px_rgba(36,71,216,0.22)] transition-colors hover:bg-[#14213D] hover:border-[#14213D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2 sm:px-3.5 sm:text-sm"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M8 2.5v7.5m0 0L5 7m3 3l3-3M3 13h10"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Download résumé</span>
          </a>
        )}

        <div className="flex max-w-full shrink-0 items-center gap-0.5 rounded-full border border-[#C9D6F2] bg-white/84 px-1.5 py-1 text-xs font-medium text-[#14213D] shadow-[0_6px_24px_rgba(20,33,61,0.06)] backdrop-blur-md sm:gap-2 sm:px-3 sm:py-1.5 sm:text-sm">
          {CONTACT_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
              className="rounded-full px-2 py-1 transition-colors hover:bg-[#C9D6F2]/40 hover:text-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1 sm:px-2.5"
            >
              {link.label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}
