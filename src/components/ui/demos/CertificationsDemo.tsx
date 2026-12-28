import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, ExternalLink, RotateCcw, RotateCw } from 'lucide-react';
import { type CertificateItem } from '../../../data/rackData';
import { isProofFileAvailable, resolveProofUrl } from '../ProofGallery';
import { soundEngine } from '../../../lib/soundEngine';
import { cn } from '../../../lib/utils';

interface CertificationsDemoProps {
  certificates: readonly CertificateItem[];
  isNight: boolean;
  reducedMotion: boolean;
}

export function CertificationsDemo({
  certificates,
  isNight,
  reducedMotion,
}: CertificationsDemoProps) {
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [verifiedAny, setVerifiedAny] = useState(false);
  const [showTech, setShowTech] = useState(false);

  const toggleFlip = (id: string) => {
    soundEngine.playClick(460);
    setFlippedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleReset = () => {
    setFlippedIds([]);
    setVerifiedAny(false);
  };

  const anyFlipped = flippedIds.length > 0;
  const activeStep: 1 | 2 = !anyFlipped ? 1 : 2;

  return (
    <section
      id="certs-demo-section"
      tabIndex={-1}
      aria-label="Can you check these are real? Interactive certificate check"
      className="mt-5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={cn(
            'rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase',
            isNight
              ? 'border-[#C9D6F2]/25 bg-[#0C1426] text-[#E5EEFF]'
              : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D]/78'
          )}
        >
          Interactive
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2447D8]/40 bg-[#EDF2FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#2447D8]">
          {verifiedAny ? 'Link opened' : anyFlipped ? 'Flipped' : 'Ready'}
        </span>
      </div>

      <h3 className="font-display mt-2 text-lg font-bold tracking-tight">
        Can you check these are real?
      </h3>

      {/* 2 numbered steps */}
      <ol aria-label="Demo steps" className="mt-2.5 grid grid-cols-2 gap-1.5">
        {[
          { num: 1, label: 'Flip a card' },
          { num: 2, label: 'Press Verify certificate' },
        ].map((step) => {
          const isCurrent = activeStep === step.num;
          const isDone = activeStep > step.num || (step.num === 2 && verifiedAny);
          return (
            <li
              key={step.num}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-semibold leading-snug',
                isCurrent
                  ? 'border-[#2447D8] bg-[#2447D8] text-white'
                  : isDone
                    ? isNight
                      ? 'border-[#5C85FF]/40 bg-[#14213D] text-[#9EB7FF]'
                      : 'border-[#2447D8]/35 bg-[#EDF2FA] text-[#2447D8]'
                    : isNight
                      ? 'border-[#C9D6F2]/18 bg-[#0C1426]/65 text-[#C9D6F2]/65'
                      : 'border-[#C9D6F2] bg-white text-[#14213D]/60'
              )}
            >
              <span
                className={cn(
                  'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                  isCurrent
                    ? 'bg-white text-[#2447D8]'
                    : isDone
                      ? 'bg-[#2447D8] text-white'
                      : isNight
                        ? 'bg-white/10 text-[#C9D6F2]'
                        : 'bg-[#F3F6FB] text-[#14213D]/65'
                )}
              >
                {isDone ? <Check className="h-3 w-3" aria-hidden="true" /> : step.num}
              </span>
              <span>{step.label}</span>
            </li>
          );
        })}
      </ol>

      {/* Flip cards */}
      <div className="mt-3 space-y-3">
        {certificates.map((cert) => {
          const isFlipped = flippedIds.includes(cert.id);
          const hasImage = Boolean(cert.imagePath && isProofFileAvailable(cert.imagePath));

          return (
            <div
              key={cert.id}
              className={cn(
                'rounded-xl border p-3',
                !reducedMotion && 'transition-transform duration-200 hover:-translate-y-0.5',
                isNight
                  ? 'border-[#C9D6F2]/22 bg-[#0C1426]/90 text-[#F3F6FB]'
                  : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D]'
              )}
            >
              {!isFlipped ? (
                <div>
                  <button
                    type="button"
                    aria-pressed={false}
                    onClick={() => toggleFlip(cert.id)}
                    className="block w-full rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
                  >
                    {hasImage && (
                      <img
                        src={resolveProofUrl(cert.imagePath!)}
                        alt={cert.imageAlt || cert.title}
                        loading="lazy"
                        className="h-auto w-full rounded-lg border border-[#C9D6F2]/60 object-contain"
                      />
                    )}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-semibold tracking-wider text-[#2447D8] uppercase">
                          {cert.issuer}
                          {cert.standing ? ` · ${cert.standing}` : ''}
                        </div>
                        <div className="font-display text-sm font-semibold">{cert.title}</div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#2447D8]/40 bg-white px-2.5 py-1 text-[10px] font-semibold text-[#2447D8]">
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                        Flip
                      </span>
                    </div>
                  </button>
                </div>
              ) : (
                <div
                  className={cn(
                    'flex min-h-[136px] flex-col justify-between rounded-lg border p-3.5',
                    isNight
                      ? 'border-[#5C85FF]/55 bg-[#14213D] text-white'
                      : 'border-[#2447D8]/40 bg-white text-[#14213D]'
                  )}
                >
                  <div>
                    <div className="text-[10px] font-semibold tracking-wider text-[#2447D8] uppercase">
                      Back of card · {cert.issuer}
                    </div>
                    <div className="font-display mt-1 text-sm font-bold">{cert.title}</div>
                    <p
                      className={cn(
                        'mt-1 text-xs leading-relaxed',
                        isNight ? 'text-[#C9D6F2]/80' : 'text-[#14213D]/70'
                      )}
                    >
                      Opens the official verification page in a new tab.
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {cert.verifyUrl && (
                      <a
                        href={cert.verifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setVerifiedAny(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#2447D8] bg-[#2447D8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1C38B2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
                      >
                        <span>Verify certificate</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleFlip(cert.id)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
                        isNight
                          ? 'border-[#C9D6F2]/25 bg-[#0C1426] text-[#F3F6FB]'
                          : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D]'
                      )}
                    >
                      <RotateCw className="h-3 w-3" aria-hidden="true" />
                      <span>Flip back</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={handleReset}
          className={cn(
            'inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
            isNight
              ? 'border-[#C9D6F2]/24 bg-[#0C1426] text-[#F3F6FB] hover:border-[#5C85FF]'
              : 'border-[#C9D6F2] bg-white text-[#14213D] hover:border-[#2447D8]'
          )}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <p className={cn('mt-3 text-xs font-semibold', isNight ? 'text-[#9EB7FF]' : 'text-[#2447D8]')}>
        Every credential links directly to proof you can check yourself.
      </p>

      <div className="mt-3">
        <button
          type="button"
          aria-expanded={showTech}
          onClick={() => setShowTech((p) => !p)}
          className={cn(
            'inline-flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
            isNight
              ? 'border-[#C9D6F2]/20 bg-[#0C1426]/80 text-[#DCE6F8] hover:border-[#5C85FF]'
              : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D] hover:border-[#2447D8]'
          )}
        >
          <span>How it works</span>
          {showTech ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {showTech && (
          <div className="mt-2 rounded-xl border border-[#14213D] bg-[#14213D] p-3 text-xs leading-relaxed text-[#C9D6F2]">
            AWS opens the official Credly badge verification page. IIT Kharagpur opens the hosted certificate document in a new tab with <code className="text-white">rel=&quot;noopener noreferrer&quot;</code>.
          </div>
        )}
      </div>
    </section>
  );
}
