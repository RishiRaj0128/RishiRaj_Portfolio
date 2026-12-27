import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { type ProofMediaItem } from '../../data/rackData';
import { cn } from '../../lib/utils';

export function isProofFileAvailable(path: string): boolean {
  const normalized = path.replace(/^\/+/, '');
  return __PROOF_FILES__.includes(normalized);
}

export function resolveProofUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
}

export function proofBadgeLabel(kind: ProofMediaItem['kind'], hasLiveDemo: boolean): string {
  if (kind === 'live' && hasLiveDemo) return 'Live';
  if (kind === 'test') return 'Test capture';
  return 'Local capture';
}

interface ProofGalleryProps {
  items: ProofMediaItem[];
  hasLiveDemo: boolean;
  isNight: boolean;
  onOpenLightbox: (index: number, triggerEl: HTMLButtonElement | null) => void;
}

export function ProofGallery({
  items,
  hasLiveDemo,
  isNight,
  onOpenLightbox,
}: ProofGalleryProps) {
  const available = items.filter((item) => isProofFileAvailable(item.path));
  if (available.length === 0) return null;

  return (
    <section aria-label="Project proof gallery" className="mt-5">
      <div className="flex items-center justify-between gap-2">
        <h3
          className={cn(
            'text-[11px] font-semibold tracking-[0.14em] uppercase',
            isNight ? 'text-[#C9D6F2]/65' : 'text-[#14213D]/55'
          )}
        >
          Proof Gallery
        </h3>
        <span
          className={cn(
            'text-[11px] font-medium',
            isNight ? 'text-[#C9D6F2]/60' : 'text-[#14213D]/55'
          )}
        >
          {available.length} {available.length === 1 ? 'capture' : 'captures'}
        </span>
      </div>

      <ul className="mt-2.5 grid grid-cols-2 gap-2.5">
        {available.map((item, idx) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={(event) => onOpenLightbox(idx, event.currentTarget)}
              className={cn(
                'group relative block w-full overflow-hidden rounded-xl border text-left',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2',
                isNight
                  ? 'border-[#C9D6F2]/20 bg-[#0C1426]'
                  : 'border-[#C9D6F2] bg-[#F3F6FB]'
              )}
            >
              <img
                src={resolveProofUrl(item.path)}
                alt={item.alt}
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
              <span className="absolute top-1.5 left-1.5 rounded-md bg-[#14213D]/85 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {proofBadgeLabel(item.kind, hasLiveDemo)}
              </span>
              <span className="absolute right-1.5 bottom-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#14213D]/80 text-white opacity-90 group-hover:bg-[#2447D8]">
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
              </span>
              <span
                className={cn(
                  'block truncate px-2 py-1.5 text-[11px] font-medium',
                  isNight ? 'text-[#E5EEFF]' : 'text-[#14213D]'
                )}
              >
                {item.caption}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export interface LightboxImage {
  url: string;
  alt: string;
  caption: string;
  badge?: string;
}

interface ProofLightboxProps {
  images: LightboxImage[];
  activeIndex: number | null;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

export function ProofLightbox({
  images,
  activeIndex,
  onChangeIndex,
  onClose,
}: ProofLightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    closeRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key === 'ArrowRight' && images.length > 1) {
        event.preventDefault();
        onChangeIndex((activeIndex + 1) % images.length);
        return;
      }
      if (event.key === 'ArrowLeft' && images.length > 1) {
        event.preventDefault();
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
        return;
      }
      if (event.key === 'Tab') {
        const root = dialogRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>('button:not([disabled])')
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeIndex, images.length, onChangeIndex, onClose]);

  if (activeIndex === null || !images[activeIndex]) return null;
  const current = images[activeIndex];

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0C1426]/82 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={current.caption || current.alt}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#C9D6F2]/30 bg-[#14213D] text-[#F3F6FB] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/12 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {current.badge && (
              <span className="shrink-0 rounded-md bg-[#2447D8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                {current.badge}
              </span>
            )}
            <p className="truncate text-sm font-medium">{current.caption}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close image preview"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#0C1426] p-3 sm:p-5">
          <img
            src={current.url}
            alt={current.alt}
            className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#14213D]/90 text-white hover:bg-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
                aria-label="Next image"
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#14213D]/90 text-white hover:bg-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/12 px-4 py-2 text-xs text-[#C9D6F2]/75">
          <span>
            {activeIndex + 1} / {images.length}
          </span>
          <span>Arrow keys to navigate · Esc to close</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
