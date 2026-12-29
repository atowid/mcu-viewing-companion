import { useMemo, useState } from 'react';
import { ArrowUpRight, Lock, Search } from 'lucide-react';
import type { Dossier, DossierCategory, McuEntry } from '../types/mcu';
import { getVisibleDossiers } from '../utils/gating';

interface DossiersViewProps {
  dossiers: Dossier[];
  entriesById: Record<string, McuEntry>;
  spoilerHorizon: number;
  onJumpToEntry: (entryId: string, openDebrief?: boolean) => void;
}

const CATEGORIES: Array<{ id: DossierCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'character', label: 'Characters' },
  { id: 'artifact', label: 'Artifacts' },
  { id: 'organization', label: 'Organizations' },
  { id: 'concept', label: 'Concepts' },
];

const CAT_BADGE: Record<DossierCategory, string> = {
  character: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  artifact: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  organization: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  concept: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
};

export function DossiersView({
  dossiers,
  entriesById,
  spoilerHorizon,
  onJumpToEntry,
}: DossiersViewProps) {
  const [category, setCategory] = useState<DossierCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const visibleAll = useMemo(
    () => getVisibleDossiers(dossiers, spoilerHorizon),
    [dossiers, spoilerHorizon]
  );
  const hiddenCount = dossiers.length - visibleAll.length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleAll.filter(({ dossier, visibleMilestones }) => {
      if (category !== 'all' && dossier.category !== category) return false;
      if (!q) return true;
      if (dossier.name.toLowerCase().includes(q)) return true;
      return visibleMilestones.some(
        (m) => m.title.toLowerCase().includes(q) || m.summary.toLowerCase().includes(q)
      );
    });
  }, [visibleAll, category, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white'
                }`}
              >
                {c.label}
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
            placeholder="Search unlocked dossiers..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
        </div>
      </div>

      {visibleAll.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-10 text-center">
          <Lock className="mx-auto h-8 w-8 text-slate-500" />
          <h2 className="mt-3 text-lg font-semibold text-white">No Dossiers Unlocked Yet</h2>
          <p className="mt-1 text-sm text-slate-400">
            Mark <strong>#1 Iron Man</strong> watched (or raise your Spoiler Lock) to unlock your
            first character, artifact, and organization dossiers.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          No unlocked dossiers match your filter.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map(({ dossier, visibleMilestones, lockedCount }) => (
            <article
              key={dossier.id}
              className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${CAT_BADGE[dossier.category]}`}
                  >
                    {dossier.category}
                  </span>
                  <h3 className="mt-1.5 text-lg font-bold text-white">{dossier.name}</h3>
                </div>
                {lockedCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-400">
                    <Lock className="h-3 w-3 text-amber-400" />
                    {lockedCount} more {lockedCount === 1 ? 'update' : 'updates'} locked
                  </span>
                )}
              </div>

              <ol className="mt-4 space-y-3 border-l border-slate-700/80 pl-4">
                {visibleMilestones.map((ms) => {
                  const target = entriesById[ms.entryId];
                  return (
                    <li key={`${dossier.id}-${ms.unlockedAtReleaseIndex}`} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-slate-900 bg-amber-400" />
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold text-slate-100">{ms.title}</h4>
                        <button
                          type="button"
                          onClick={() => onJumpToEntry(ms.entryId, true)}
                          className="inline-flex items-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300 transition hover:bg-slate-700"
                        >
                          #{ms.unlockedAtReleaseIndex} {target?.title}
                          <ArrowUpRight className="h-2.5 w-2.5" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">{ms.summary}</p>
                    </li>
                  );
                })}
              </ol>
            </article>
          ))}
        </div>
      )}

      {hiddenCount > 0 && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs text-slate-400">
          <Lock className="h-3.5 w-3.5 text-amber-400" />
          <span>
            {hiddenCount} additional {hiddenCount === 1 ? 'dossier is' : 'dossiers are'} completely
            hidden until introduced in future entries.
          </span>
        </div>
      )}
    </div>
  );
}
