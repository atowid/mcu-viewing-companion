import { useMemo, useState } from 'react';
import { ALL_DOSSIERS, ALL_ENTRIES, ENTRY_BY_ID } from './data';
import { HeaderBar, type ActiveTab } from './components/HeaderBar';
import { WatchlistView } from './components/WatchlistView';
import { DossiersView } from './components/DossiersView';
import { TimelineView } from './components/TimelineView';
import { SettingsModal } from './components/SettingsModal';
import { useWatchProgress } from './hooks/useWatchProgress';
import { filterEntriesByWatchMode } from './utils/gating';

export function App() {
  const {
    profiles,
    activeProfile,
    activeProfileId,
    groupMode,
    watchedSet,
    manualSpoilerLock,
    watchMode,
    effectiveHorizon,
    toggleWatched,
    markWatched,
    setManualSpoilerLock,
    setWatchMode,
    switchProfile,
    createProfile,
    renameProfile,
    deleteProfile,
    setGroupModeEnabled,
    setGroupModeHorizon,
    exportProgressJson,
    importProgressJson,
    resetActiveProfile,
  } = useWatchProgress(ALL_ENTRIES);

  const [activeTab, setActiveTab] = useState<ActiveTab>('watchlist');
  const [selectedEntryId, setSelectedEntryId] = useState<string>(ALL_ENTRIES[0].id);
  const [detailSubTab, setDetailSubTab] = useState<'before' | 'credits' | 'debrief'>('before');
  const [peekedIds, setPeekedIds] = useState<Set<string>>(() => new Set());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const modeEntries = useMemo(
    () => filterEntriesByWatchMode(ALL_ENTRIES, watchMode),
    [watchMode]
  );

  const watchedInModeCount = useMemo(
    () => modeEntries.filter((entry) => watchedSet.has(entry.id)).length,
    [modeEntries, watchedSet]
  );

  const handleSwitchProfile = (profileId: string) => {
    switchProfile(profileId);
    setPeekedIds(new Set());
  };

  const handleGroupModeToggle = (enabled: boolean) => {
    setGroupModeEnabled(enabled);
    if (enabled) {
      setPeekedIds(new Set());
    }
  };

  const handleMarkWatchedAndUnlock = (entryId: string) => {
    markWatched(entryId);
    setDetailSubTab('debrief');
  };

  const handlePeekEntry = (entryId: string) => {
    if (groupMode.enabled) return;
    setPeekedIds((prev) => {
      const next = new Set(prev);
      next.add(entryId);
      return next;
    });
    setDetailSubTab('debrief');
  };

  const handleJumpToEntry = (entryId: string, openDebrief = false) => {
    setSelectedEntryId(entryId);
    setDetailSubTab(openDebrief ? 'debrief' : 'before');
    setActiveTab('watchlist');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <HeaderBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        watchedCount={watchedInModeCount}
        modeTotal={modeEntries.length}
        effectiveHorizon={effectiveHorizon}
        manualSpoilerLock={manualSpoilerLock}
        onManualLockChange={setManualSpoilerLock}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onSwitchProfile={handleSwitchProfile}
        groupMode={groupMode}
        onGroupModeToggle={handleGroupModeToggle}
        onGroupModeHorizonChange={setGroupModeHorizon}
        entries={ALL_ENTRIES}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'watchlist' && (
          <WatchlistView
            allEntries={ALL_ENTRIES}
            entriesById={ENTRY_BY_ID}
            watchMode={watchMode}
            onWatchModeChange={setWatchMode}
            watchedSet={watchedSet}
            spoilerHorizon={effectiveHorizon}
            groupModeEnabled={groupMode.enabled}
            peekedIds={peekedIds}
            selectedEntryId={selectedEntryId}
            onSelectEntry={setSelectedEntryId}
            onToggleWatched={toggleWatched}
            onMarkWatchedAndUnlock={handleMarkWatchedAndUnlock}
            onPeekEntry={handlePeekEntry}
            onJumpToEntry={handleJumpToEntry}
            detailSubTab={detailSubTab}
            onDetailSubTabChange={setDetailSubTab}
          />
        )}

        {activeTab === 'dossiers' && (
          <DossiersView
            dossiers={ALL_DOSSIERS}
            entriesById={ENTRY_BY_ID}
            spoilerHorizon={effectiveHorizon}
            onJumpToEntry={handleJumpToEntry}
          />
        )}

        {activeTab === 'timeline' && (
          <TimelineView
            allEntries={ALL_ENTRIES}
            watchMode={watchMode}
            watchedSet={watchedSet}
            spoilerHorizon={effectiveHorizon}
            onJumpToEntry={handleJumpToEntry}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profiles={profiles}
        activeProfile={activeProfile}
        onCreateProfile={createProfile}
        onRenameProfile={renameProfile}
        onDeleteProfile={deleteProfile}
        exportProgressJson={exportProgressJson}
        importProgressJson={importProgressJson}
        onResetActiveProfile={resetActiveProfile}
      />
    </div>
  );
}

export default App;
