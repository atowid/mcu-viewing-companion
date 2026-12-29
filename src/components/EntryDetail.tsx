import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Eye,
  HelpCircle,
  Lock,
  Sparkles,
  Tv,
  Users,
} from 'lucide-react';
import type { EntryTier, McuEntry } from '../types/mcu';
import { formatEntryLabel, getReleaseYear } from '../utils/gating';

interface EntryDetailProps {
  entry: McuEntry;
  isWatched: boolean;
  isUnlocked: boolean;
  spoilerHorizon: number;
  groupModeEnabled: boolean;
  entriesById: Record<string, McuEntry>;
  onToggleWatched: (entryId: string) => void;
  onMarkWatchedAndUnlock: (entryId: string) => void;
  onPeekEntry: (entryId: string) => void;
  onJumpToEntry: (entryId: string, openDebrief?: boolean) => void;
  onBackMobile?: () => void;
  activeSubTab: 'before' | 'credits' | 'debrief';
  onSubTabChange: (tab: 'before' | 'credits' | 'debrief') => void;
}

const TIER_STYLES: Record<EntryTier, string> = {
  essential: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  bridge: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  supplementary: 'border-slate-600/60 bg-slate-800 text-slate-300',
};

const TIMING_LABELS: Record<string, string> = {
  opening: 'Opening',
  'pre-credits': 'Pre-Credits',
  'mid-credits': 'Mid-Credits',
  'post-credits': 'Post-Credits',
  'audio-only': 'Audio-Only',
  're-release': 'Re-Release',
};

