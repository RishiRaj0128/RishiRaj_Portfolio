import { type LatestCommit } from '../../hooks/useLatestCommit';

interface StatusStripProps {
  commit: LatestCommit | null;
}

function formatRelativeDate(isoDate: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth}mo ago`;
  return `${Math.floor(diffMonth / 12)}y ago`;
}

export function StatusStrip({ commit }: StatusStripProps) {
  if (!commit) return null;

  const rel = formatRelativeDate(commit.date);

  return (
    <div className="relative z-10 mx-4 mt-3 max-w-full md:pointer-events-auto md:fixed md:bottom-11 md:left-8 md:mx-0 md:mt-0 md:max-w-[calc(100vw-4rem)]">
      <a
        href={commit.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Latest commit on ${commit.repo}: ${commit.message}`}
        className="flex min-w-0 max-w-full items-center gap-2 rounded-xl border border-[#C9D6F2] bg-white/82 px-3 py-1.5 text-xs text-[#14213D] shadow-[0_6px_20px_rgba(20,33,61,0.05)] backdrop-blur-md transition-colors hover:border-[#2447D8] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2447D8] focus-visible:ring-offset-2"
      >
        <span
          className="h-2 w-2 shrink-0 rounded-full bg-[#2447D8]"
          title="Latest commit fetched"
          aria-hidden="true"
        />
        <span className="shrink-0 font-semibold text-[#14213D]/60 uppercase tracking-wider text-[10px]">
          Latest
        </span>
        <span className="max-w-[130px] shrink truncate font-semibold text-[#2447D8] sm:max-w-[220px]">
          {commit.repo}
        </span>
        <span className="min-w-0 flex-1 truncate text-[#14213D]/80">{commit.message}</span>
        <code className="hidden shrink-0 rounded bg-[#F3F6FB] px-1.5 py-0.5 text-[10px] font-semibold text-[#14213D]/70 sm:inline">
          {commit.sha}
        </code>
        {rel && (
          <span className="hidden shrink-0 text-[11px] text-[#14213D]/55 sm:inline">{rel}</span>
        )}
      </a>
    </div>
  );
}
