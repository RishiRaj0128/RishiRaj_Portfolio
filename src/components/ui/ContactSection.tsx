import { useEffect, useRef, useState } from 'react';
import { CONTACT_LINKS, PROFILE } from '../../data/rackData';

type CopyState = 'idle' | 'copied' | 'error';

export function ContactSection() {
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const emailRef = useRef<HTMLAnchorElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const selectEmailText = () => {
    const el = emailRef.current;
    if (!el || typeof window === 'undefined' || !window.getSelection) return;
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } catch {
      // Leave email naturally selectable if programmatic selection is unavailable.
    }
  };

  const handleCopyEmail = async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(PROFILE.email);
      setCopyState('copied');
      timerRef.current = window.setTimeout(() => {
        setCopyState('idle');
        timerRef.current = null;
      }, 2500);
    } catch {
      setCopyState('error');
      selectEmailText();
    }
  };

  const emailItem = CONTACT_LINKS.find((item) => item.id === 'email')!;
  const externalLinks = CONTACT_LINKS.filter((item) => item.external);

  const announcement =
    copyState === 'copied'
      ? `Copied ${PROFILE.email} to clipboard.`
      : copyState === 'error'
        ? 'Could not copy automatically. The email address is selected so you can copy it manually.'
        : '';

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative z-20 mx-4 mt-3 mb-2 max-w-full overflow-hidden rounded-2xl border border-[#C9D6F2] bg-white/88 p-4 shadow-[0_12px_32px_rgba(20,33,61,0.06)] backdrop-blur-md md:pointer-events-auto md:fixed md:right-8 md:bottom-14 md:mx-0 md:my-0 md:w-76"
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src={`${import.meta.env.BASE_URL}${PROFILE.photoPath}`}
            alt={PROFILE.name}
            width={36}
            height={36}
            loading="lazy"
            className="h-9 w-9 shrink-0 rounded-full border border-[#C9D6F2] object-cover object-top"
          />
          <div className="min-w-0">
            <h2
              id="contact-heading"
              className="text-[11px] font-semibold tracking-[0.12em] text-[#14213D]/60 uppercase"
            >
              Contact
            </h2>
            <p className="font-display truncate text-xs font-semibold text-[#14213D]">
              {PROFILE.name}
            </p>
          </div>
        </div>
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#2447D8]" aria-hidden="true" />
      </div>

      {/* Email mailto + Copy button */}
      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#C9D6F2] bg-[#F3F6FB] px-3 py-2">
        <a
          ref={emailRef}
          href={emailItem.href}
          className="min-w-0 select-all truncate text-xs font-semibold text-[#14213D] underline decoration-[#C9D6F2] underline-offset-2 transition-colors hover:text-[#2447D8] hover:decoration-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1 sm:text-[13px]"
        >
          {emailItem.value}
        </a>

        <button
          type="button"
          onClick={handleCopyEmail}
          aria-label={`Copy email address ${emailItem.value}`}
          className={[
            'inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
            copyState === 'copied'
              ? 'border-[#2447D8] bg-[#2447D8] text-white'
              : 'border-[#14213D]/20 bg-white text-[#14213D] hover:border-[#2447D8] hover:text-[#2447D8]',
          ].join(' ')}
        >
          {copyState === 'copied' ? 'Copied' : 'Copy'}
        </button>
      </div>

      {/* Live region announcing copy success or failure to screen readers */}
      <p
        role="status"
        aria-live="polite"
        className={
          copyState === 'error'
            ? 'mt-2 text-[11px] leading-snug font-medium text-[#14213D]/80'
            : 'sr-only'
        }
      >
        {announcement}
      </p>

      {/* External links (same source as top contact pill) */}
      <ul className="mt-2.5 grid grid-cols-2 gap-2">
        {externalLinks.map((link) => (
          <li key={link.id} className="min-w-0">
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-between gap-1.5 rounded-xl border border-[#C9D6F2] bg-white px-3 py-2 text-xs font-semibold text-[#14213D] transition-colors hover:border-[#2447D8] hover:bg-[#F3F6FB] hover:text-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1"
            >
              <span className="truncate">{link.label}</span>
              <span aria-hidden="true" className="shrink-0 text-[#14213D]/55">
                ↗
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
