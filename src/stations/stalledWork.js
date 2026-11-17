import { DAY_MS, isInProgress } from './common.js';

const STALLED_DAYS = 7;

export const stalledWorkStation = (snapshot, now = new Date()) => {
  const base = { id: 'stalled-work', label: 'Stalled Work', evidence: [] };

  const stalled = snapshot.issues
    .filter(isInProgress)
    .filter(
      (issue) =>
        issue.updated && now - new Date(issue.updated) >= STALLED_DAYS * DAY_MS
    )
    .sort((a, b) => new Date(a.updated) - new Date(b.updated));

  if (stalled.length === 0) {
    return {
      ...base,
      verdict: 'go',
      confidence: 'high',
      summary: `Nothing in progress has gone ${STALLED_DAYS} days without an update.`,
    };
  }

  return {
    ...base,
    verdict: 'hold',
    confidence: 'high',
    summary: `${stalled.length} in-progress issue${stalled.length === 1 ? ' has' : 's have'} had no update for ${STALLED_DAYS}+ days.`,
    evidence: stalled.map(({ key, summary }) => ({ key, summary })),
  };
};
