import phase1 from './phase1.json';
import phase2 from './phase2.json';
import phase3 from './phase3.json';
import phase4 from './phase4.json';
import phase5 from './phase5.json';
import phase6 from './phase6.json';
import dossiers from './dossiers.json';
import type { Dossier, McuEntry } from '../types/mcu';

export const ALL_ENTRIES: McuEntry[] = [
  ...(phase1 as McuEntry[]),
  ...(phase2 as McuEntry[]),
  ...(phase3 as McuEntry[]),
  ...(phase4 as McuEntry[]),
  ...(phase5 as McuEntry[]),
  ...(phase6 as McuEntry[]),
].sort((a, b) => a.releaseIndex - b.releaseIndex);

export const ALL_DOSSIERS: Dossier[] = dossiers as Dossier[];

export const ENTRY_BY_ID: Record<string, McuEntry> = Object.fromEntries(
  ALL_ENTRIES.map((entry) => [entry.id, entry])
);

export const ENTRY_BY_RELEASE_INDEX: Record<number, McuEntry> = Object.fromEntries(
  ALL_ENTRIES.map((entry) => [entry.releaseIndex, entry])
);
