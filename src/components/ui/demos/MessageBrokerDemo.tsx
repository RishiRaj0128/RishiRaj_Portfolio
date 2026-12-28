import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  PowerOff,
  RotateCcw,
  Send,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { soundEngine } from '../../../lib/soundEngine';
import { cn } from '../../../lib/utils';

interface NodeState {
  id: number;
  name: string;
  alive: boolean;
  upToDate: boolean;
  hasMessage: boolean;
}

const INITIAL_NODES: NodeState[] = [
  { id: 1, name: 'Server 1', alive: true, upToDate: true, hasMessage: false },
  { id: 2, name: 'Server 2', alive: true, upToDate: true, hasMessage: false },
  { id: 3, name: 'Server 3', alive: true, upToDate: false, hasMessage: false },
];

interface MessageBrokerDemoProps {
  isNight: boolean;
  reducedMotion: boolean;
  onStatusChange?: (phase: 'idle' | 'fault' | 'recovered') => void;
}

export function MessageBrokerDemo({
  isNight,
  onStatusChange,
}: MessageBrokerDemoProps) {
  const [nodes, setNodes] = useState<NodeState[]>(INITIAL_NODES);
  const [leaderId, setLeaderId] = useState<number>(1);
  const [messageSent, setMessageSent] = useState(false);
  const [failoverDone, setFailoverDone] = useState(false);
  const [headline, setHeadline] = useState('Send a message to the leader first.');
  const [showTech, setShowTech] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const activeStep: 1 | 2 | 3 = !messageSent ? 1 : !failoverDone ? 2 : 3;
  const anyDead = nodes.some((n) => !n.alive);

  const pushLog = (line: string) => setLogs((prev) => [...prev.slice(-4), line]);

  const handleSend = () => {
    setMessageSent(true);
    setNodes((prev) =>
      prev.map((n) => (n.alive && n.upToDate ? { ...n, hasMessage: true } : n))
    );
    soundEngine.playClick(500);
    onStatusChange?.('idle');
    setHeadline(
      `Message saved on Server ${leaderId} and copied to its up-to-date follower. Now crash the leader.`
    );
    pushLog(`Producer sent message -> saved on Leader (Server ${leaderId}) and replicated to up-to-date ISR follower.`);
  };

  const handleCrashLeader = () => {
    if (!nodes.find((n) => n.id === leaderId)?.alive) return;
    const crashed = leaderId;
    const candidate =
      nodes.find((n) => n.id !== crashed && n.alive && n.upToDate) ??
      nodes.find((n) => n.id !== crashed && n.alive);

    soundEngine.playFault();
    onStatusChange?.('fault');

    setNodes((prev) =>
      prev.map((n) => (n.id === crashed ? { ...n, alive: false } : n))
    );

    if (candidate) {
      setLeaderId(candidate.id);
      setFailoverDone(true);
      setHeadline(
        messageSent
          ? `Server ${crashed} crashed. Server ${candidate.id} took over — your message is still there.`
          : `Server ${crashed} crashed. Server ${candidate.id} took over as the new leader.`
      );
      pushLog(
        `Heartbeat expired for Server ${crashed}. LeaderElector promoted alive up-to-date follower Server ${candidate.id}.`
      );
      window.setTimeout(() => {
        soundEngine.playRecover();
        onStatusChange?.('recovered');
      }, 350);
    }
  };

  const handleRestartOld = () => {
    setNodes((prev) =>
      prev.map((n) =>
        !n.alive ? { ...n, alive: true, upToDate: true, hasMessage: messageSent } : n
      )
    );
    soundEngine.playRecover();
    onStatusChange?.('recovered');
    setHeadline(`Old server restarted as a follower and caught up safely.`);
    pushLog('Restarted node rejoined as follower and synced with current leader.');
  };

  const handleReset = () => {
    setNodes(INITIAL_NODES);
    setLeaderId(1);
    setMessageSent(false);
    setFailoverDone(false);
    setLogs([]);
    setHeadline('Send a message to the leader first.');
    onStatusChange?.('idle');
  };

  const STEPS = [
    { num: 1, label: 'Send a message' },
    { num: 2, label: 'Crash the leader' },
    { num: 3, label: 'Follower takes over' },
  ] as const;

  return (
    <section
      id="broker-demo-section"
      tabIndex={-1}
      aria-label="What if the leader crashes? Simulation"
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
          Simulation
        </span>
        <span
          aria-live="polite"
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
            failoverDone
              ? 'border-[#2447D8] bg-[#2447D8] text-white'
              : isNight
                ? 'border-[#5C85FF]/60 bg-[#0C1426] text-[#9EB7FF]'
                : 'border-[#2447D8]/40 bg-[#EDF2FA] text-[#2447D8]'
          )}
        >
          {failoverDone && <ShieldCheck className="h-3 w-3" aria-hidden="true" />}
          <span>{failoverDone ? `Leader: Server ${leaderId}` : `Leader: Server ${leaderId}`}</span>
        </span>
      </div>

      <h3 className="font-display mt-2 text-lg font-bold tracking-tight">
        What if the leader crashes?
      </h3>

      <p className={cn('mt-1 text-xs leading-relaxed', isNight ? 'text-[#C9D6F2]/75' : 'text-[#14213D]/72')}>
        <strong>Leader</strong>: the main server that accepts new messages.
      </p>

      {/* 3 numbered steps */}
      <ol aria-label="Demo steps" className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {STEPS.map((step) => {
          const isCurrent = activeStep === step.num;
          const isDone = activeStep > step.num || (step.num === 3 && failoverDone);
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

      {/* 3 clickable server nodes */}
      <div
        role="group"
        aria-label="Broker servers (click the leader to crash it)"
        className="mt-3 grid grid-cols-3 gap-2"
      >
        {nodes.map((node) => {
          const isLeader = node.alive && node.id === leaderId;
          return (
            <button
              key={node.id}
              type="button"
              disabled={!isLeader}
              onClick={isLeader ? handleCrashLeader : undefined}
              aria-label={`${node.name} — ${!node.alive ? 'crashed' : isLeader ? 'leader, click to crash' : 'follower'}`}
              className={cn(
                'flex flex-col items-center rounded-xl border p-2.5 text-center transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
                !node.alive
                  ? isNight
                    ? 'border-[#E8457C]/55 bg-[#E8457C]/15 text-[#FFD0E0]'
                    : 'border-[#E8457C]/50 bg-[#E8457C]/10 text-[#14213D]'
                  : isLeader
                    ? 'border-[#2447D8] bg-[#2447D8] text-white hover:bg-[#1C38B2]'
                    : isNight
                      ? 'border-[#C9D6F2]/22 bg-[#0C1426] text-[#E5EEFF]'
                      : 'border-[#C9D6F2] bg-white text-[#14213D]'
              )}
            >
              <Server className="h-4 w-4" aria-hidden="true" />
              <span className="mt-1 text-xs font-bold">{node.name}</span>
              <span className="mt-0.5 text-[10px] font-semibold uppercase opacity-85">
                {!node.alive ? 'Offline' : isLeader ? 'Leader' : 'Follower'}
              </span>
              <span className="mt-1 rounded-full bg-black/15 px-1.5 py-0.5 text-[9px] font-semibold">
                {!node.alive
                  ? 'Stopped'
                  : node.hasMessage
                    ? 'Has message'
                    : node.upToDate
                      ? 'Up to date'
                      : 'Behind'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Plain status message */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          'mt-3 rounded-xl border px-3 py-2.5 text-sm font-medium',
          failoverDone
            ? isNight
              ? 'border-[#5C85FF]/55 bg-[#162547] text-white'
              : 'border-[#2447D8]/45 bg-[#EDF2FA] text-[#14213D]'
            : isNight
              ? 'border-[#C9D6F2]/18 bg-[#0C1426] text-[#E5EEFF]'
              : 'border-[#C9D6F2] bg-white text-[#14213D]'
        )}
      >
        {headline}
      </div>

      {/* Controls */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleSend}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#2447D8] bg-[#2447D8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1C38B2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Send message</span>
        </button>

        <button
          type="button"
          onClick={handleCrashLeader}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#14213D] bg-[#14213D] px-3 py-2 text-xs font-semibold text-white hover:border-[#E8457C] hover:bg-[#E8457C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]"
        >
          <PowerOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Crash leader</span>
        </button>

        {anyDead && (
          <button
            type="button"
            onClick={handleRestartOld}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8]',
              isNight
                ? 'border-[#5C85FF] bg-[#14213D] text-[#9EB7FF]'
                : 'border-[#2447D8] bg-white text-[#2447D8] hover:bg-[#2447D8] hover:text-white'
            )}
          >
            <span>Restart old node</span>
          </button>
        )}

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
        Important messages stay safe when one server stops.
      </p>

      {/* Collapsible How it works */}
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
          <div className="mt-2 overflow-hidden rounded-xl border border-[#14213D] bg-[#14213D] font-mono text-xs text-[#F3F6FB]">
            <div className="border-b border-white/12 px-3 py-2 font-sans text-xs leading-relaxed text-[#C9D6F2]">
              A centralized <strong className="text-white">ClusterController</strong> tracks heartbeats and uses <strong className="text-white">LeaderElector</strong> to promote an alive In-Sync Replica (ISR) follower with the highest replicated log end offset (not Raft).
            </div>
            <ol className="space-y-1.5 p-3" role="log" aria-live="polite">
              {logs.length === 0 ? (
                <li className="text-[#C9D6F2]/75">$ ready — actions above will appear here.</li>
              ) : (
                logs.map((line, i) => <li key={i} className="break-words text-[#F3F6FB]/92">{line}</li>)
              )}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
