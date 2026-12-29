import type {
  AppStorageV2,
  Dossier,
  DossierMilestone,
  GroupModeState,
  McuEntry,
  WatchMode,
} from '../types/mcu';

export interface VisibleDossierResult {
  dossier: Dossier;
  visibleMilestones: DossierMilestone[];
  lockedCount: number;
}

export function computeSpoilerHorizon(
  watchedIds: string[],
  manualSpoilerLock: number | null,
  entries: McuEntry[]
): number {
  if (manualSpoilerLock !== null) {
    return manualSpoilerLock;
  }
  if (watchedIds.length === 0) {
    return 0;
  }
  const watchedSet = new Set(watchedIds);
  let maxIndex = 0;
  for (const entry of entries) {
    if (watchedSet.has(entry.id) && entry.releaseIndex > maxIndex) {
      maxIndex = entry.releaseIndex;
    }
  }
  return maxIndex;
}

export function computeEffectiveHorizon(
  profileHorizon: number,
  groupMode: GroupModeState
): number {
  if (groupMode.enabled) {
    return groupMode.horizon;
  }
  return profileHorizon;
}

function normalizeWatchMode(raw: unknown): WatchMode {
  if (raw === 'complete' || raw === 'core-bridge' || raw === 'essential-only') {
    return raw;
  }
  return 'complete';
}

function normalizeHorizon(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 46) {
    return raw;
  }
  return null;
}

export function migrateV1ToV2(
  rawV1: unknown,
  validEntryIds?: Set<string>
): AppStorageV2 {
  const parsed =
    rawV1 && typeof rawV1 === 'object' ? (rawV1 as Record<string, unknown>) : {};
  const rawWatched = Array.isArray(parsed.watchedIds) ? parsed.watchedIds : [];
  const watchedIds = Array.from(
    new Set(
      rawWatched.filter(
        (id): id is string =>
          typeof id === 'string' && (!validEntryIds || validEntryIds.has(id))
      )
    )
  );
  const manualHorizon = normalizeHorizon(
    parsed.manualSpoilerLock ?? parsed.manualHorizon
  );
  const watchMode = normalizeWatchMode(parsed.watchMode);

  return {
    version: 2,
    activeProfileId: 'default',
    profiles: {
      default: {
        id: 'default',
        name: 'Default',
        watchedIds,
        manualHorizon,
        watchMode,
      },
    },
    groupMode: {
      enabled: false,
      horizon: 0,
    },
  };
}

export function filterEntriesByWatchMode(entries: McuEntry[], mode: WatchMode): McuEntry[] {
  if (mode === 'complete') {
    return entries;
  }
  if (mode === 'core-bridge') {
    return entries.filter((entry) => entry.tier === 'essential' || entry.tier === 'bridge');
  }
  return entries.filter((entry) => entry.tier === 'essential');
}

export function isEntryUnlocked(
  entry: McuEntry,
  effectiveHorizon: number,
  peekedIds?: Set<string>,
  groupModeEnabled = false
): boolean {
  if (entry.releaseIndex <= effectiveHorizon) {
    return true;
  }
  if (groupModeEnabled) {
    return false;
  }
  return Boolean(peekedIds && peekedIds.has(entry.id));
}

export function getVisibleDossiers(
  dossiers: Dossier[],
  horizon: number
): VisibleDossierResult[] {
  return dossiers
    .filter((dossier) => dossier.firstAppearanceReleaseIndex <= horizon)
    .map((dossier) => {
      const visibleMilestones = dossier.milestones.filter(
        (m) => m.unlockedAtReleaseIndex <= horizon
      );
      const lockedCount = dossier.milestones.length - visibleMilestones.length;
      return { dossier, visibleMilestones, lockedCount };
    });
}

export function getChronologicalWatchedEntries(
  entries: McuEntry[],
  horizon: number
): McuEntry[] {
  return entries
    .filter((entry) => entry.releaseIndex <= horizon)
    .sort((a, b) => a.chronologicalOrder - b.chronologicalOrder);
}

export function formatEntryLabel(entry: McuEntry): string {
  if (entry.type === 'movie' && entry.movieNumber !== null) {
    return `Movie #${entry.movieNumber}`;
  }
  return `TV · ${entry.tvSeason ?? 'Series'}`;
}

export function getReleaseYear(entry: McuEntry): string {
  return entry.releaseDate.slice(0, 4);
}
