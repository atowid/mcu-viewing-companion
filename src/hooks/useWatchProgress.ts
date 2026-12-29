import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppStorageV2,
  GroupModeState,
  McuEntry,
  UserProfile,
  WatchMode,
} from '../types/mcu';
import {
  computeEffectiveHorizon,
  computeSpoilerHorizon,
  migrateV1ToV2,
} from '../utils/gating';

export const STORAGE_KEY_V1 = 'mcu_companion_state_v1';
export const STORAGE_KEY_V2 = 'mcu_companion_state_v2';

function createDefaultStorage(): AppStorageV2 {
  return {
    version: 2,
    activeProfileId: 'default',
    profiles: {
      default: {
        id: 'default',
        name: 'Default',
        watchedIds: [],
        manualHorizon: null,
        watchMode: 'complete',
      },
    },
    groupMode: {
      enabled: false,
      horizon: 0,
    },
  };
}

function sanitizeWatchMode(raw: unknown): WatchMode {
  if (raw === 'complete' || raw === 'core-bridge' || raw === 'essential-only') {
    return raw;
  }
  return 'complete';
}

function sanitizeHorizon(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 46) {
    return raw;
  }
  return null;
}

function sanitizeProfile(
  raw: unknown,
  fallbackId: string,
  validEntryIds: Set<string>
): UserProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id =
    typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : fallbackId;
  const name =
    typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'Default';
  const rawWatched = Array.isArray(obj.watchedIds) ? obj.watchedIds : [];
  const watchedIds = Array.from(
    new Set(
      rawWatched.filter(
        (entryId): entryId is string =>
          typeof entryId === 'string' && validEntryIds.has(entryId)
      )
    )
  );
  const manualHorizon = sanitizeHorizon(obj.manualHorizon ?? obj.manualSpoilerLock);
  const watchMode = sanitizeWatchMode(obj.watchMode);
  return { id, name, watchedIds, manualHorizon, watchMode };
}

function sanitizeGroupMode(raw: unknown): GroupModeState {
  if (!raw || typeof raw !== 'object') {
    return { enabled: false, horizon: 0 };
  }
  const obj = raw as Record<string, unknown>;
  const enabled = Boolean(obj.enabled);
  const horizon = sanitizeHorizon(obj.horizon) ?? 0;
  return { enabled, horizon };
}

function parseV2Object(
  parsed: Record<string, unknown>,
  validEntryIds: Set<string>
): AppStorageV2 | null {
  if (!parsed.profiles || typeof parsed.profiles !== 'object') return null;
  const rawProfiles = parsed.profiles as Record<string, unknown>;
  const cleanProfiles: Record<string, UserProfile> = {};
  for (const [key, value] of Object.entries(rawProfiles)) {
    const profile = sanitizeProfile(value, key, validEntryIds);
    if (profile) {
      cleanProfiles[profile.id] = profile;
    }
  }
  const ids = Object.keys(cleanProfiles);
  if (ids.length === 0) return null;
  const activeProfileId =
    typeof parsed.activeProfileId === 'string' && cleanProfiles[parsed.activeProfileId]
      ? parsed.activeProfileId
      : ids[0];
  return {
    version: 2,
    activeProfileId,
    profiles: cleanProfiles,
    groupMode: sanitizeGroupMode(parsed.groupMode),
  };
}

