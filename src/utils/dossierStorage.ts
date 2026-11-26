export interface ActRecord {
  actId: number;
  completed: boolean;
  stars: number;
  bestScore: number;
  bestTimeMs: number;
  bestHeadshots: number;
}

export interface OperativeDossier {
  codename: string;
  highestUnlockedAct: number;
  lastPlayedAct: number;
  totalAuraScore: number;
  acts: Record<number, ActRecord>;
}

const STORAGE_KEY = 'hukum2_directors_cut_v2';

const DEFAULT_DOSSIER: OperativeDossier = {
  codename: 'TIGER',
  highestUnlockedAct: 1,
  lastPlayedAct: 1,
  totalAuraScore: 0,
  acts: {}
};

export function loadDossier(): OperativeDossier {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DOSSIER, acts: {} };
    const parsed = JSON.parse(raw);
    return {
      codename: typeof parsed.codename === 'string' && parsed.codename.trim() ? parsed.codename : 'TIGER',
      highestUnlockedAct: Math.max(1, Math.min(4, Number(parsed.highestUnlockedAct) || 1)),
      lastPlayedAct: Math.max(1, Math.min(4, Number(parsed.lastPlayedAct) || 1)),
      totalAuraScore: Number(parsed.totalAuraScore) || 0,
      acts: parsed.acts && typeof parsed.acts === 'object' ? parsed.acts : {}
    };
  } catch {
    return { ...DEFAULT_DOSSIER, acts: {} };
  }
}

export function saveDossier(dossier: OperativeDossier): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dossier));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordActCompletion(
  actId: number,
  score: number,
  stars: number,
  clearTimeMs: number,
  headshots: number
): OperativeDossier {
  const dossier = loadDossier();
  const prev = dossier.acts[actId];

  const nextRecord: ActRecord = {
    actId,
    completed: true,
    stars: Math.max(prev?.stars || 0, stars),
    bestScore: Math.max(prev?.bestScore || 0, score),
    bestTimeMs: prev?.bestTimeMs ? Math.min(prev.bestTimeMs, clearTimeMs) : clearTimeMs,
    bestHeadshots: Math.max(prev?.bestHeadshots || 0, headshots)
  };

  dossier.acts[actId] = nextRecord;
  dossier.highestUnlockedAct = Math.max(dossier.highestUnlockedAct, Math.min(4, actId + 1));
  dossier.lastPlayedAct = Math.min(4, actId + 1);
  dossier.totalAuraScore = Object.values(dossier.acts).reduce((acc, r) => acc + r.bestScore, 0);

  saveDossier(dossier);
  return dossier;
}

export function setLastPlayedAct(actId: number): OperativeDossier {
  const dossier = loadDossier();
  dossier.lastPlayedAct = Math.max(1, Math.min(4, actId));
  saveDossier(dossier);
  return dossier;
}

export function hydrateDossierFromServer(
  profile: {
    display_name?: string;
    highest_level_unlocked?: number;
    last_played_level?: number;
    total_aura_score?: string | number;
  },
  progress: Array<{
    level_number: number;
    status: string;
    best_aura_score: number;
    stars_earned: number;
    fastest_clear_time_ms?: number;
  }> = []
): OperativeDossier {
  const acts: Record<number, ActRecord> = {};
  for (const row of progress) {
    const actId = Math.max(1, Math.min(4, Number(row.level_number) || 1));
    acts[actId] = {
      actId,
      completed: row.status === 'completed' || Number(row.best_aura_score) > 0,
      stars: Number(row.stars_earned) || 0,
      bestScore: Number(row.best_aura_score) || 0,
      bestTimeMs: Number(row.fastest_clear_time_ms) || 0,
      bestHeadshots: 0
    };
  }

  const computedTotal = Object.values(acts).reduce((acc, r) => acc + r.bestScore, 0);
  const next: OperativeDossier = {
    codename: (profile.display_name || 'TIGER').trim() || 'TIGER',
    highestUnlockedAct: Math.max(1, Math.min(4, Number(profile.highest_level_unlocked) || 1)),
    lastPlayedAct: Math.max(1, Math.min(4, Number(profile.last_played_level) || 1)),
    totalAuraScore: Math.max(Number(profile.total_aura_score) || 0, computedTotal),
    acts
  };
  saveDossier(next);
  return next;
}

export function resetDossier(): OperativeDossier {
  const fresh: OperativeDossier = { ...DEFAULT_DOSSIER, acts: {} };
  saveDossier(fresh);
  return fresh;
}
