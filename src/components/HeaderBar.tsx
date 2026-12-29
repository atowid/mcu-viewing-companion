import {
  BookOpen,
  Clock,
  Film,
  Lock,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import type { GroupModeState, McuEntry, UserProfile } from '../types/mcu';

export type ActiveTab = 'watchlist' | 'dossiers' | 'timeline';

interface HeaderBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  watchedCount: number;
  modeTotal: number;
  effectiveHorizon: number;
  manualSpoilerLock: number | null;
  onManualLockChange: (lock: number | null) => void;
  profiles: UserProfile[];
  activeProfileId: string;
  onSwitchProfile: (profileId: string) => void;
  groupMode: GroupModeState;
  onGroupModeToggle: (enabled: boolean) => void;
  onGroupModeHorizonChange: (horizon: number) => void;
  entries: McuEntry[];
  onOpenSettings: () => void;
}

export function HeaderBar({
  activeTab,
  onTabChange,
  watchedCount,
  modeTotal,
  effectiveHorizon,
  manualSpoilerLock,
  onManualLockChange,
  profiles,
  activeProfileId,
  onSwitchProfile,
  groupMode,
  onGroupModeToggle,
  onGroupModeHorizonChange,
  entries,
  onOpenSettings,
}: HeaderBarProps) {
  const pct = modeTotal > 0 ? Math.min(100, Math.round((watchedCount / modeTotal) * 100)) : 0;
  const horizonEntry = entries.find((e) => e.releaseIndex === effectiveHorizon);
  const groupHorizonEntry = entries.find((e) => e.releaseIndex === groupMode.horizon);

  const tabs: Array<{ id: ActiveTab; label: string; icon: typeof Film }> = [
    { id: 'watchlist', label: 'Watchlist', icon: Film },
    { id: 'dossiers', label: 'Dossiers', icon: BookOpen },
    { id: 'timeline', label: 'Timeline', icon: Clock },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-rose-600 shadow-lg shadow-amber-900/30">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-100 sm:text-lg">
                MCU Viewing Companion
              </h1>
              <p className="text-xs text-slate-400">Spoiler-Safe Release-Order Firewall</p>
            </div>
          </div>

          {/* Primary Nav */}
          <nav className="order-3 flex w-full items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/70 p-1 sm:order-2 sm:w-auto">
            {tabs.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition sm:flex-initial ${
                    active
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Controls */}
          <div className="order-2 flex flex-wrap items-center gap-2 sm:order-3">
            {/* Profile Switcher */}
            <div className="relative flex items-center">
              <User className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
              <select
                aria-label="Active Profile"
                value={activeProfileId}
                onChange={(e) => onSwitchProfile(e.target.value)}
                className="max-w-[140px] rounded-lg border border-slate-700 bg-slate-900 py-1.5 pl-7 pr-2 text-xs font-medium text-slate-200 focus:border-amber-500 focus:outline-none sm:max-w-[160px]"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Group Mode Toggle */}
            <button
              type="button"
              onClick={() => onGroupModeToggle(!groupMode.enabled)}
              aria-pressed={groupMode.enabled}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                groupMode.enabled
                  ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-sm'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-500/60 hover:text-amber-200'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Group Mode</span>
            </button>

            {/* Individual Spoiler Lock (hidden while Group Mode overrides it) */}
            {!groupMode.enabled && (
              <select
                aria-label="Spoiler Lock Horizon"
                value={manualSpoilerLock === null ? 'auto' : String(manualSpoilerLock)}
                onChange={(e) => {
                  const val = e.target.value;
                  onManualLockChange(val === 'auto' ? null : Number(val));
                }}
                className="hidden max-w-[190px] rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-amber-500 focus:outline-none md:block"
              >
                <option value="auto">Lock: Auto (Watched)</option>
                <option value="0">Lock: #0 — Fresh Start</option>
                {entries.map((entry) => (
                  <option key={entry.id} value={entry.releaseIndex}>
                    #{entry.releaseIndex} · {entry.title}
                    {entry.tvSeason ? ` (${entry.tvSeason})` : ''}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 transition hover:border-slate-500 hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Spoiler Horizon Progress Bar */}
        <div className="mt-3 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-medium text-amber-300">
              <Lock className="h-3 w-3" />
              Horizon:{' '}
              {horizonEntry
                ? `#${horizonEntry.releaseIndex} ${horizonEntry.title}`
                : '#0 Nothing Watched'}
            </span>
            {groupMode.enabled && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-200">
                Group Override
              </span>
            )}
            {!groupMode.enabled && manualSpoilerLock !== null && (
              <span className="rounded-full bg-sky-500/15 px-2 py-0.5 font-medium text-sky-300">
                Manual Lock
              </span>
            )}
            <span className="text-slate-400">
              {watchedCount} / {modeTotal} watched ({pct}%)
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800 sm:max-w-xs">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Prominent Group Movie Night Banner */}
      {groupMode.enabled && (
        <div className="border-t border-amber-400/50 bg-amber-500 text-slate-950">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Users className="h-4 w-4 shrink-0" />
              <span>
                Group Mode Active — Spoilers locked at #{groupMode.horizon} (
                {groupHorizonEntry ? groupHorizonEntry.title : 'Nothing Watched'})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Group Mode Spoiler Horizon"
                value={String(groupMode.horizon)}
                onChange={(e) => onGroupModeHorizonChange(Number(e.target.value))}
                className="max-w-[230px] rounded-lg border border-amber-800/40 bg-amber-100 px-2.5 py-1 text-xs font-semibold text-slate-950 focus:border-slate-900 focus:outline-none"
              >
                <option value="0">#0 Nothing Watched</option>
                {entries.map((entry) => (
                  <option key={entry.id} value={entry.releaseIndex}>
                    #{entry.releaseIndex} · {entry.title}
                    {entry.tvSeason ? ` (${entry.tvSeason})` : ''}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => onGroupModeToggle(false)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-950 px-3 py-1 text-xs font-semibold text-amber-300 transition hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
                Exit Group Mode
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
