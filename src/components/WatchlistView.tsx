import { useMemo, useState } from 'react';
import { Check, Clapperboard, Lock, Search, Tv } from 'lucide-react';
import type { EntryTier, McuEntry, WatchMode } from '../types/mcu';
import {
  filterEntriesByWatchMode,
  getReleaseYear,
  isEntryUnlocked,
} from '../utils/gating';
import { EntryDetail } from './EntryDetail';

interface WatchlistViewProps {
  allEntries: McuEntry[];
  entriesById: Record<string, McuEntry>;
  watchMode: WatchMode;
  onWatchModeChange: (mode: WatchMode) => void;
  watchedSet: Set<string>;
  spoilerHorizon: number;
  groupModeEnabled: boolean;
  peekedIds: Set<string>;
  selectedEntryId: string;
  onSelectEntry: (id: string) => void;
  onToggleWatched: (id: string) => void;
  onMarkWatchedAndUnlock: (id: string) => void;
  onPeekEntry: (id: string) => void;
  onJumpToEntry: (id: string, openDebrief?: boolean) => void;
  detailSubTab: 'before' | 'credits' | 'debrief';
  onDetailSubTabChange: (tab: 'before' | 'credits' | 'debrief') => void;
}

const WATCH_MODES: Array<{ id: WatchMode; label: string; count: number }> = [
  { id: 'complete', label: 'Complete', count: 46 },
  { id: 'core-bridge', label: 'Core + Bridge', count: 35 },
  { id: 'essential-only', label: 'Essential Spine', count: 28 },
];

const TIER_DOT: Record<EntryTier, string> = {
  essential: 'bg-amber-400',
  bridge: 'bg-sky-400',
  supplementary: 'bg-slate-500',
};

