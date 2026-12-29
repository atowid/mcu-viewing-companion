export type EntryType = 'movie' | 'tv';

export type EntryTier = 'essential' | 'bridge' | 'supplementary';

export type WatchMode = 'complete' | 'core-bridge' | 'essential-only';

export type DossierCategory = 'character' | 'artifact' | 'organization' | 'concept';

export type CreditsTiming =
  | 'opening'
  | 'pre-credits'
  | 'mid-credits'
  | 'post-credits'
  | 'audio-only'
  | 're-release';

export interface CastMember {
  actor: string;
  character: string;
}

export interface CallbackLink {
  fromEntryId: string;
  connectionText: string;
}

export interface ConceptItem {
  term: string;
  explanation: string;
}

export interface CreditsScene {
  index: number;
  timing: CreditsTiming;
  label: string;
  summary: string;
  significance: string;
}

export interface AfterWatchDebrief {
  headlineTakeaways: string[];
  callbacksToPrevious: CallbackLink[];
  newConceptsIntroduced: ConceptItem[];
  creditsBreakdown: CreditsScene[];
  openQuestionsAtThisPoint: string[];
}

export interface McuEntry {
  id: string;
  releaseIndex: number;
  movieNumber: number | null;
  tvSeason: string | null;
  title: string;
  type: EntryType;
  phase: 1 | 2 | 3 | 4 | 5 | 6;
  releaseDate: string;
  releaseDateDisplay?: string;
  chronologicalPlacement: string;
  chronologicalOrder: number;
  tier: EntryTier;
  runtimeOrEpisodes: string;
  keyCast: CastMember[];
  preWatchRefresher: string[];
  skipTvRecap?: string;
  creditsAlert: string;
  afterWatchDebrief: AfterWatchDebrief;
}

export interface DossierMilestone {
  unlockedAtReleaseIndex: number;
  entryId: string;
  title: string;
  summary: string;
}

export interface Dossier {
  id: string;
  name: string;
  category: DossierCategory;
  firstAppearanceReleaseIndex: number;
  milestones: DossierMilestone[];
}

export interface UserProfile {
  id: string;
  name: string;
  watchedIds: string[];
  manualHorizon: number | null;
  watchMode: WatchMode;
}

export interface GroupModeState {
  enabled: boolean;
  horizon: number;
}

export interface AppStorageV2 {
  version: 2;
  activeProfileId: string;
  profiles: Record<string, UserProfile>;
  groupMode: GroupModeState;
}
