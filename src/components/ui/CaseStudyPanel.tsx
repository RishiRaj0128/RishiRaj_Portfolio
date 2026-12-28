import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Layers, Maximize2, X } from 'lucide-react';
import { type BladeItem, type FailurePhase } from '../../data/rackData';
import { FailureLab, type SimulationRunState } from './FailureLab';
import { AnimatedTabs, type TabItem } from './lib/AnimatedTabs';
import { NumberTicker } from './lib/NumberTicker';
import { ActionButton } from './lib/ActionButton';
import {
  isProofFileAvailable,
  proofBadgeLabel,
  ProofGallery,
  ProofLightbox,
  resolveProofUrl,
  type LightboxImage,
} from './ProofGallery';
import { cn } from '../../lib/utils';

const LazyCineBookDemo = lazy(() =>
  import('./demos/CineBookDemo').then((m) => ({ default: m.CineBookDemo }))
);
const LazyUrlShortenerDemo = lazy(() =>
  import('./demos/UrlShortenerDemo').then((m) => ({ default: m.UrlShortenerDemo }))
);
const LazyMessageBrokerDemo = lazy(() =>
  import('./demos/MessageBrokerDemo').then((m) => ({ default: m.MessageBrokerDemo }))
);
const LazyCertificationsDemo = lazy(() =>
  import('./demos/CertificationsDemo').then((m) => ({ default: m.CertificationsDemo }))
);

type PanelTab = 'overview' | 'demo' | 'parts' | 'lab';

interface CaseStudyPanelProps {
  blade: BladeItem | null;
  onClose: () => void;
  isNight: boolean;
  isExploded: boolean;
  selectedPartId: string | null;
  onToggleExplode: () => void;
  onSelectPart: (partId: string) => void;
  focusFailureLabToken?: number;
  simulationRunState: SimulationRunState;
  simulationPhase: FailurePhase;
  simulationVisibleCount: number;
  reducedMotion: boolean;
  onRunSimulation: () => void;
  onStopSimulation: () => void;
  onReplaySimulation: () => void;
  onDemoStatusChange?: (phase: FailurePhase) => void;
}

function parseNumericMetric(value: string): { num: number; prefix: string; suffix: string } | null {
  const m = value.match(/^([^\d]*)(\d+)(.*)$/);
  if (!m) return null;
  return { prefix: m[1], num: Number(m[2]), suffix: m[3] };
}

