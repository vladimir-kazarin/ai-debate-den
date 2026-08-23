const STORAGE_KEY = 'ai-debate-tally';

export function getTally() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { pip: 0, hazel: 0 };
    const parsed = JSON.parse(raw);
    return { pip: Number(parsed.pip) || 0, hazel: Number(parsed.hazel) || 0 };
  } catch {
    return { pip: 0, hazel: 0 };
  }
}

export function incrementTally(winnerId) {
  const tally = getTally();
  tally[winnerId] = (tally[winnerId] || 0) + 1;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tally));
  } catch {
    // storage unavailable — degrade to a non-persisting in-memory tally rather than blocking the UI
  }
  return tally;
}
