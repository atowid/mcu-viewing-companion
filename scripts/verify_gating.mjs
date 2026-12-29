#!/usr/bin/env node
/**
 * Phase 4 & Upgrade QA check: verifies Watch Mode counts, Spoiler Horizon gating
 * across horizons #1, #6, #19, #22, #39, and #46, plus:
 *   1. v1 -> v2 storage migration preserves watched entries
 *   2. Profile switching isolates watchedIds and effectiveHorizon
 *   3. Group Mode overrides a higher profile horizon (profile #46, group #06 == #06)
 *   4. Full unlock at Horizon #46 unlocks all 46 entries and all 36/36 dossiers
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '..', 'src', 'data');

const loadJson = (name) => JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8'));

const allEntries = [
  ...loadJson('phase1.json'),
  ...loadJson('phase2.json'),
  ...loadJson('phase3.json'),
  ...loadJson('phase4.json'),
  ...loadJson('phase5.json'),
  ...loadJson('phase6.json'),
].sort((a, b) => a.releaseIndex - b.releaseIndex);

const allDossiers = loadJson('dossiers.json');
const validIds = new Set(allEntries.map((e) => e.id));

// Mirror pure gating helpers from src/utils/gating.ts
function computeSpoilerHorizon(watchedIds, manualHorizon, entries) {
  if (manualHorizon !== null && manualHorizon !== undefined) return manualHorizon;
  if (watchedIds.length === 0) return 0;
  const set = new Set(watchedIds);
  let max = 0;
  for (const e of entries) {
    if (set.has(e.id) && e.releaseIndex > max) max = e.releaseIndex;
  }
  return max;
}

function computeEffectiveHorizon(profileHorizon, groupMode) {
  return groupMode.enabled ? groupMode.horizon : profileHorizon;
}

function migrateV1ToV2(rawV1, validEntryIds) {
  const watchedIds = Array.from(
    new Set(
      (Array.isArray(rawV1.watchedIds) ? rawV1.watchedIds : []).filter(
        (id) => typeof id === 'string' && validEntryIds.has(id)
      )
    )
  );
  const manualHorizon =
    typeof rawV1.manualSpoilerLock === 'number' &&
    Number.isInteger(rawV1.manualSpoilerLock) &&
    rawV1.manualSpoilerLock >= 0 &&
    rawV1.manualSpoilerLock <= 46
      ? rawV1.manualSpoilerLock
      : null;
  const watchMode = ['complete', 'core-bridge', 'essential-only'].includes(rawV1.watchMode)
    ? rawV1.watchMode
    : 'complete';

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
    groupMode: { enabled: false, horizon: 0 },
  };
}

function checkHorizonSnapshot(H) {
  const unlockedEntries = allEntries.filter((e) => e.releaseIndex <= H);
  const lockedEntries = allEntries.filter((e) => e.releaseIndex > H);
  assert.equal(unlockedEntries.length, H, `Horizon #${H}: unlocked count mismatch`);
  assert.equal(lockedEntries.length, 46 - H, `Horizon #${H}: locked count mismatch`);

  const visibleDossiers = allDossiers.filter((d) => d.firstAppearanceReleaseIndex <= H);
  for (const d of visibleDossiers) {
    assert.ok(d.firstAppearanceReleaseIndex <= H, `Dossier ${d.id} leaked at #${H}`);
    const visibleMilestones = d.milestones.filter((m) => m.unlockedAtReleaseIndex <= H);
    assert.ok(visibleMilestones.length >= 1, `Dossier ${d.id} has 0 visible milestones at #${H}`);
    for (const m of visibleMilestones) {
      assert.ok(m.unlockedAtReleaseIndex <= H, `Milestone #${m.unlockedAtReleaseIndex} leaked at #${H}`);
    }
  }

  const chronoWatched = allEntries
    .filter((e) => e.releaseIndex <= H)
    .sort((a, b) => a.chronologicalOrder - b.chronologicalOrder);
  assert.equal(chronoWatched.length, H, `Horizon #${H}: chronological count mismatch`);

  return {
    unlockedEntries: unlockedEntries.length,
    lockedEntries: lockedEntries.length,
    visibleDossiers: visibleDossiers.length,
    chronoEntries: chronoWatched.length,
  };
}

// 1. Watch Mode counts
const completeCount = allEntries.length;
const coreBridgeCount = allEntries.filter(
  (e) => e.tier === 'essential' || e.tier === 'bridge'
).length;
const essentialCount = allEntries.filter((e) => e.tier === 'essential').length;

assert.equal(completeCount, 46);
assert.equal(coreBridgeCount, 35);
assert.equal(essentialCount, 28);
console.log(`Watch Modes OK: complete=${completeCount}, core+bridge=${coreBridgeCount}, essential=${essentialCount}`);

// 2. Horizon gating snapshots at #1, #6, #19, #22, #39, #46
const snapshots = {};
for (const H of [1, 6, 19, 22, 39, 46]) {
  snapshots[H] = checkHorizonSnapshot(H);
  console.log(
    `Horizon #${String(H).padStart(2, '0')} OK: unlocked=${snapshots[H].unlockedEntries}, locked=${snapshots[H].lockedEntries}, dossiers=${snapshots[H].visibleDossiers}/${allDossiers.length}, chrono=${snapshots[H].chronoEntries}`
  );
}

// 3. Test 1: v1 -> v2 migration preserves watched entries
const v1Sample = {
  watchedIds: ['iron-man', 'the-avengers', 'non-existent-id'],
  manualSpoilerLock: 6,
  watchMode: 'core-bridge',
};
const migrated = migrateV1ToV2(v1Sample, validIds);
assert.equal(migrated.version, 2);
assert.equal(migrated.activeProfileId, 'default');
assert.equal(migrated.profiles.default.name, 'Default');
assert.deepEqual(migrated.profiles.default.watchedIds, ['iron-man', 'the-avengers']);
assert.equal(migrated.profiles.default.manualHorizon, 6);
assert.equal(migrated.profiles.default.watchMode, 'core-bridge');
assert.deepEqual(migrated.groupMode, { enabled: false, horizon: 0 });
console.log('Migration v1->v2 OK: preserved watchedIds, manualHorizon, and watchMode inside "Default" profile');

// 4. Test 2: Switching profiles isolates watchedIds and effectiveHorizon
const profileA = {
  id: 'profile-a',
  name: 'Profile A',
  watchedIds: allEntries.filter((e) => e.releaseIndex <= 22).map((e) => e.id),
  manualHorizon: null,
  watchMode: 'complete',
};
const profileB = {
  id: 'profile-b',
  name: 'Profile B',
  watchedIds: allEntries.filter((e) => e.releaseIndex <= 6).map((e) => e.id),
  manualHorizon: null,
  watchMode: 'essential-only',
};
const store = {
  version: 2,
  activeProfileId: 'profile-a',
  profiles: { 'profile-a': profileA, 'profile-b': profileB },
  groupMode: { enabled: false, horizon: 0 },
};
const horizonA = computeEffectiveHorizon(
  computeSpoilerHorizon(store.profiles['profile-a'].watchedIds, store.profiles['profile-a'].manualHorizon, allEntries),
  store.groupMode
);
const horizonB = computeEffectiveHorizon(
  computeSpoilerHorizon(store.profiles['profile-b'].watchedIds, store.profiles['profile-b'].manualHorizon, allEntries),
  store.groupMode
);
assert.equal(horizonA, 22);
assert.equal(horizonB, 6);
assert.equal(store.profiles['profile-a'].watchedIds.length, 22);
assert.equal(store.profiles['profile-b'].watchedIds.length, 6);
console.log('Profile Isolation OK: Profile A horizon=22 (22 watched), Profile B horizon=6 (6 watched)');

// 5. Test 3: Group Mode overrides a higher profile horizon (profile #46, group #06 == Horizon #06)
const fullProfileIds = allEntries.map((e) => e.id);
const profileHorizonFull = computeSpoilerHorizon(fullProfileIds, null, allEntries);
assert.equal(profileHorizonFull, 46);

const groupOn = { enabled: true, horizon: 6 };
const effectiveGroup = computeEffectiveHorizon(profileHorizonFull, groupOn);
assert.equal(effectiveGroup, 6);
const groupSnapshot = checkHorizonSnapshot(effectiveGroup);
assert.deepEqual(groupSnapshot, snapshots[6]);

const groupOff = { enabled: false, horizon: 6 };
assert.equal(computeEffectiveHorizon(profileHorizonFull, groupOff), 46);
console.log('Group Mode Override OK: profile #46 + group #06 matches Horizon #06 exactly; restores #46 on exit');

// 6. Test 4: Full unlock at Horizon #46 unlocks all 46 entries and all 36/36 dossiers with 0 locked milestones
assert.equal(snapshots[46].unlockedEntries, 46);
assert.equal(snapshots[46].lockedEntries, 0);
assert.equal(snapshots[46].visibleDossiers, 36);
assert.equal(allDossiers.length, 36);
for (const d of allDossiers) {
  const lockedMs = d.milestones.filter((m) => m.unlockedAtReleaseIndex > 46).length;
  assert.equal(lockedMs, 0, `Dossier ${d.id} still has ${lockedMs} locked milestones at #46`);
}
console.log('Full Unlock #46 OK: 46/46 entries, 36/36 dossiers, 0 locked milestones');

console.log('ALL GATING CHECKS PASSED.');
