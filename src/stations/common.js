export const DAY_MS = 24 * 60 * 60 * 1000;

export const unverified = (base, summary) => ({
  ...base,
  verdict: 'unverified',
  confidence: 'low',
  summary,
});

export const isInProgress = (issue) => issue.statusCategory === 'indeterminate';
