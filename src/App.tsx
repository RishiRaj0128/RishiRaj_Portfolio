import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Home,
  Keyboard,
  Mail,
  RotateCcw,
  Search,
  Server,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { type BladeId, type BladeItem, type FailurePhase, BLADES, CONTACT_LINKS, PROFILE } from './data/rackData';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useWebGLSupport } from './hooks/useWebGLSupport';
import { useLatestCommit } from './hooks/useLatestCommit';
import { RackErrorBoundary } from './components/rack/RackErrorBoundary';
import { CaseStudyPanel } from './components/ui/CaseStudyPanel';
import { type SimulationRunState } from './components/ui/FailureLab';
import { ProjectTimeline } from './components/ui/ProjectTimeline';
import { ContactSection } from './components/ui/ContactSection';
import { FallbackRack2D } from './components/ui/FallbackRack2D';
import { StatusStrip } from './components/ui/StatusStrip';
import { OpeningSequence } from './components/ui/OpeningSequence';
import { ShortcutsModal } from './components/ui/ShortcutsModal';
import { soundEngine, type SoundStatus } from './lib/soundEngine';
import { QuickJumpMenu } from './components/ui/QuickJumpMenu';
import { DotPattern } from './components/ui/lib/DotPattern';
import { DockButton, FloatingDock } from './components/ui/lib/FloatingDock';
import { ThemeToggle } from './components/ui/lib/ThemeToggle';
import { ActionButton } from './components/ui/lib/ActionButton';
import { ScrollRail } from './components/ui/ScrollRail';
import { cn } from './lib/utils';

const LazyRackScene = lazy(() => import('./components/rack/RackScene'));
const STEP_INTERVAL_MS = 1150;
const RESUME_URL = `${import.meta.env.BASE_URL}resume.pdf`;