function generateProfileId(existingIds: Set<string>): string {
  let candidate = `profile-${Date.now().toString(36)}`;
  let suffix = 1;
  while (existingIds.has(candidate)) {
    candidate = `profile-${Date.now().toString(36)}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function loadInitialStorage(validEntryIds: Set<string>): AppStorageV2 {
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Record<string, unknown>;
      const valid = parseV2Object(parsed, validEntryIds);
      if (valid) return valid;
    }

    const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as unknown;
      const migrated = migrateV1ToV2(parsedV1, validEntryIds);
      try {
        window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(migrated));
      } catch {
        // Ignore write error
      }
      return migrated;
    }
  } catch {
    // Fall through to default state
  }
  return createDefaultStorage();
}

export function useWatchProgress(entries: McuEntry[]) {
  const validEntryIds = useMemo(() => new Set(entries.map((e) => e.id)), [entries]);
  const entryById = useMemo(
    () => new Map(entries.map((e) => [e.id, e])),
    [entries]
  );

  const [storage, setStorage] = useState<AppStorageV2>(() =>
    loadInitialStorage(validEntryIds)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(storage));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [storage]);

  const profiles = useMemo(
    () => Object.values(storage.profiles),
    [storage.profiles]
  );

  const activeProfile: UserProfile =
    storage.profiles[storage.activeProfileId] ??
    profiles[0] ??
    createDefaultStorage().profiles.default;

  const watchedSet = useMemo(
    () => new Set(activeProfile.watchedIds),
    [activeProfile.watchedIds]
  );

  const profileHorizon = useMemo(
    () =>
      computeSpoilerHorizon(
        activeProfile.watchedIds,
        activeProfile.manualHorizon,
        entries
      ),
    [activeProfile.watchedIds, activeProfile.manualHorizon, entries]
  );

  const effectiveHorizon = useMemo(
    () => computeEffectiveHorizon(profileHorizon, storage.groupMode),
    [profileHorizon, storage.groupMode]
  );

  const updateActiveProfile = useCallback(
    (updater: (profile: UserProfile) => UserProfile) => {
      setStorage((prev) => {
        const current = prev.profiles[prev.activeProfileId];
        if (!current) return prev;
        return {
          ...prev,
          profiles: {
            ...prev.profiles,
            [prev.activeProfileId]: updater(current),
          },
        };
      });
    },
    []
  );

  const toggleWatched = useCallback(
    (entryId: string) => {
      const target = entryById.get(entryId);
      setStorage((prev) => {
        if (prev.groupMode.enabled && target && target.releaseIndex > prev.groupMode.horizon) {
          return prev;
        }
        const current = prev.profiles[prev.activeProfileId];
        if (!current) return prev;
        const exists = current.watchedIds.includes(entryId);
        const nextWatched = exists
          ? current.watchedIds.filter((id) => id !== entryId)
          : [...current.watchedIds, entryId];
        return {
          ...prev,
          profiles: {
            ...prev.profiles,
            [prev.activeProfileId]: { ...current, watchedIds: nextWatched },
          },
        };
      });
    },
    [entryById]
  );

  const markWatched = useCallback(
    (entryId: string) => {
      const target = entryById.get(entryId);
      setStorage((prev) => {
        if (prev.groupMode.enabled && target && target.releaseIndex > prev.groupMode.horizon) {
          return prev;
        }
        const current = prev.profiles[prev.activeProfileId];
        if (!current || current.watchedIds.includes(entryId)) return prev;
        return {
          ...prev,
          profiles: {
            ...prev.profiles,
            [prev.activeProfileId]: {
              ...current,
              watchedIds: [...current.watchedIds, entryId],
            },
          },
        };
      });
    },
    [entryById]
  );

  const setManualSpoilerLock = useCallback(
    (lock: number | null) => {
      updateActiveProfile((profile) => ({ ...profile, manualHorizon: lock }));
    },
    [updateActiveProfile]
  );

  const setWatchMode = useCallback(
    (watchMode: WatchMode) => {
      updateActiveProfile((profile) => ({ ...profile, watchMode }));
    },
    [updateActiveProfile]
  );

  const switchProfile = useCallback((profileId: string) => {
    setStorage((prev) => {
      if (!prev.profiles[profileId]) return prev;
      return { ...prev, activeProfileId: profileId };
    });
  }, []);

  const createProfile = useCallback((name: string): { ok: boolean; error?: string } => {
    const trimmed = name.trim();
    if (!trimmed) {
      return { ok: false, error: 'Profile name cannot be empty.' };
    }
    setStorage((prev) => {
      const newId = generateProfileId(new Set(Object.keys(prev.profiles)));
      return {
        ...prev,
        activeProfileId: newId,
        profiles: {
          ...prev.profiles,
          [newId]: {
            id: newId,
            name: trimmed,
            watchedIds: [],
            manualHorizon: null,
            watchMode: 'complete',
          },
        },
      };
    });
    return { ok: true };
  }, []);

  const renameProfile = useCallback(
    (profileId: string, newName: string): { ok: boolean; error?: string } => {
      const trimmed = newName.trim();
      if (!trimmed) {
        return { ok: false, error: 'Profile name cannot be empty.' };
      }
      setStorage((prev) => {
        const target = prev.profiles[profileId];
        if (!target) return prev;
        return {
          ...prev,
          profiles: {
            ...prev.profiles,
            [profileId]: { ...target, name: trimmed },
          },
        };
      });
      return { ok: true };
    },
    []
  );

  const deleteProfile = useCallback(
    (profileId: string): { ok: boolean; error?: string } => {
      let failed = false;
      setStorage((prev) => {
        const ids = Object.keys(prev.profiles);
        if (ids.length <= 1 || !prev.profiles[profileId]) {
          failed = true;
          return prev;
        }
        const nextProfiles = { ...prev.profiles };
        delete nextProfiles[profileId];
        const remainingIds = Object.keys(nextProfiles);
        const nextActive =
          prev.activeProfileId === profileId ? remainingIds[0] : prev.activeProfileId;
        return {
          ...prev,
          activeProfileId: nextActive,
          profiles: nextProfiles,
        };
      });
      if (failed) {
        return { ok: false, error: 'Cannot delete the last remaining profile.' };
      }
      return { ok: true };
    },
    []
  );

  const setGroupModeEnabled = useCallback((enabled: boolean) => {
    setStorage((prev) => ({
      ...prev,
      groupMode: {
        ...prev.groupMode,
        enabled,
      },
    }));
  }, []);

  const setGroupModeHorizon = useCallback((horizon: number) => {
    const safe = Math.max(0, Math.min(46, Math.round(horizon)));
    setStorage((prev) => ({
      ...prev,
      groupMode: {
        ...prev.groupMode,
        horizon: safe,
      },
    }));
  }, []);

  const exportProgressJson = useCallback(
    (scope: 'profile' | 'all' = 'profile') => {
      if (scope === 'all') {
        return JSON.stringify(
          {
            version: 2,
            scope: 'all',
            exportedAt: new Date().toISOString(),
            activeProfileId: storage.activeProfileId,
            profiles: storage.profiles,
            groupMode: storage.groupMode,
          },
          null,
          2
        );
      }
      return JSON.stringify(
        {
          version: 2,
          scope: 'profile',
          exportedAt: new Date().toISOString(),
          profile: activeProfile,
        },
        null,
        2
      );
    },
    [storage, activeProfile]
  );

  const importProgressJson = useCallback(
    (jsonText: string): { ok: boolean; message?: string; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'JSON must be an object.' };
        }

        // Case 1: Full v2 export (all profiles)
        if (parsed.profiles && typeof parsed.profiles === 'object') {
          const valid = parseV2Object(parsed, validEntryIds);
          if (!valid) {
            return { ok: false, error: 'No valid profiles found in JSON.' };
          }
          setStorage(valid);
          const count = Object.keys(valid.profiles).length;
          return { ok: true, message: `Imported ${count} profile${count === 1 ? '' : 's'}.` };
        }

        // Case 2: Single v2 profile export
        if (parsed.profile && typeof parsed.profile === 'object') {
          const imported = sanitizeProfile(parsed.profile, 'imported', validEntryIds);
          if (!imported) {
            return { ok: false, error: 'Invalid profile payload in JSON.' };
          }
          setStorage((prev) => {
            const targetId = prev.activeProfileId;
            const current = prev.profiles[targetId];
            return {
              ...prev,
              profiles: {
                ...prev.profiles,
                [targetId]: {
                  ...imported,
                  id: targetId,
                  name: current ? current.name : imported.name,
                },
              },
            };
          });
          return { ok: true, message: 'Imported progress into active profile.' };
        }

        // Case 3: Legacy v1 export
        if (Array.isArray(parsed.watchedIds)) {
          const migrated = migrateV1ToV2(parsed, validEntryIds);
          const legacyProfile = migrated.profiles.default;
          setStorage((prev) => {
            const targetId = prev.activeProfileId;
            const current = prev.profiles[targetId];
            return {
              ...prev,
              profiles: {
                ...prev.profiles,
                [targetId]: {
                  ...legacyProfile,
                  id: targetId,
                  name: current ? current.name : 'Default',
                },
              },
            };
          });
          return { ok: true, message: 'Migrated and imported legacy v1 progress into active profile.' };
        }

        return { ok: false, error: 'Unrecognized JSON export format.' };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Invalid JSON format.',
        };
      }
    },
    [validEntryIds]
  );

  const resetActiveProfile = useCallback(() => {
    updateActiveProfile((profile) => ({
      ...profile,
      watchedIds: [],
      manualHorizon: null,
      watchMode: 'complete',
    }));
  }, [updateActiveProfile]);

  return {
    profiles,
    activeProfile,
    activeProfileId: activeProfile.id,
    groupMode: storage.groupMode,
    watchedIds: activeProfile.watchedIds,
    watchedSet,
    manualSpoilerLock: activeProfile.manualHorizon,
    watchMode: activeProfile.watchMode,
    profileHorizon,
    effectiveHorizon,
    spoilerHorizon: effectiveHorizon,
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
  };
}
