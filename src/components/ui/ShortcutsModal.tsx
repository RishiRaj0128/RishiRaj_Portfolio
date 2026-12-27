import { useEffect, useRef } from 'react';
import { BLADES } from '../../data/rackData';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      closeRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14213D]/28 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#C9D6F2] bg-white shadow-[0_24px_60px_rgba(20,33,61,0.18)]"
      >
        <div className="h-1 w-full bg-[#2447D8]" aria-hidden="true" />
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#14213D]/55 uppercase">
                Navigation
              </p>
              <h2
                id="shortcuts-title"
                className="font-display mt-1 text-2xl font-semibold tracking-tight text-[#14213D]"
              >
                Keyboard shortcuts
              </h2>
            </div>

            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close keyboard shortcuts"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#14213D]/20 bg-[#F3F6FB] px-3 py-1.5 text-xs font-semibold text-[#14213D] transition-colors hover:border-[#2447D8] hover:bg-[#2447D8] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
            >
              Close
            </button>
          </div>

          <dl className="mt-5 space-y-2.5 text-sm">
            {BLADES.map((blade) => (
              <div
                key={blade.id}
                className="flex items-center justify-between gap-4 rounded-xl bg-[#F3F6FB] px-3 py-2"
              >
                <dt className="text-[#14213D]/86">Open / toggle {blade.title}</dt>
                <dd>
                  <kbd className="rounded border border-[#C9D6F2] bg-white px-2 py-0.5 text-xs font-semibold text-[#14213D]">
                    {blade.slot}
                  </kbd>
                </dd>
              </div>
            ))}

            <div className="flex items-center justify-between gap-4 rounded-xl bg-[#F3F6FB] px-3 py-2">
              <dt className="text-[#14213D]/86">Move between bay buttons</dt>
              <dd className="flex items-center gap-1">
                <kbd className="rounded border border-[#C9D6F2] bg-white px-1.5 py-0.5 text-xs font-semibold text-[#14213D]">
                  ↑
                </kbd>
                <kbd className="rounded border border-[#C9D6F2] bg-white px-1.5 py-0.5 text-xs font-semibold text-[#14213D]">
                  ↓
                </kbd>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl bg-[#F3F6FB] px-3 py-2">
              <dt className="text-[#14213D]/86">Close blade or modal</dt>
              <dd>
                <kbd className="rounded border border-[#C9D6F2] bg-white px-2 py-0.5 text-xs font-semibold text-[#14213D]">
                  Esc
                </kbd>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl bg-[#F3F6FB] px-3 py-2">
              <dt className="text-[#14213D]/86">Open quick-jump menu</dt>
              <dd>
                <kbd className="rounded border border-[#C9D6F2] bg-white px-2 py-0.5 text-xs font-semibold text-[#14213D]">
                  Ctrl / Cmd + K
                </kbd>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl bg-[#F3F6FB] px-3 py-2">
              <dt className="text-[#14213D]/86">Toggle this help menu</dt>
              <dd>
                <kbd className="rounded border border-[#C9D6F2] bg-white px-2 py-0.5 text-xs font-semibold text-[#14213D]">
                  ?
                </kbd>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
