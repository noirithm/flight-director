export const unverified = (base, summary) => ({
  ...base,
  verdict: 'unverified',
  confidence: 'low',
  summary,
});
