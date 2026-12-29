import { useMemo, useState } from 'react';
import { CheckCircle2, Clapperboard, Clock, Lock, Tv } from 'lucide-react';
import type { McuEntry, WatchMode } from '../types/mcu';
import {
  filterEntriesByWatchMode,
  getChronologicalWatchedEntries,
  getReleaseYear,
} from '../utils/gating';

interface TimelineViewProps {
  allEntries: McuEntry[];
  watchMode: WatchMode;
  watchedSet: Set<string>;
  spoilerHorizon: number;
  onJumpToEntry: (entryId: string, openDebrief?: boolean) => void;
}

export function TimelineView({
  allEntries,
  watchMode,
  watchedSet,
  spoilerHorizon,
  onJumpToEntry,
}: TimelineViewProps) {
  const [mode, setMode] = useState<'release' | 'chronological'>('release');

  const releaseEntries = useMemo(
    () => filterEntriesByWatchMode(allEntries, watchMode),
    [allEntries, watchMode]
  );

  const chronoEntries = useMemo(
    () => getChronologicalWatchedEntries(allEntries, spoilerHorizon),
    [allEntries, spoilerHorizon]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setMode('release')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
              mode === 'release'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white'
            }`}
          >
            Release Order ({releaseEntries.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('chronological')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
              mode === 'chronological'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white'
            }`}
          >
            Chronological Timeline ({chronoEntries.length})
          </button>
        </div>

        <p className="text-xs text-slate-400">
          {mode === 'release'
            ? 'Recommended first-time watch order matching your active Watch Mode.'
            : 'Strictly filtered to entries at or below your Spoiler Horizon.'}
        </p>
      </div>

      {mode === 'chronological' && chronoEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-10 text-center">
          <Clock className="mx-auto h-8 w-8 text-slate-500" />
          <h2 className="mt-3 text-lg font-semibold text-white">Timeline Starts as You Watch</h2>
          <p className="mt-1 text-sm text-slate-400">
            Future entries are excluded from the chronological timeline so release surprises stay
            protected.
          </p>
        </div>
      ) : (
        <ol className="relative space-y-3 border-l-2 border-slate-800 pl-5 sm:pl-7">
          {(mode === 'release' ? releaseEntries : chronoEntries).map((entry) => {
            const watched = watchedSet.has(entry.id);
            const unlocked = entry.releaseIndex <= spoilerHorizon;
            return (
              <li key={entry.id} className="relative">
                <span
                  className={`absolute -left-[27px] top-4 h-3.5 w-3.5 rounded-full border-2 border-slate-950 sm:-left-[35px] ${
                    watched
                      ? 'bg-emerald-400'
                      : unlocked
                        ? 'bg-amber-400'
                        : 'bg-slate-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onJumpToEntry(entry.id, unlocked)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-left transition hover:border-amber-500/50 hover:bg-slate-900"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono font-semibold text-amber-300">
                        {mode === 'release'
                          ? `#${entry.releaseIndex}`
                          : entry.chronologicalPlacement}
                      </span>
                      <span className="text-slate-400">Phase {entry.phase}</span>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        {entry.type === 'movie' ? (
                          <Clapperboard className="h-3 w-3" />
                        ) : (
                          <Tv className="h-3 w-3" />
                        )}
                        {entry.type === 'movie'
                          ? `Movie #${entry.movieNumber}`
                          : `TV ${entry.tvSeason}`}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white">
                      {entry.title}{' '}
                      <span className="text-sm font-normal text-slate-400">
                        ({getReleaseYear(entry)})
                      </span>
                    </h3>
                    {mode === 'release' ? (
                      <p className="text-xs text-slate-400">
                        Released: {entry.releaseDateDisplay ?? entry.releaseDate}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Release Order #{entry.releaseIndex} · {entry.releaseDateDisplay ?? entry.releaseDate}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    {watched ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 font-medium text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Watched
                      </span>
                    ) : !unlocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-1 font-medium text-slate-400">
                        <Lock className="h-3.5 w-3.5" /> Locked
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-1 font-medium text-amber-300">
                        Unlocked
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