export function CaseStudyPanel({
  blade,
  onClose,
  isNight,
  isExploded,
  selectedPartId,
  onToggleExplode,
  onSelectPart,
  focusFailureLabToken = 0,
  simulationRunState,
  simulationPhase,
  simulationVisibleCount,
  reducedMotion,
  onRunSimulation,
  onStopSimulation,
  onReplaySimulation,
  onDemoStatusChange,
}: CaseStudyPanelProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const lightboxReturnRef = useRef<HTMLElement | null>(null);
  const lastTokenRef = useRef(0);
  const [activeTab, setActiveTab] = useState<PanelTab>('overview');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const hasParts = Boolean(blade?.parts && blade.parts.length > 0);
  const hasLab = Boolean(blade?.failureScenario);
  const hasInteractiveDemo = Boolean(blade?.implemented);
  const demoButtonLabel =
    blade?.id === 'cinebook'
      ? 'Seat lock demo'
      : blade?.id === 'url-shortener'
        ? 'Try link fallback'
        : blade?.id === 'message-broker'
          ? 'Try crash demo'
          : 'Flip & verify';

  const lightboxImages = useMemo<LightboxImage[]>(() => {
    if (!blade) return [];
    if (blade.certificates) {
      return blade.certificates
        .filter((cert) => cert.imagePath && isProofFileAvailable(cert.imagePath))
        .map((cert) => ({
          url: resolveProofUrl(cert.imagePath!),
          alt: cert.imageAlt || cert.title,
          caption: cert.standing ? `${cert.title} (${cert.standing})` : cert.title,
          badge: cert.issuer,
        }));
    }
    if (blade.proofMedia) {
      return blade.proofMedia
        .filter((item) => isProofFileAvailable(item.path))
        .map((item) => ({
          url: resolveProofUrl(item.path),
          alt: item.alt,
          caption: item.caption,
          badge: proofBadgeLabel(item.kind, Boolean(blade.demoUrl)),
        }));
    }
    return [];
  }, [blade]);

  const closeLightbox = () => {
    setLightboxIndex(null);
    const trigger = lightboxReturnRef.current;
    if (trigger) {
      requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
    }
  };

  const isCertifications = blade?.kind === 'certifications';

  const tabs = useMemo<TabItem<PanelTab>[]>(() => {
    const list: TabItem<PanelTab>[] = [
      { id: 'overview', label: isCertifications ? 'Certificates' : 'Overview' },
    ];
    if (hasInteractiveDemo) list.push({ id: 'demo', label: 'Try it' });
    if (hasParts) list.push({ id: 'parts', label: 'Parts' });
    if (hasLab) list.push({ id: 'lab', label: 'Failure Lab' });
    return list;
  }, [hasInteractiveDemo, hasParts, hasLab, isCertifications]);

  // Reset tab & lightbox cleanly when switching blades
  useEffect(() => {
    setActiveTab('overview');
    setLightboxIndex(null);
  }, [blade?.id]);

  // Switch to Parts tab whenever user clicks a 3D part directly
  useEffect(() => {
    if (selectedPartId && hasParts) {
      setActiveTab('parts');
    }
  }, [selectedPartId, hasParts]);

  // Switch to Failure Lab tab when jumped from Ctrl+K
  useEffect(() => {
    if (!blade) return;
    if (focusFailureLabToken !== lastTokenRef.current) {
      lastTokenRef.current = focusFailureLabToken;
      if (hasLab) setActiveTab('lab');
      requestAnimationFrame(() => {
        const el = document.getElementById('failure-lab-section');
        if (el) {
          el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
          el.focus({ preventScroll: true });
        }
      });
      return;
    }
    closeRef.current?.focus({ preventScroll: true });
  }, [blade, focusFailureLabToken, hasLab, reducedMotion]);

  if (!blade) return null;

  const hasLinks = Boolean(blade.githubUrl || blade.demoUrl);
  const selectedPart =
    blade.parts?.find((p) => p.id === selectedPartId) ?? blade.parts?.[0] ?? null;

  const handleTabChange = (nextTab: PanelTab) => {
    if (activeTab === 'demo' && nextTab !== 'demo') {
      onDemoStatusChange?.('idle');
    }
    setActiveTab(nextTab);
    if (nextTab === 'parts' && hasParts && !isExploded) {
      onToggleExplode();
    } else if (nextTab !== 'parts' && isExploded) {
      onToggleExplode();
    }
  };

  return (
    <aside
      id="case-study-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby="case-study-title"
      className={cn(
        'relative z-30 mx-4 mt-4 mb-2 max-w-full overflow-hidden rounded-2xl border shadow-[0_24px_60px_rgba(20,33,61,0.16)] backdrop-blur-xl',
        'md:pointer-events-auto md:fixed md:right-7 md:top-[5.5rem] md:bottom-[5.25rem] md:mx-0 md:my-0 md:w-[410px]',
        isNight
          ? 'border-[#C9D6F2]/22 bg-[#111B33]/92 text-[#F3F6FB]'
          : 'border-[#C9D6F2] bg-white/92 text-[#14213D]'
      )}
    >
      <div className="panel-scroll flex h-full flex-col md:overflow-y-auto">
        <div
          className={cn(
            'h-1 w-full shrink-0 transition-colors',
            simulationPhase === 'fault' ? 'bg-[#E8457C]' : 'bg-[#2447D8]'
          )}
          aria-hidden="true"
        />

        <div className="p-5 sm:p-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div
                className={cn(
                  'flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase',
                  isNight ? 'text-[#C9D6F2]/72' : 'text-[#14213D]/62'
                )}
              >
                <span
                  className={cn(
                    'h-2 w-2 shrink-0 rounded-full',
                    simulationPhase === 'fault' ? 'bg-[#E8457C]' : 'bg-[#2447D8]'
                  )}
                  aria-hidden="true"
                />
                <span>
                  Blade {blade.code} / 04 ·{' '}
                  {simulationPhase === 'fault'
                    ? 'Fault (sim)'
                    : simulationPhase === 'recovered'
                      ? 'Recovered'
                      : blade.statusLabel}
                </span>
              </div>
              <h2
                id="case-study-title"
                className="font-display mt-1 text-3xl font-bold tracking-tight sm:text-4xl"
              >
                {blade.title}
              </h2>
              {blade.period && (
                <p
                  className={cn(
                    'mt-0.5 text-xs font-medium',
                    isNight ? 'text-[#C9D6F2]/65' : 'text-[#14213D]/60'
                  )}
                >
                  {blade.period.label}
                </p>
              )}
            </div>

            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close case study"
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2',
                isNight
                  ? 'border-[#C9D6F2]/24 bg-[#0C1426] text-[#F3F6FB] hover:border-[#2447D8] hover:bg-[#2447D8]'
                  : 'border-[#14213D]/20 bg-[#F3F6FB] text-[#14213D] hover:border-[#2447D8] hover:bg-[#2447D8] hover:text-white'
              )}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>

          {/* Primary Actions: GitHub / Demo / Explode parts */}
          {(hasLinks || hasParts) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {blade.githubUrl && (
                <a
                  href={blade.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#14213D] bg-[#14213D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#2447D8] hover:bg-[#2447D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
                >
                  <span>GitHub</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
              {blade.demoUrl && (
                <a
                  href={blade.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#2447D8] bg-[#F3F6FB] px-3.5 py-2 text-xs font-semibold text-[#2447D8] transition-colors hover:bg-[#2447D8] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
                >
                  <span>Live Demo</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
              {hasInteractiveDemo && (
                <ActionButton
                  variant={activeTab === 'demo' ? 'primary' : 'ghost'}
                  reducedMotion={reducedMotion}
                  aria-pressed={activeTab === 'demo'}
                  onClick={() => handleTabChange(activeTab === 'demo' ? 'overview' : 'demo')}
                >
                  <span>{demoButtonLabel}</span>
                </ActionButton>
              )}
              {hasParts && (
                <ActionButton
                  variant={isExploded ? 'primary' : 'ghost'}
                  reducedMotion={reducedMotion}
                  aria-pressed={isExploded}
                  onClick={() => {
                    onToggleExplode();
                    if (!isExploded) setActiveTab('parts');
                  }}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isExploded ? 'Assemble parts' : 'Explode parts'}</span>
                </ActionButton>
              )}
            </div>
          )}

          {/* Large Display Metrics (Magic UI Number Ticker) */}
          <div className="mt-5 grid grid-cols-3 gap-2">
            {blade.metrics.map((metric) => {
              const parsed = parseNumericMetric(metric.value);
              return (
                <div
                  key={metric.label}
                  className={cn(
                    'min-w-0 rounded-xl border p-2.5 sm:p-3',
                    isNight
                      ? 'border-[#C9D6F2]/18 bg-[#0C1426]/75'
                      : 'border-[#C9D6F2] bg-[#F3F6FB]'
                  )}
                >
                  <div className="font-display text-lg font-bold leading-tight whitespace-nowrap text-[#2447D8] sm:text-xl">
                    {parsed ? (
                      <NumberTicker
                        value={parsed.num}
                        prefix={parsed.prefix}
                        suffix={parsed.suffix}
                        reducedMotion={reducedMotion}
                      />
                    ) : (
                      metric.value
                    )}
                  </div>
                  <div
                    className={cn(
                      'mt-1 text-[11px] leading-snug font-medium',
                      isNight ? 'text-[#C9D6F2]/75' : 'text-[#14213D]/72'
                    )}
                  >
                    {metric.label}
                  </div>
                </div>
              );
            })}
          </div>

          {/* SmoothUI Animated Tabs */}
          {tabs.length > 1 && (
            <AnimatedTabs
              tabs={tabs}
              activeTab={activeTab}
              onChange={handleTabChange}
              isNight={isNight}
              className="mt-5"
            />
          )}

          {/* === TAB CONTENT === */}
          {activeTab === 'overview' && (
            <>
              {!isCertifications && (
                <dl className="mt-5 space-y-4">
                  {blade.sections.map((section, idx) => (
                    <div
                      key={section.heading}
                      className={
                        idx > 0
                          ? isNight
                            ? 'border-t border-[#C9D6F2]/15 pt-4'
                            : 'border-t border-[#C9D6F2]/70 pt-4'
                          : undefined
                      }
                    >
                      <dt
                        className={cn(
                          'flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase',
                          isNight ? 'text-[#C9D6F2]/62' : 'text-[#14213D]/55'
                        )}
                      >
                        <span>{section.heading}</span>
                        {section.badge && (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-normal normal-case',
                              isNight
                                ? 'border-[#C9D6F2]/25 bg-[#0C1426] text-[#F3F6FB]'
                                : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D]/78'
                            )}
                          >
                            <span
                              className={cn(
                                'h-1.5 w-1.5 rounded-full',
                                section.badge.tone === 'coral' ? 'bg-[#E8457C]' : 'bg-[#2447D8]'
                              )}
                              aria-hidden="true"
                            />
                            {section.badge.label}
                          </span>
                        )}
                      </dt>
                      <dd className="mt-1 text-[15px] leading-relaxed">
                        <p className={section.badge ? 'font-medium' : undefined}>{section.body}</p>
                        {section.tags && section.tags.length > 0 && (
                          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Technologies">
                            {section.tags.map((tag) => (
                              <li
                                key={tag}
                                className={cn(
                                  'rounded-lg border px-2.5 py-0.5 text-xs font-semibold',
                                  isNight
                                    ? 'border-[#C9D6F2]/22 bg-[#0C1426] text-[#F3F6FB]'
                                    : 'border-[#C9D6F2] bg-white text-[#14213D]'
                                )}
                              >
                                {tag}
                              </li>
                            ))}
                          </ul>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {/* Project Proof Gallery (auto-hidden when no real files exist in public/proof/) */}
              {!isCertifications && blade.proofMedia && blade.proofMedia.length > 0 && (
                <ProofGallery
                  items={blade.proofMedia}
                  hasLiveDemo={Boolean(blade.demoUrl)}
                  isNight={isNight}
                  onOpenLightbox={(idx, trigger) => {
                    lightboxReturnRef.current = trigger;
                    setLightboxIndex(idx);
                  }}
                />
              )}

              {/* Certificate Proof Cards (images and verify links hidden individually when missing) */}
              {blade.certificates && blade.certificates.length > 0 && (
                <section aria-label="Certificates" className="mt-4 space-y-3">
                  {blade.certificates.map((cert) => {
                    const hasImage = Boolean(cert.imagePath && isProofFileAvailable(cert.imagePath));
                    const imgIndex = hasImage
                      ? lightboxImages.findIndex((img) => img.url === resolveProofUrl(cert.imagePath!))
                      : -1;
                    const cardBody = (
                      <>
                        {hasImage && (
                          <img
                            src={resolveProofUrl(cert.imagePath!)}
                            alt={cert.imageAlt || cert.title}
                            loading="lazy"
                            className="h-auto w-full rounded-lg border border-[#C9D6F2]/60 object-contain"
                          />
                        )}
                        <div className={cn(hasImage && 'mt-2.5')}>
                          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-wider uppercase text-[#2447D8]">
                            <span>{cert.issuer}</span>
                            {cert.standing && (
                              <span className={isNight ? 'text-[#C9D6F2]/80' : 'text-[#14213D]/70'}>
                                {cert.standing}
                              </span>
                            )}
                          </div>
                          <div className="font-display mt-1 text-sm font-semibold leading-snug">
                            {cert.title}
                          </div>
                        </div>
                      </>
                    );

                    return (
                      <div
                        key={cert.id}
                        className={cn(
                          'rounded-xl border p-3 transition-colors',
                          isNight
                            ? 'border-[#C9D6F2]/20 bg-[#0C1426]/80 hover:border-[#5C85FF]/60'
                            : 'border-[#C9D6F2] bg-[#F3F6FB] hover:border-[#2447D8]/50'
                        )}
                      >
                        {cert.verifyUrl ? (
                          <a
                            href={cert.verifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
                          >
                            {cardBody}
                          </a>
                        ) : (
                          <div>{cardBody}</div>
                        )}

                        {(cert.verifyUrl || hasImage) && (
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {cert.verifyUrl && (
                              <a
                                href={cert.verifyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#2447D8] bg-[#2447D8] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1C38B2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
                              >
                                <span>Verify certificate</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            )}
                            {hasImage && imgIndex >= 0 && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  lightboxReturnRef.current = event.currentTarget;
                                  setLightboxIndex(imgIndex);
                                }}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold',
                                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
                                  isNight
                                    ? 'border-[#C9D6F2]/24 bg-[#14213D] text-[#F3F6FB] hover:border-[#2447D8]'
                                    : 'border-[#C9D6F2] bg-white text-[#14213D] hover:border-[#2447D8]'
                                )}
                              >
                                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                                <span>Enlarge</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>
              )}
            </>
          )}

          {activeTab === 'demo' && (
            <Suspense
              fallback={
                <div className="mt-5 rounded-xl border border-[#C9D6F2]/60 p-4 text-center text-xs font-medium opacity-70">
                  Loading interactive demo…
                </div>
              }
            >
              {blade.id === 'cinebook' && (
                <LazyCineBookDemo
                  isNight={isNight}
                  reducedMotion={reducedMotion}
                  onStatusChange={onDemoStatusChange}
                />
              )}
              {blade.id === 'url-shortener' && (
                <LazyUrlShortenerDemo
                  isNight={isNight}
                  reducedMotion={reducedMotion}
                  onStatusChange={onDemoStatusChange}
                />
              )}
              {blade.id === 'message-broker' && (
                <LazyMessageBrokerDemo
                  isNight={isNight}
                  reducedMotion={reducedMotion}
                  onStatusChange={onDemoStatusChange}
                />
              )}
              {blade.id === 'certifications' && blade.certificates && (
                <LazyCertificationsDemo
                  certificates={blade.certificates}
                  isNight={isNight}
                  reducedMotion={reducedMotion}
                />
              )}
            </Suspense>
          )}

          {activeTab === 'parts' && hasParts && blade.parts && (
            <div className="mt-5">
              <p
                className={cn(
                  'text-xs leading-relaxed',
                  isNight ? 'text-[#C9D6F2]/75' : 'text-[#14213D]/68'
                )}
              >
                Select any module below (or click it in the exploded 3D blade) to inspect what it does.
              </p>

              <ul className="mt-3 grid grid-cols-2 gap-2" aria-label="Blade parts">
                {blade.parts.map((part) => {
                  const isActive = selectedPart?.id === part.id;
                  return (
                    <li key={part.id}>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onSelectPart(part.id)}
                        className={cn(
                          'w-full rounded-xl border px-3 py-2 text-left',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-1',
                          isActive
                            ? 'border-[#2447D8] bg-[#2447D8] text-white shadow-[0_6px_14px_rgba(36,71,216,0.28)]'
                            : isNight
                              ? 'border-[#C9D6F2]/20 bg-[#0C1426] text-[#F3F6FB] hover:border-[#2447D8]'
                              : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D] hover:border-[#2447D8]'
                        )}
                      >
                        <div className="font-display text-xs font-semibold">{part.name}</div>
                        <div
                          className={cn(
                            'text-[10px]',
                            isActive
                              ? 'text-white/80'
                              : isNight
                                ? 'text-[#C9D6F2]/60'
                                : 'text-[#14213D]/55'
                          )}
                        >
                          {part.role}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {selectedPart && (
                <div
                  role="region"
                  aria-live="polite"
                  className={cn(
                    'mt-3 rounded-xl border p-3.5',
                    isNight
                      ? 'border-[#2447D8]/45 bg-[#0C1426]'
                      : 'border-[#2447D8]/30 bg-[#F3F6FB]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-[#2447D8]">
                      {selectedPart.name}
                    </span>
                    <span
                      className={cn(
                        'text-[10px] font-semibold tracking-wider uppercase',
                        isNight ? 'text-[#C9D6F2]/60' : 'text-[#14213D]/55'
                      )}
                    >
                      {selectedPart.role}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed">{selectedPart.detail}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'lab' && blade.failureScenario && (
            <FailureLab
              scenario={blade.failureScenario}
              runState={simulationRunState}
              phase={simulationPhase}
              visibleCount={simulationVisibleCount}
              reducedMotion={reducedMotion}
              isNight={isNight}
              onRun={onRunSimulation}
              onStop={onStopSimulation}
              onReplay={onReplaySimulation}
            />
          )}

          {/* Footer hint */}
          <div
            className={cn(
              'mt-5 flex items-center justify-between border-t pt-3.5 text-xs',
              isNight
                ? 'border-[#C9D6F2]/15 text-[#C9D6F2]/60'
                : 'border-[#C9D6F2]/70 text-[#14213D]/58'
            )}
          >
            <span>Close to retract blade</span>
            <span className="hidden items-center gap-1.5 md:inline-flex">
              <kbd
                className={cn(
                  'rounded border px-1.5 py-0.5 text-[10px] font-semibold',
                  isNight
                    ? 'border-[#C9D6F2]/25 bg-[#0C1426] text-[#C9D6F2]'
                    : 'border-[#C9D6F2] bg-[#F3F6FB] text-[#14213D]/70'
                )}
              >
                Esc
              </kbd>
              <span>to close</span>
            </span>
          </div>
        </div>
      </div>

      <ProofLightbox
        images={lightboxImages}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={closeLightbox}
      />
    </aside>
  );
}