function SceneLoadingPlaceholder({ isNight }: { isNight: boolean }) {
  return (
    <div
      className="flex h-full w-full items-center justify-center px-6"
      role="status"
      aria-live="polite"
      aria-label="Loading 3D server room"
    >
      <div
        className={cn(
          'flex w-48 flex-col gap-2.5 rounded-2xl border-[5px] p-3 md:w-64 md:gap-3 md:p-4',
          isNight
            ? 'border-[#C9D6F2]/25 bg-[#14213D]/60'
            : 'border-[#14213D]/18 bg-[#C9D6F2]/25'
        )}
      >
        <div className="h-3 rounded bg-[#2447D8]/30" />
        <div className="h-9 rounded-lg border border-[#2447D8]/30 bg-white/75" />
        <div className="h-9 rounded-lg bg-[#C9D6F2]/40" />
        <div className="h-9 rounded-lg bg-[#C9D6F2]/35" />
        <div className="h-9 rounded-lg bg-[#C9D6F2]/30" />
        <span className="mt-1 text-center text-[11px] font-medium text-[#14213D]/60">
          Loading server room…
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const reducedMotion = useReducedMotion();
  const { supported, contextLost } = useWebGLSupport();
  const latestCommit = useLatestCommit();

  const [showOpening, setShowOpening] = useState<boolean>(() => !reducedMotion);
  const [openingRunId, setOpeningRunId] = useState(0);
  const [rackReady, setRackReady] = useState(false);
  const [force2DFallback, setForce2DFallback] = useState(false);
  const [soundStatus, setSoundStatus] = useState<SoundStatus>('pending');
  const [isNight, setIsNight] = useState(false);
  const [activeBladeId, setActiveBladeId] = useState<BladeId | null>(null);
  const [hoveredBladeId, setHoveredBladeId] = useState<BladeId | null>(null);
  const [explodedBladeId, setExplodedBladeId] = useState<BladeId | null>(null);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [cameraSection, setCameraSection] = useState(0); // 0=hero room, 1..4=blades, 5=contact
  const [resetViewToken, setResetViewToken] = useState(0);

  const [showTimelineDrawer, setShowTimelineDrawer] = useState(false);
  const [showContactDrawer, setShowContactDrawer] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [focusFailureLabToken, setFocusFailureLabToken] = useState(0);

  // Failure Lab simulation state
  const [simRunState, setSimRunState] = useState<SimulationRunState>('idle');
  const [simPhase, setSimPhase] = useState<FailurePhase>('idle');
  const [simVisibleCount, setSimVisibleCount] = useState(0);

  const shortcutsReturnFocusRef = useRef<HTMLElement | null>(null);
  const quickJumpReturnFocusRef = useRef<HTMLElement | null>(null);
  const simTimersRef = useRef<number[]>([]);
  const wheelLockRef = useRef(0);

  const activeBlade =
    BLADES.find((blade) => blade.id === activeBladeId && blade.implemented) ?? null;
  const hoveredBlade = BLADES.find((blade) => blade.id === hoveredBladeId) ?? null;

  const clearSimTimers = useCallback(() => {
    for (const id of simTimersRef.current) window.clearTimeout(id);
    simTimersRef.current = [];
  }, []);

  const resetSimulation = useCallback(() => {
    clearSimTimers();
    setSimRunState('idle');
    setSimPhase('idle');
    setSimVisibleCount(0);
  }, [clearSimTimers]);

  const stopSimulation = useCallback(() => {
    clearSimTimers();
    setSimRunState('stopped');
    setSimPhase('idle');
  }, [clearSimTimers]);

  const startSimulation = useCallback(
    (blade: BladeItem | null) => {
      if (!blade?.failureScenario) return;
      const steps = blade.failureScenario.steps;
      clearSimTimers();
      if (reducedMotion) {
        setSimVisibleCount(steps.length);
        setSimPhase('recovered');
        setSimRunState('complete');
        return;
      }
      setSimRunState('running');
      setSimVisibleCount(1);
      setSimPhase(steps[0].phase);
      if (steps[0].phase === 'fault') soundEngine.playFault();
      else soundEngine.playRecover();
      steps.slice(1).forEach((step, idx) => {
        const stepNumber = idx + 2;
        const id = window.setTimeout(() => {
          setSimVisibleCount(stepNumber);
          setSimPhase(step.phase);
          if (step.phase === 'fault') soundEngine.playFault();
          else if (step.phase === 'recovered') soundEngine.playRecover();
          if (stepNumber === steps.length) setSimRunState('complete');
        }, (idx + 1) * STEP_INTERVAL_MS);
        simTimersRef.current.push(id);
      });
    },
    [clearSimTimers, reducedMotion]
  );

  // Subscribe to soundEngine state & attempt gentle autoplay ON by default (shows "Tap for sound" if blocked)
  useEffect(() => {
    const unsub = soundEngine.subscribe(setSoundStatus);
    void soundEngine.tryAutoStart(reducedMotion ? 'loop' : 'pad');
    return () => {
      unsub();
      clearSimTimers();
      soundEngine.dispose();
    };
  }, [clearSimTimers, reducedMotion]);

  // First tap, click, touch, or key press anywhere unlocks blocked audio (joining the current cue without restarting)
  useEffect(() => {
    if (soundStatus !== 'blocked') return;
    const unlock = (event: Event) => {
      if ((event.target as Element | null)?.closest('[data-sound-toggle]')) return;
      void soundEngine.unlockFromGesture();
    };
    const opts: AddEventListenerOptions = { passive: true, capture: true };
    window.addEventListener('pointerup', unlock, opts);
    window.addEventListener('touchend', unlock, opts);
    window.addEventListener('click', unlock, opts);
    window.addEventListener('keydown', unlock, opts);
    return () => {
      window.removeEventListener('pointerup', unlock, opts);
      window.removeEventListener('touchend', unlock, opts);
      window.removeEventListener('click', unlock, opts);
      window.removeEventListener('keydown', unlock, opts);
    };
  }, [soundStatus]);

  const handleToggleSound = useCallback(() => {
    void soundEngine.toggle(showOpening ? undefined : 'loop');
  }, [showOpening]);

  const handleReplayIntro = useCallback(() => {
    if (reducedMotion) return;
    setActiveBladeId(null);
    setShowTimelineDrawer(false);
    setShowContactDrawer(false);
    setCameraSection(0);
    setOpeningRunId((n) => n + 1);
    setShowOpening(true);
    soundEngine.setIntroCue('pad');
    if (soundStatus === 'blocked') {
      void soundEngine.unlockFromGesture();
    }
  }, [reducedMotion, soundStatus]);

  useEffect(() => {
    resetSimulation();
    setExplodedBladeId(null);
    setSelectedPartId(null);
  }, [activeBladeId, resetSimulation]);

  // Safety cap: if the 3D rack hasn't loaded within 4s (or WebGL unsupported), fall back cleanly to 2D rack
  useEffect(() => {
    if (!supported || contextLost) {
      setForce2DFallback(true);
      setRackReady(true);
      return;
    }
    if (rackReady) return;
    const timer = window.setTimeout(() => {
      setForce2DFallback(true);
      setRackReady(true);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [supported, contextLost, rackReady]);

  const handleRackReady = useCallback(() => {
    setRackReady(true);
  }, []);

  const handleOpeningComplete = useCallback(() => {
    setShowOpening(false);
  }, []);

  // Desktop scroll moves camera through sections (hero -> blades -> contact). Disabled during opening & reduced motion.
  useEffect(() => {
    if (reducedMotion || showOpening || quickJumpOpen || shortcutsOpen) return;
    const isDesktop = () => window.matchMedia('(min-width: 768px) and (pointer: fine)').matches;

    const onWheel = (event: WheelEvent) => {
      if (!isDesktop()) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('.panel-scroll, [role="dialog"], [role="listbox"]')) return;
      if (Math.abs(event.deltaY) < 28) return;
      const now = Date.now();
      if (now - wheelLockRef.current < 480) return;
      wheelLockRef.current = now;

      const dir = event.deltaY > 0 ? 1 : -1;
      setCameraSection((prev) => {
        const next = Math.max(0, Math.min(5, prev + dir));
        if (next === 5) {
          setShowContactDrawer(true);
        } else if (prev === 5 && next < 5) {
          setShowContactDrawer(false);
        }
        return next;
      });
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [reducedMotion, showOpening, quickJumpOpen, shortcutsOpen]);

  const handleToggleBlade = useCallback(
    (blade: BladeItem) => {
      if (!blade.implemented) return;
      soundEngine.playBladePull();
      clearSimTimers();
      setShowTimelineDrawer(false);
      setShowContactDrawer(false);
      setActiveBladeId((prev) => {
        if (prev === blade.id) {
          setCameraSection(0);
          return null;
        }
        setCameraSection(blade.slot);
        return blade.id;
      });
    },
    [clearSimTimers]
  );

  const handleCloseBlade = useCallback(() => {
    clearSimTimers();
    setActiveBladeId(null);
    setExplodedBladeId(null);
    setSelectedPartId(null);
    setCameraSection(0);
  }, [clearSimTimers]);

  const handleResetView = useCallback(() => {
    setCameraSection(activeBlade ? activeBlade.slot : 0);
    setResetViewToken((t) => t + 1);
  }, [activeBlade]);

  const handleToggleExplode = useCallback(() => {
    if (!activeBlade?.parts) return;
    setExplodedBladeId((prev) => {
      const next = prev === activeBlade.id ? null : activeBlade.id;
      if (next && !selectedPartId) {
        setSelectedPartId(activeBlade.parts![0].id);
      }
      return next;
    });
  }, [activeBlade, selectedPartId]);

  const handleSelectPart = useCallback(
    (partId: string) => {
      if (!activeBlade?.parts) return;
      if (explodedBladeId !== activeBlade.id) {
        setExplodedBladeId(activeBlade.id);
      }
      setSelectedPartId(partId);
    },
    [activeBlade, explodedBladeId]
  );

  const openQuickJump = useCallback(() => {
    quickJumpReturnFocusRef.current = document.activeElement as HTMLElement | null;
    setShortcutsOpen(false);
    setQuickJumpOpen(true);
  }, []);

  const closeQuickJump = useCallback(() => {
    setQuickJumpOpen(false);
    const el = quickJumpReturnFocusRef.current;
    if (el) requestAnimationFrame(() => el.focus({ preventScroll: true }));
  }, []);

  const openShortcuts = useCallback(() => {
    shortcutsReturnFocusRef.current = document.activeElement as HTMLElement | null;
    setShortcutsOpen(true);
  }, []);

  const closeShortcuts = useCallback(() => {
    setShortcutsOpen(false);
    const el = shortcutsReturnFocusRef.current;
    if (el) requestAnimationFrame(() => el.focus({ preventScroll: true }));
  }, []);

  const handleJumpOpenBlade = useCallback(
    (bladeId: BladeId) => {
      const target = BLADES.find((b) => b.id === bladeId);
      if (!target) return;
      clearSimTimers();
      setShowTimelineDrawer(false);
      setShowContactDrawer(false);
      setActiveBladeId(bladeId);
      setCameraSection(target.slot);
    },
    [clearSimTimers]
  );

  const handleJumpOpenFailureLab = useCallback(
    (bladeId: BladeId) => {
      handleJumpOpenBlade(bladeId);
      setFocusFailureLabToken((prev) => prev + 1);
    },
    [handleJumpOpenBlade]
  );

  const handleJumpToProjects = useCallback(() => {
    setActiveBladeId(null);
    setShowContactDrawer(false);
    setShowTimelineDrawer(true);
    setCameraSection(0);
  }, []);

  const handleJumpToContact = useCallback(() => {
    setActiveBladeId(null);
    setShowTimelineDrawer(false);
    setShowContactDrawer(true);
    setCameraSection(5);
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    if (showOpening) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (quickJumpOpen) closeQuickJump();
        else openQuickJump();
        return;
      }
      if (quickJumpOpen) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === '?' || (event.key === '/' && event.shiftKey)) {
        event.preventDefault();
        if (shortcutsOpen) closeShortcuts();
        else openShortcuts();
        return;
      }
      if (event.key === 'Escape') {
        if (shortcutsOpen) closeShortcuts();
        else if (activeBladeId) handleCloseBlade();
        else if (showTimelineDrawer) setShowTimelineDrawer(false);
        else if (showContactDrawer) {
          setShowContactDrawer(false);
          setCameraSection(0);
        }
        return;
      }
      if (shortcutsOpen) return;
      const slot = Number(event.key);
      if (/^[1-9]$/.test(event.key) && slot >= 1 && slot <= BLADES.length) {
        const blade = BLADES[slot - 1];
        if (blade?.implemented) {
          handleToggleBlade(blade);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showOpening,
    quickJumpOpen,
    shortcutsOpen,
    activeBladeId,
    showTimelineDrawer,
    showContactDrawer,
    openQuickJump,
    closeQuickJump,
    openShortcuts,
    closeShortcuts,
    handleCloseBlade,
    handleToggleBlade,
  ]);

  const fallbackUI = (
    <FallbackRack2D
      activeBladeId={activeBladeId}
      failureBladeId={activeBladeId}
      failurePhase={simPhase}
      onToggleBlade={handleToggleBlade}
      reason={contextLost ? 'context-lost' : 'unsupported'}
    />
  );

  const stageSectionLabel =
    cameraSection === 0
      ? 'Room'
      : cameraSection === 5
        ? 'Contact'
        : `Bay 0${cameraSection}`;

  return (
      <div
        id="rack-stage"
        className={cn(
          'relative flex min-h-screen w-full max-w-full flex-col overflow-x-clip md:block md:h-[100svh] md:overflow-hidden',
          isNight ? 'studio-backdrop-night text-[#F3F6FB]' : 'studio-backdrop text-[#14213D]'
        )}
        style={{ color: isNight ? '#F3F6FB' : '#14213D' }}
      >
        <DotPattern isNight={isNight} />

        {/* Quiet Brittany-Chiang-style scroll progress rail (desktop only, scoped to rack stage) */}
        <ScrollRail
          activeSection={cameraSection}
          activeBladeId={activeBladeId}
          isNight={isNight}
          onSelectSection={(sec) => {
            if (sec === 0) {
              handleCloseBlade();
              setShowContactDrawer(false);
              setShowTimelineDrawer(false);
              setCameraSection(0);
            } else if (sec === 5) {
              handleJumpToContact();
            } else {
              const target = BLADES[sec - 1];
              if (target) handleToggleBlade(target);
            }
          }}
        />

        {/* === SLIM FLOATING TOP BAR (scoped to rack stage) === */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-3 md:pointer-events-none md:absolute md:inset-x-0 md:top-0 md:px-8 md:py-5">
          <div className="pointer-events-auto flex items-center gap-2.5">
            <span
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-2.5 py-1 md:px-0 md:py-0',
                !isNight && 'bg-[#F3F8F8]/80 shadow-sm backdrop-blur-md md:bg-[#F3F8F8]/78 md:px-3 md:py-1'
              )}
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2447D8] shadow-[0_0_12px_rgba(36,71,216,0.75)]" aria-hidden="true" />
              <span
                className={cn(
                  'font-display text-base font-bold tracking-tight sm:text-lg',
                  isNight ? 'text-[#F3F6FB]' : 'text-[#14213D]'
                )}
              >
                {PROFILE.brand}
              </span>
            </span>
            <span
              className={cn(
                'hidden rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase sm:inline-flex',
                isNight
                  ? 'border-[#C9D6F2]/25 bg-[#14213D]/65 text-[#C9D6F2]'
                  : 'border-[#C9D6F2] bg-white/75 text-[#14213D]/70'
              )}
            >
              {stageSectionLabel}
            </span>
            {!reducedMotion && (
              <button
                type="button"
                onClick={handleReplayIntro}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
                  isNight
                    ? 'border-[#C9D6F2]/25 bg-[#14213D]/75 text-[#E5EEFF] hover:border-[#5C85FF] hover:bg-[#2447D8]'
                    : 'border-[#C9D6F2] bg-white/85 text-[#14213D] hover:border-[#2447D8] hover:text-[#2447D8]'
                )}
              >
                Replay intro
              </button>
            )}
          </div>

          <nav
            aria-label="Contact links and actions"
            className="pointer-events-auto flex items-center gap-1.5"
          >
            {__RESUME_AVAILABLE__ && (
              <a
                href={RESUME_URL}
                download="Rishi_Raj_Resume.pdf"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2447D8] bg-[#2447D8] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-[0_6px_16px_rgba(36,71,216,0.28)] transition-colors hover:bg-[#1C38B2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
              >
                Download résumé
              </a>
            )}
            <div
              className={cn(
                'flex items-center gap-0.5 rounded-full border px-1.5 py-1 text-xs font-medium backdrop-blur-xl sm:gap-1 sm:px-2.5',
                isNight
                  ? 'border-[#C9D6F2]/24 bg-[#14213D]/92 text-[#F3F6FB]'
                  : 'border-[#C9D6F2] bg-white/90 text-[#14213D] shadow-[0_6px_20px_rgba(20,33,61,0.06)]'
              )}
            >
              {CONTACT_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  className={cn(
                    'rounded-full px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
                    isNight
                      ? 'text-[#F3F6FB] hover:bg-white/15'
                      : 'text-[#14213D] hover:bg-[#C9D6F2]/40 hover:text-[#2447D8]'
                  )}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </nav>
        </header>

        {/* === FULL-SCREEN 3D SERVER ROOM === */}
        <main className="relative z-10 h-[50vh] min-h-[330px] max-h-[460px] w-full shrink-0 md:h-full md:max-h-none md:min-h-0">
          {supported && !contextLost && !force2DFallback ? (
            <RackErrorBoundary fallback={fallbackUI}>
              <Suspense fallback={<SceneLoadingPlaceholder isNight={isNight} />}>
                <LazyRackScene
                  activeBladeId={activeBladeId}
                  hoveredBladeId={hoveredBladeId}
                  failureBladeId={activeBladeId}
                  failurePhase={simPhase}
                  explodedBladeId={explodedBladeId}
                  selectedPartId={selectedPartId}
                  cameraSection={cameraSection}
                  resetViewToken={resetViewToken}
                  isNight={isNight}
                  onToggleBlade={handleToggleBlade}
                  onHoverBlade={setHoveredBladeId}
                  onSelectPart={handleSelectPart}
                  onBackgroundClick={handleCloseBlade}
                  onReady={handleRackReady}
                  introActive={showOpening}
                  reducedMotion={reducedMotion}
                />
              </Suspense>
            </RackErrorBoundary>
          ) : (
            fallbackUI
          )}

          {/* Floating blade name + one key fact on hover or focus */}
          {hoveredBlade && !activeBlade && (
            <div
              className={cn(
                'pointer-events-none absolute top-16 left-1/2 hidden -translate-x-1/2 items-center gap-2.5 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-xl md:flex',
                isNight
                  ? 'border-[#5C85FF]/40 bg-[#0C1426]/92 text-[#F3F6FB]'
                  : 'border-[#C9D6F2] bg-[#F5FAFA]/95 text-[#14213D]'
              )}
            >
              <span className="h-2 w-2 rounded-full bg-[#2447D8]" aria-hidden="true" />
              <span>
                {hoveredBlade.code} {hoveredBlade.title}
              </span>
              <span className={isNight ? 'text-[#9EB7FF]' : 'text-[#2447D8]'}>·</span>
              <span className={isNight ? 'text-[#DCE6F8]' : 'text-[#14213D]/85'}>
                {hoveredBlade.keyFact}
              </span>
            </div>
          )}
        </main>

        {/* === EDITORIAL OPENING HERO (cleanly visible when no panel occupies the left/center) === */}
        {!activeBlade && !showTimelineDrawer && (
          <section
            key="opening-hero"
            aria-label="Rack overview"
            className="relative z-20 px-4 pt-4 md:pointer-events-none md:absolute md:left-8 md:top-[44%] md:max-w-[26rem] md:-translate-y-1/2 md:px-0 md:pt-0 lg:left-[4.75rem]"
          >
              <div
                className={cn(
                  'pointer-events-auto rounded-3xl p-5 sm:p-6',
                  !isNight &&
                    'border border-white/70 bg-[#F4F9F9]/88 shadow-[0_16px_44px_rgba(20,33,61,0.12)] backdrop-blur-md'
                )}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={cn(
                      'relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 sm:h-16 sm:w-16',
                      isNight
                        ? 'ring-[#5C85FF]/50 shadow-[0_10px_28px_rgba(36,71,216,0.35)]'
                        : 'ring-white shadow-[0_10px_24px_rgba(20,33,61,0.18)]'
                    )}
                  >
                    <img
                      src={`${import.meta.env.BASE_URL}${PROFILE.photoPath}`}
                      alt={`Portrait of ${PROFILE.name}`}
                      width={64}
                      height={64}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex min-w-0 flex-col items-start">
                    <p
                      className={cn(
                        'inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] uppercase sm:text-xs',
                        isNight ? 'text-[#8AA8FF]' : 'text-[#2447D8]'
                      )}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
                      <span>{PROFILE.focusShort}</span>
                    </p>
                    {/* Fact-only telemetry pill */}
                    <p
                      className={cn(
                        'mt-1.5 inline-flex items-center gap-2 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md sm:px-3 sm:py-1 sm:text-xs',
                        isNight
                          ? 'border-[#C9D6F2]/24 bg-[#14213D]/80 text-[#E5EEFF]'
                          : 'border-[#C9D6F2] bg-white/85 text-[#14213D]'
                      )}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2447D8]" aria-hidden="true" />
                      <span>4U Rack · 3 Projects · 2 Certs</span>
                    </p>
                  </div>
                </div>

                <h1
                  className={cn(
                    'font-display mt-3 text-5xl font-bold leading-[0.94] tracking-[-0.03em] sm:text-6xl lg:text-[5.25rem]',
                    isNight ? 'text-[#F3F6FB]' : 'text-[#14213D]'
                  )}
                >
                  {PROFILE.name}
                </h1>

                {/* User headline presented as clean scannable chips */}
                <ul
                  aria-label="Specializations and credential"
                  className="mt-3.5 flex max-w-md flex-wrap gap-1.5"
                >
                  {PROFILE.headlineParts.map((part) => (
                    <li
                      key={part}
                      className={cn(
                        'rounded-lg border px-2.5 py-1 text-xs font-semibold leading-snug backdrop-blur-sm',
                        isNight
                          ? 'border-[#C9D6F2]/22 bg-[#14213D]/72 text-[#E5EEFF]'
                          : 'border-[#C9D6F2] bg-white/82 text-[#14213D]'
                      )}
                    >
                      {part}
                    </li>
                  ))}
                </ul>

                <p
                  className={cn(
                    'mt-3.5 max-w-sm text-sm leading-relaxed sm:text-[15px]',
                    isNight ? 'text-[#DCE6F8]' : 'text-[#14213D]/82'
                  )}
                >
                  {PROFILE.role}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <ActionButton
                    variant="primary"
                    reducedMotion={reducedMotion}
                    onClick={() => handleToggleBlade(BLADES[0])}
                  >
                    <Server className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Inspect CineBook</span>
                  </ActionButton>
                  <ActionButton
                    variant="ghost"
                    reducedMotion={reducedMotion}
                    onClick={() => setShowTimelineDrawer(true)}
                  >
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Projects 2026</span>
                  </ActionButton>
                </div>

                <p
                  className={cn(
                    'mt-5 hidden text-xs font-semibold md:block',
                    isNight ? 'text-[#C9D6F2]/60' : 'text-[#14213D]/80'
                  )}
                >
                  Drag rack to rotate · Scroll to tour · Keys 1–4 open blades
                </p>
              </div>
          </section>
        )}

        {/* === ON-DEMAND PROJECTS TIMELINE DRAWER (desktop toggle / always visible inline on mobile) === */}
        {showTimelineDrawer && !activeBlade && (
          <div
            key="timeline-drawer"
            className="relative z-20 mx-4 mt-4 md:pointer-events-auto md:absolute md:left-10 md:top-1/2 md:mx-0 md:mt-0 md:w-72 md:-translate-y-1/2 lg:left-24"
          >
            <div className="mb-2 flex justify-end md:justify-start">
              <button
                type="button"
                onClick={() => setShowTimelineDrawer(false)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition-colors',
                  isNight
                    ? 'border-[#C9D6F2]/25 bg-[#14213D]/80 text-[#F3F6FB]'
                    : 'border-[#C9D6F2] bg-white/85 text-[#14213D]'
                )}
              >
                ← Back to intro
              </button>
            </div>
            <ProjectTimeline activeBladeId={activeBladeId} onSelectBlade={handleToggleBlade} />
          </div>
        )}

        {/* === ON-DEMAND CASE STUDY PANEL (CineBook redesigned with Tabs & Exploded Parts!) === */}
        {activeBlade && (
          <CaseStudyPanel
            key={activeBlade.id}
            blade={activeBlade}
            onClose={handleCloseBlade}
            isNight={isNight}
            isExploded={explodedBladeId === activeBlade.id}
            selectedPartId={selectedPartId}
            onToggleExplode={handleToggleExplode}
            onSelectPart={handleSelectPart}
            focusFailureLabToken={focusFailureLabToken}
            simulationRunState={simRunState}
            simulationPhase={simPhase}
            simulationVisibleCount={simVisibleCount}
            reducedMotion={reducedMotion}
            onRunSimulation={() => startSimulation(activeBlade)}
            onStopSimulation={stopSimulation}
            onReplaySimulation={() => startSimulation(activeBlade)}
            onDemoStatusChange={setSimPhase}
          />
        )}

        {/* === CONTACT CARD (floats on scroll stop 5 / dock button; inline on mobile) === */}
        <div
          className={cn(
            showContactDrawer ? 'block' : 'block md:hidden'
          )}
        >
          <ContactSection />
        </div>

        {/* Live GitHub commit strip (hidden silently if rate-limited/failed) */}
        <div className="md:hidden">
          <StatusStrip commit={latestCommit} />
        </div>

        {/* === CULT UI FLOATING CONTROL DOCK (scoped to rack stage) === */}
        <div className="sticky bottom-3 z-30 flex justify-center px-3 pt-4 pb-2 md:absolute md:inset-x-0 md:bottom-5 md:pt-0 md:pb-0">
          <FloatingDock isNight={isNight} ariaLabel="The Rack control dock">
            <DockButton
              label="Opening room view"
              tooltip="Room"
              active={!activeBlade && cameraSection === 0 && !showContactDrawer}
              reducedMotion={reducedMotion}
              isNight={isNight}
              onClick={() => {
                handleCloseBlade();
                setShowContactDrawer(false);
                setShowTimelineDrawer(false);
                setCameraSection(0);
              }}
            >
              <Home className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
              <span className="font-display hidden sm:inline">Room</span>
            </DockButton>

            {BLADES.map((blade) => (
              <DockButton
                key={blade.id}
                label={`Bay ${blade.code}: ${blade.title} — ${blade.keyFact}`}
                tooltip={`${blade.code} ${blade.title} · ${blade.keyFact}`}
                active={activeBladeId === blade.id}
                reducedMotion={reducedMotion}
                isNight={isNight}
                onClick={() => handleToggleBlade(blade)}
                onFocus={() => setHoveredBladeId(blade.id)}
                onBlur={() => setHoveredBladeId((prev) => (prev === blade.id ? null : prev))}
              >
                <span className="font-display tabular-nums">{blade.code}</span>
                <span className="hidden text-[11px] font-semibold lg:inline">
                  {blade.shortLabel}
                </span>
              </DockButton>
            ))}

            <DockButton
              label="Contact section"
              tooltip="Contact"
              active={showContactDrawer}
              reducedMotion={reducedMotion}
              isNight={isNight}
              onClick={handleJumpToContact}
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
            </DockButton>

            <span
              className={cn('mx-0.5 h-5 w-px shrink-0', isNight ? 'bg-white/15' : 'bg-[#C9D6F2]')}
              aria-hidden="true"
            />

            <DockButton
              label="Reset camera view"
              tooltip="Reset view"
              reducedMotion={reducedMotion}
              isNight={isNight}
              onClick={handleResetView}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </DockButton>

            <DockButton
              label="Open quick jump menu"
              tooltip="Quick jump (Ctrl+K)"
              reducedMotion={reducedMotion}
              isNight={isNight}
              onClick={openQuickJump}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </DockButton>

            <DockButton
              label="Keyboard shortcuts"
              tooltip="Shortcuts (?)"
              reducedMotion={reducedMotion}
              isNight={isNight}
              onClick={openShortcuts}
              className="hidden sm:flex"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </DockButton>

            <DockButton
              label={
                soundStatus === 'on'
                  ? 'Mute sound'
                  : soundStatus === 'blocked'
                    ? 'Tap for sound'
                    : soundStatus === 'pending'
                      ? 'Sound'
                      : 'Enable sound'
              }
              tooltip={
                soundStatus === 'on'
                  ? 'Sound on'
                  : soundStatus === 'blocked'
                    ? 'Tap for sound'
                    : soundStatus === 'pending'
                      ? 'Sound'
                      : 'Sound off'
              }
              active={soundStatus === 'on'}
              reducedMotion={reducedMotion}
              isNight={isNight}
              dataSoundToggle
              onClick={handleToggleSound}
            >
              {soundStatus === 'on' ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </DockButton>

            <ThemeToggle
              isNight={isNight}
              onToggle={() => setIsNight((prev) => !prev)}
              reducedMotion={reducedMotion}
            />
          </FloatingDock>
        </div>

        <ShortcutsModal open={shortcutsOpen} onClose={closeShortcuts} />
        <QuickJumpMenu
          open={quickJumpOpen}
          onClose={closeQuickJump}
          onOpenBlade={handleJumpOpenBlade}
          onOpenFailureLab={handleJumpOpenFailureLab}
          onJumpToProjects={handleJumpToProjects}
          onJumpToContact={handleJumpToContact}
        />
        {showOpening && (
          <OpeningSequence
            key={openingRunId}
            rackReady={rackReady}
            soundStatus={soundStatus}
            reducedMotion={reducedMotion}
            onToggleSound={handleToggleSound}
            onComplete={handleOpeningComplete}
          />
        )}
      </div>
  );
}