export function EntryDetail({
  entry,
  isWatched,
  isUnlocked,
  spoilerHorizon,
  groupModeEnabled,
  entriesById,
  onToggleWatched,
  onMarkWatchedAndUnlock,
  onPeekEntry,
  onJumpToEntry,
  onBackMobile,
  activeSubTab,
  onSubTabChange,
}: EntryDetailProps) {
  const [showSkipRecap, setShowSkipRecap] = useState(false);

  const blockedByGroup = groupModeEnabled && entry.releaseIndex > spoilerHorizon;
  const debrief = entry.afterWatchDebrief;
  const subTabs: Array<{ id: 'before' | 'credits' | 'debrief'; label: string }> = [
    { id: 'before', label: 'Before You Watch' },
    { id: 'credits', label: 'Credits Alert' },
    { id: 'debrief', label: isUnlocked ? 'After-Watch Debrief' : 'Debrief (Locked)' },
  ];

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl">
      {onBackMobile && (
        <div className="border-b border-slate-800 bg-slate-950/60 px-4 py-2 lg:hidden">
          <button
            type="button"
            onClick={onBackMobile}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-400 hover:text-amber-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Watchlist
          </button>
        </div>
      )}

      {/* Header */}
      <div className="border-b border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono font-semibold text-slate-200">
                #{entry.releaseIndex}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-slate-300">
                {entry.type === 'movie' ? (
                  <Clapperboard className="h-3 w-3" />
                ) : (
                  <Tv className="h-3 w-3" />
                )}
                {formatEntryLabel(entry)}
              </span>
              <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-slate-300">
                Phase {entry.phase}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-medium capitalize ${TIER_STYLES[entry.tier]}`}
              >
                {entry.tier}
              </span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {entry.title}{' '}
              <span className="text-lg font-normal text-slate-400">
                ({getReleaseYear(entry)})
              </span>
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              <span>
                Released:{' '}
                <strong className="text-slate-200">
                  {entry.releaseDateDisplay ?? entry.releaseDate}
                </strong>
              </span>
              <span>
                Length: <strong className="text-slate-200">{entry.runtimeOrEpisodes}</strong>
              </span>
              <span>
                In-Universe: <strong className="text-slate-200">{entry.chronologicalPlacement}</strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={blockedByGroup}
            onClick={() => onToggleWatched(entry.id)}
            title={
              blockedByGroup
                ? 'Cannot modify entries above the Group Mode horizon.'
                : undefined
            }
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              blockedByGroup
                ? 'cursor-not-allowed border border-slate-700 bg-slate-800/60 text-slate-500'
                : isWatched
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            {blockedByGroup ? (
              <>
                <Lock className="h-4 w-4" />
                Locked in Group Mode
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                {isWatched ? 'Watched' : 'Mark Watched'}
              </>
            )}
          </button>
        </div>

        {/* Always-safe Credits Alert banner */}
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 sm:text-sm">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            <strong className="font-semibold text-amber-300">Credits Alert:</strong>{' '}
            {entry.creditsAlert}
          </span>
        </div>

        {/* Sub-tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {subTabs.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSubTabChange(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-slate-100 text-slate-950'
                    : 'border border-slate-700/80 bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {tab.id === 'debrief' && !isUnlocked && <Lock className="h-3.5 w-3.5" />}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6">
        {activeSubTab === 'before' && (
          <div className="space-y-6">
            <section>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-amber-400">
                Spoiler-Free Pre-Watch Refresher
              </h3>
              <ul className="space-y-2.5">
                {entry.preWatchRefresher.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-sm leading-relaxed text-slate-200"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-xs font-bold text-amber-300">
                      {idx + 1}
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </section>

            {entry.type === 'tv' && entry.skipTvRecap && (
              <section className="rounded-xl border border-slate-700/80 bg-slate-950/60">
                <button
                  type="button"
                  disabled={blockedByGroup}
                  onClick={() => setShowSkipRecap((prev) => !prev)}
                  className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold ${
                    blockedByGroup
                      ? 'cursor-not-allowed text-slate-500'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Tv className="h-4 w-4 text-sky-400" />
                    Skip TV? Concise Season Recap
                    {blockedByGroup ? (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                        Locked in Group Mode
                      </span>
                    ) : (
                      !isUnlocked && (
                        <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                          Spoils this season
                        </span>
                      )
                    )}
                  </span>
                  {!blockedByGroup &&
                    (showSkipRecap ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ))}
                </button>
                {showSkipRecap && !blockedByGroup && (
                  <div className="border-t border-slate-800 px-4 py-3 text-sm leading-relaxed text-slate-300">
                    {entry.skipTvRecap}
                  </div>
                )}
              </section>
            )}

            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-300">
                <Users className="h-4 w-4 text-slate-400" />
                Key Cast
              </h3>
              <div className="flex flex-wrap gap-2">
                {entry.keyCast.map((member, idx) => (
                  <div
                    key={`${member.actor}-${idx}`}
                    className="rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-slate-200">{member.character}</span>
                    <span className="text-slate-500"> · </span>
                    <span className="text-slate-400">{member.actor}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeSubTab === 'credits' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <h3 className="text-sm font-semibold text-amber-300">
                Safe Credits Timing Summary
              </h3>
              <p className="mt-1 text-base font-medium text-slate-100">{entry.creditsAlert}</p>
              <p className="mt-2 text-xs text-slate-300">
                This summary never reveals what happens in any credits scene. Once you finish
                watching, switch to <strong>After-Watch Debrief</strong> for a scene-by-scene
                breakdown.
              </p>
            </div>
            {isUnlocked && debrief.creditsBreakdown.length > 0 && (
              <button
                type="button"
                onClick={() => onSubTabChange('debrief')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-400 hover:text-amber-300"
              >
                Jump to unlocked credits scene breakdown
                <ArrowUpRight className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {activeSubTab === 'debrief' && !isUnlocked && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-950/70 px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-amber-400">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-white">
              After-Watch Debrief Locked
            </h3>
            <p className="mt-2 max-w-md text-sm text-slate-400">
              {groupModeEnabled ? (
                <>
                  <strong className="text-amber-300">Group Mode</strong> is locked at{' '}
                  <strong className="text-slate-200">#{spoilerHorizon}</strong>. Entry{' '}
                  <strong className="text-slate-200">
                    #{entry.releaseIndex} ({entry.title})
                  </strong>{' '}
                  cannot be revealed or checked off until you raise the Group Mode horizon or exit
                  Group Mode.
                </>
              ) : (
                <>
                  Your active Spoiler Horizon is{' '}
                  <strong className="text-slate-200">#{spoilerHorizon}</strong>. Entry{' '}
                  <strong className="text-slate-200">
                    #{entry.releaseIndex} ({entry.title})
                  </strong>{' '}
                  is hidden to prevent spoilers.
                </>
              )}
            </p>
            {!groupModeEnabled && (
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onMarkWatchedAndUnlock(entry.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Watched &amp; Unlock
                </button>
                <button
                  type="button"
                  onClick={() => onPeekEntry(entry.id)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
                >
                  <Eye className="h-4 w-4" />
                  Reveal Anyway (Peek)
                </button>
              </div>
            )}
          </div>
        )}

        {activeSubTab === 'debrief' && isUnlocked && (
          <div className="space-y-7">
            {/* Headline Takeaways */}
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-amber-400">
                <Sparkles className="h-4 w-4" />
                Headline Takeaways
              </h3>
              <ul className="space-y-2.5">
                {debrief.headlineTakeaways.map((point, idx) => (
                  <li
                    key={idx}
                    className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-sm leading-relaxed text-slate-200"
                  >
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Backward Callbacks */}
            {debrief.callbacksToPrevious.length > 0 && (
              <section>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-sky-400">
                  Callbacks to Earlier Entries
                </h3>
                <div className="space-y-2.5">
                  {debrief.callbacksToPrevious.map((cb, idx) => {
                    const target = entriesById[cb.fromEntryId];
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3.5"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onJumpToEntry(cb.fromEntryId, true)}
                            className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25"
                          >
                            {target ? `#${target.releaseIndex} ${target.title}` : cb.fromEntryId}
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="text-sm leading-relaxed text-slate-200">
                          {cb.connectionText}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* New Concepts */}
            {debrief.newConceptsIntroduced.length > 0 && (
              <section>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-emerald-400">
                  New Concepts Introduced
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {debrief.newConceptsIntroduced.map((concept, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
                    >
                      <h4 className="text-sm font-semibold text-white">{concept.term}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {concept.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Credits Breakdown */}
            <section>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-rose-400">
                Credits Scenes Breakdown
              </h3>
              {debrief.creditsBreakdown.length === 0 ? (
                <p className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-sm text-slate-400">
                  No mid-credits or post-credits scenes for this entry.
                </p>
              ) : (
                <div className="space-y-3">
                  {debrief.creditsBreakdown.map((scene) => (
                    <div
                      key={scene.index}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rose-300">
                          {TIMING_LABELS[scene.timing] ?? scene.timing}
                        </span>
                        <h4 className="text-sm font-semibold text-white">{scene.label}</h4>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-200">{scene.summary}</p>
                      <p className="mt-2 text-xs text-slate-400">
                        <strong className="text-slate-300">Why it matters (as of release):</strong>{' '}
                        {scene.significance}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Open Questions */}
            {debrief.openQuestionsAtThisPoint.length > 0 && (
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-violet-400">
                  <HelpCircle className="h-4 w-4" />
                  Open Questions at This Point
                </h3>
                <ul className="space-y-2">
                  {debrief.openQuestionsAtThisPoint.map((q, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-3.5 py-2.5 text-sm text-slate-200"
                    >
                      {q}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
