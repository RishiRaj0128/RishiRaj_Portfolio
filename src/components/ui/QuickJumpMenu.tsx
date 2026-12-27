import { useEffect, useMemo, useRef, useState } from 'react';
import { type BladeId, BLADES, CONTACT_LINKS } from '../../data/rackData';

export interface QuickJumpAction {
  id: string;
  label: string;
  subtitle: string;
  group: 'Blades' | 'Failure Lab' | 'Jump' | 'Links';
  keywords: string;
  badge?: string;
  onSelect: () => void;
}

interface QuickJumpMenuProps {
  open: boolean;
  onClose: () => void;
  onOpenBlade: (bladeId: BladeId) => void;
  onOpenFailureLab: (bladeId: BladeId) => void;
  onJumpToProjects: () => void;
  onJumpToContact: () => void;
}

const RESUME_URL = `${import.meta.env.BASE_URL}resume.pdf`;

export function QuickJumpMenu({
  open,
  onClose,
  onOpenBlade,
  onOpenFailureLab,
  onJumpToProjects,
  onJumpToContact,
}: QuickJumpMenuProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const actions = useMemo<QuickJumpAction[]>(() => {
    const bladeEntries: QuickJumpAction[] = BLADES.map((blade) => ({
      id: `blade-${blade.id}`,
      label: blade.title,
      subtitle: blade.period ? `${blade.period.label} · Bay ${blade.code}` : `Bay ${blade.code}`,
      group: 'Blades',
      keywords: `${blade.title} ${blade.code} ${blade.tags.join(' ')} blade`,
      badge: String(blade.slot),
      onSelect: () => onOpenBlade(blade.id),
    }));

    const failureLabEntries: QuickJumpAction[] = BLADES.filter((b) => b.failureScenario).map(
      (blade) => ({
        id: `lab-${blade.id}`,
        label: `${blade.title} — Failure Lab`,
        subtitle: `${blade.failureScenario!.title} (Simulation)`,
        group: 'Failure Lab',
        keywords: `failure lab simulation test fault ${blade.title} ${blade.failureScenario!.title}`,
        badge: 'Sim',
        onSelect: () => onOpenFailureLab(blade.id),
      })
    );

    const jumpEntries: QuickJumpAction[] = [
      {
        id: 'jump-projects',
        label: 'Projects timeline',
        subtitle: 'Mar–Nov 2026 schedule and Apr–Jun overlap',
        group: 'Jump',
        keywords: 'projects timeline 2026 schedule overlap dates',
        onSelect: onJumpToProjects,
      },
      {
        id: 'jump-contact',
        label: 'Contact',
        subtitle: 'Email with Copy button, GitHub and LinkedIn',
        group: 'Jump',
        keywords: 'contact email copy mailto reach',
        onSelect: onJumpToContact,
      },
    ];

    const githubLink = CONTACT_LINKS.find((l) => l.id === 'github')!;
    const linkedinLink = CONTACT_LINKS.find((l) => l.id === 'linkedin')!;

    const linkEntries: QuickJumpAction[] = [
      {
        id: 'link-github',
        label: githubLink.label,
        subtitle: githubLink.value,
        group: 'Links',
        keywords: 'github profile repos code',
        badge: '↗',
        onSelect: () => {
          window.open(githubLink.href, '_blank', 'noopener,noreferrer');
        },
      },
      {
        id: 'link-linkedin',
        label: linkedinLink.label,
        subtitle: linkedinLink.value,
        group: 'Links',
        keywords: 'linkedin profile social',
        badge: '↗',
        onSelect: () => {
          window.open(linkedinLink.href, '_blank', 'noopener,noreferrer');
        },
      },
    ];

    if (__RESUME_AVAILABLE__) {
      linkEntries.push({
        id: 'link-resume',
        label: 'Download résumé',
        subtitle: 'Rishi_Raj_Resume.pdf',
        group: 'Links',
        keywords: 'resume cv pdf download',
        badge: 'PDF',
        onSelect: () => {
          const anchor = document.createElement('a');
          anchor.href = RESUME_URL;
          anchor.download = 'Rishi_Raj_Resume.pdf';
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
        },
      });
    }

    return [...bladeEntries, ...failureLabEntries, ...jumpEntries, ...linkEntries];
  }, [onOpenBlade, onOpenFailureLab, onJumpToProjects, onJumpToContact]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [actions, query]);

  // Reset search and focus input on open
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  }, [open]);

  // Clamp active highlight index when filter results shrink
  useEffect(() => {
    if (activeIndex >= filtered.length) {
      setActiveIndex(0);
    }
  }, [filtered.length, activeIndex]);

  // Keep highlighted option scrolled into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const item = filtered[activeIndex];
    if (!item) return;
    const node = listRef.current.querySelector<HTMLElement>(`[data-option-id="${item.id}"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, filtered]);

  // Strict keyboard handling + focus trap while open
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key === 'Tab') {
        const root = dialogRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first || !root.contains(document.activeElement)) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !root.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  const activeItem = filtered[activeIndex] ?? null;

  const handleSelect = (item: QuickJumpAction) => {
    onClose();
    requestAnimationFrame(() => {
      item.onSelect();
    });
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (event.key === 'Enter' && activeItem) {
      event.preventDefault();
      handleSelect(activeItem);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#14213D]/30 px-4 pt-16 pb-6 backdrop-blur-[2px] sm:pt-24"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-jump-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[calc(100vh-6rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#C9D6F2] bg-white shadow-[0_28px_70px_rgba(20,33,61,0.22)]"
      >
        <div className="h-1 w-full bg-[#2447D8]" aria-hidden="true" />

        {/* Search header */}
        <div className="flex items-center gap-2 border-b border-[#C9D6F2]/80 px-4 py-3">
          <h2 id="quick-jump-title" className="sr-only">
            Quick jump menu
          </h2>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="shrink-0 text-[#14213D]/55"
            aria-hidden="true"
          >
            <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>

          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="quick-jump-listbox"
            aria-activedescendant={activeItem ? `qj-opt-${activeItem.id}` : undefined}
            aria-label="Filter quick-jump destinations"
            placeholder="Jump to blade, lab, or link…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            className="min-w-0 flex-1 bg-transparent text-sm text-[#14213D] placeholder:text-[#14213D]/45 focus:outline-none"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump menu"
            className="shrink-0 rounded-lg border border-[#C9D6F2] bg-[#F3F6FB] px-2.5 py-1 text-[11px] font-semibold text-[#14213D] transition-colors hover:border-[#2447D8] hover:bg-[#2447D8] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1"
          >
            Esc
          </button>
        </div>

        {/* Filtered list */}
        <ul
          ref={listRef}
          id="quick-jump-listbox"
          role="listbox"
          aria-label="Quick jump results"
          className="panel-scroll max-h-[55vh] overflow-y-auto p-2"
        >
          {filtered.length === 0 ? (
            <li
              role="option"
              aria-selected="false"
              aria-disabled="true"
              className="px-3 py-8 text-center text-sm font-medium text-[#14213D]/55"
            >
              No results
            </li>
          ) : (
            filtered.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li key={item.id} role="none">
                  <button
                    id={`qj-opt-${item.id}`}
                    data-option-id={item.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(item)}
                    className={[
                      'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
                      isActive
                        ? 'bg-[#2447D8] text-white'
                        : 'text-[#14213D] hover:bg-[#F3F6FB]',
                    ].join(' ')}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold">{item.label}</span>
                        <span
                          className={[
                            'shrink-0 text-[10px] font-semibold tracking-wider uppercase',
                            isActive ? 'text-white/75' : 'text-[#14213D]/45',
                          ].join(' ')}
                        >
                          {item.group}
                        </span>
                      </div>
                      <p
                        className={[
                          'truncate text-xs',
                          isActive ? 'text-white/82' : 'text-[#14213D]/62',
                        ].join(' ')}
                      >
                        {item.subtitle}
                      </p>
                    </div>

                    {item.badge && (
                      <span
                        className={[
                          'shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold leading-none',
                          isActive
                            ? 'border-white/30 bg-white/15 text-white'
                            : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D]/70',
                        ].join(' ')}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>

        {/* Footer keyboard hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#C9D6F2]/75 bg-[#F3F6FB]/75 px-4 py-2 text-[11px] text-[#14213D]/60">
          <span>↑↓ navigate · Enter open · Esc close</span>
          <span className="hidden sm:inline">Ctrl+K / Cmd+K</span>
        </div>
      </div>
    </div>
  );
}
