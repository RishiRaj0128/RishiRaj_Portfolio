import { useEffect, useState } from 'react';
import { PROFILE } from '../data/rackData';

export interface LatestCommit {
  repo: string;
  sha: string;
  message: string;
  url: string;
  date: string;
  fetchedAt: number;
}

const CACHE_KEY = `the-rack:latest-commit:${PROFILE.githubHandle}`;
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const REQUEST_TIMEOUT_MS = 6000;

function readCache(): LatestCommit | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LatestCommit>;
    if (
      typeof parsed.repo !== 'string' ||
      typeof parsed.sha !== 'string' ||
      typeof parsed.message !== 'string' ||
      typeof parsed.url !== 'string' ||
      typeof parsed.date !== 'string' ||
      typeof parsed.fetchedAt !== 'number'
    ) {
      return null;
    }
    if (Date.now() - parsed.fetchedAt > CACHE_TTL_MS) return null;
    return parsed as LatestCommit;
  } catch {
    return null;
  }
}

function writeCache(entry: LatestCommit) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

export function useLatestCommit(): LatestCommit | null {
  const [commit, setCommit] = useState<LatestCommit | null>(() => {
    if (typeof window === 'undefined') return null;
    return readCache();
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cached = readCache();
    if (cached) {
      setCommit(cached);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const load = async () => {
      try {
        // Step 1: Most recently pushed public repository
        const reposRes = await fetch(
          `https://api.github.com/users/${encodeURIComponent(PROFILE.githubHandle)}/repos?sort=pushed&per_page=1`,
          {
            signal: controller.signal,
            headers: { Accept: 'application/vnd.github+json' },
          }
        );
        if (!reposRes.ok) return;

        const repos = (await reposRes.json()) as Array<{ name?: unknown }>;
        const repoName = Array.isArray(repos) && typeof repos[0]?.name === 'string' ? repos[0].name : null;
        if (!repoName) return;

        // Step 2: Latest commit on that repository
        const commitsRes = await fetch(
          `https://api.github.com/repos/${encodeURIComponent(PROFILE.githubHandle)}/${encodeURIComponent(repoName)}/commits?per_page=1`,
          {
            signal: controller.signal,
            headers: { Accept: 'application/vnd.github+json' },
          }
        );
        if (!commitsRes.ok) return;

        const commits = (await commitsRes.json()) as Array<{
          sha?: unknown;
          html_url?: unknown;
          commit?: { message?: unknown; author?: { date?: unknown } };
        }>;
        const first = Array.isArray(commits) ? commits[0] : null;
        if (
          !first ||
          typeof first.sha !== 'string' ||
          typeof first.html_url !== 'string' ||
          typeof first.commit?.message !== 'string'
        ) {
          return;
        }

        const entry: LatestCommit = {
          repo: repoName,
          sha: first.sha.slice(0, 7),
          message: first.commit.message.split('\n')[0].trim(),
          url: first.html_url,
          date:
            typeof first.commit.author?.date === 'string'
              ? first.commit.author.date
              : new Date().toISOString(),
          fetchedAt: Date.now(),
        };

        writeCache(entry);
        setCommit(entry);
      } catch {
        // Silently hide strip if request fails, times out, or hits rate limit.
      } finally {
        window.clearTimeout(timer);
      }
    };

    void load();

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return commit;
}