export function WatchlistView({
  allEntries,
  entriesById,
  watchMode,
  onWatchModeChange,
  watchedSet,
  spoilerHorizon,
  groupModeEnabled,
  peekedIds,
  selectedEntryId,
  onSelectEntry,
  onToggleWatched,
  onMarkWatchedAndUnlock,
  onPeekEntry,
  onJumpToEntry,
  detailSubTab,
  onDetailSubTabChange,
}: WatchlistViewProps) {
  const [phaseFilter, setPhaseFilter] = useState<number | 'all'>('all');
  const [query, setQuery] = useState('');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const modeEntries = useMemo(
    () => filterEntriesByWatchMode(allEntries, watchMode),
    [allEntries, watchMode]
  );

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return modeEntries.filter((entry) => {
      if (phaseFilter !== 'all' && entry.phase !== phaseFilter) return false;
      if (q && !entry.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [modeEntries, phaseFilter, query]);

  const groupedByPhase = useMemo(() => {
    const map = new Map<number, McuEntry[]>();
    for (const entry of filteredEntries) {
      const list = map.get(entry.phase) ?? [];
      list.push(entry);
      map.set(entry.phase, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredEntries]);

  const selectedEntry = entriesById[selectedEntryId] ?? modeEntries[0] ?? allEntries[0];

  const handleRowSelect = (entryId: string) => {
    onSelectEntry(entryId);
    setMobileShowDetail(true);
  };

  return (
    <div className="space-y-4">
      {/* Watch Mode + Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {WATCH_MODES.map((m) => {
            const active = watchMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onWatchModeChange(m.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white'
                }`}
              >
                {m.label} <span className="opacity-75">({m.count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Phase Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['all', 1, 2, 3, 4, 5, 6] as const).map((p) => {
          const active = phaseFilter === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() => setPhaseFilter(p)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-slate-200 text-slate-950'
                  : 'border border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              {p === 'all' ? 'All Phases' : `Phase ${p}`}
            </button>
          );
        })}
        <span className="ml-auto hidden items-center gap-3 text-[11px] text-slate-400 sm:flex">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Essential
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky-400" /> Bridge
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-slate-500" /> Supplementary
          </span>
        </span>
      </div>

      {/* Split Layout */}
      <div className="grid gap-5 lg:grid-cols-[minmax(320px,400px)_1fr]">
        {/* Left List */}
        <div
          className={`${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          } max-h-[calc(100vh-220px)] space-y-5 overflow-y-auto pr-1`}
        >
          {groupedByPhase.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-center text-sm text-slate-400">
              No entries match your current filter.
            </div>
          ) : (
            groupedByPhase.map(([phase, list]) => (
              <section key={phase} className="space-y-1.5">
                <h2 className="sticky top-0 z-10 bg-slate-950/95 px-1 py-1 text-xs font-bold uppercase tracking-wider text-slate-400 backdrop-blur">
                  Phase {phase} ({list.length})
                </h2>
                <div className="space-y-1.5">
                  {list.map((entry) => {
                    const watched = watchedSet.has(entry.id);
                    const unlocked = isEntryUnlocked(
                      entry,
                      spoilerHorizon,
                      peekedIds,
                      groupModeEnabled
                    );
                    const blockedByGroup = groupModeEnabled && entry.releaseIndex > spoilerHorizon;
                    const selected = entry.id === selectedEntry.id;
                    return (
                      <div
                        key={entry.id}
                        className={`group flex items-center gap-2.5 rounded-xl border p-2.5 transition ${
                          selected
                            ? 'border-amber-500/60 bg-amber-500/10'
                            : 'border-slate-800 bg-slate-900/70 hover:border-slate-700 hover:bg-slate-900'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={blockedByGroup}
                          aria-label={
                            blockedByGroup
                              ? `${entry.title} is locked in Group Mode`
                              : `Mark ${entry.title} as ${watched ? 'unwatched' : 'watched'}`
                          }
                          title={
                            blockedByGroup
                              ? 'Cannot check off entries above Group Mode horizon'
                              : undefined
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleWatched(entry.id);
                          }}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                            blockedByGroup
                              ? 'cursor-not-allowed border-slate-700 bg-slate-900/60 text-slate-600'
                              : watched
                                ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                                : 'border-slate-600 bg-slate-950 hover:border-amber-400'
                          }`}
                        >
                          {blockedByGroup ? (
                            <Lock className="h-3 w-3" />
                          ) : (
                            watched && <Check className="h-3.5 w-3.5 stroke-[3]" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRowSelect(entry.id)}
                          className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${TIER_DOT[entry.tier]}`}
                              />
                              <span className="font-mono text-[11px] text-slate-500">
                                #{entry.releaseIndex}
                              </span>
                              <span className="truncate text-sm font-medium text-slate-100">
                                {entry.title}
                              </span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                              <span>{getReleaseYear(entry)}</span>
                              <span className="inline-flex items-center gap-0.5">
                                {entry.type === 'movie' ? (
                                  <Clapperboard className="h-2.5 w-2.5" />
                                ) : (
                                  <Tv className="h-2.5 w-2.5" />
                                )}
                                {entry.type === 'movie' ? `#${entry.movieNumber}` : entry.tvSeason}
                              </span>
                            </div>
                          </div>

                          {!unlocked && (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Right Detail Panel */}
        <div
          className={`${
            mobileShowDetail ? 'block' : 'hidden lg:block'
          } lg:sticky lg:top-28 lg:self-start`}
        >
          <EntryDetail
            entry={selectedEntry}
            isWatched={watchedSet.has(selectedEntry.id)}
            isUnlocked={isEntryUnlocked(
              selectedEntry,
              spoilerHorizon,
              peekedIds,
              groupModeEnabled
            )}
            spoilerHorizon={spoilerHorizon}
            groupModeEnabled={groupModeEnabled}
            entriesById={entriesById}
            onToggleWatched={onToggleWatched}
            onMarkWatchedAndUnlock={onMarkWatchedAndUnlock}
            onPeekEntry={onPeekEntry}
            onJumpToEntry={onJumpToEntry}
            onBackMobile={() => setMobileShowDetail(false)}
            activeSubTab={detailSubTab}
            onSubTabChange={onDetailSubTabChange}
          />
        </div>
      </div>
    </div>
  );
}
