const STATIONS = [
  {
    id: 'data-trust',
    label: 'Data Trust',
    verdict: 'go',
    confidence: 'high',
    summary: 'Components, assignees and statuses are filled in on 94% of issues.',
  },
  {
    id: 'blockers',
    label: 'Blockers',
    verdict: 'nogo',
    confidence: 'high',
    summary: '2 unresolved blocker issues are linked to this release.',
  },
  {
    id: 'review-queue',
    label: 'Review Queue',
    verdict: 'hold',
    confidence: 'medium',
    summary: '3 issues have been waiting in review for more than 2 days.',
  },
  {
    id: 'overlapping-changes',
    label: 'Overlapping Changes',
    verdict: 'hold',
    confidence: 'medium',
    summary: 'Two in-flight issues touch the Checkout component.',
  },
  {
    id: 'docs-coverage',
    label: 'Docs Coverage',
    verdict: 'go',
    confidence: 'high',
    summary: 'Every change in this release links to a Confluence page.',
  },
  {
    id: 'single-owner',
    label: 'Single-Owner Risk',
    verdict: 'hold',
    confidence: 'low',
    summary: 'Payments has one active contributor across open work.',
  },
];

export const getStations = () => STATIONS;

export const summarize = (stations) => {
  const trust = stations.find((station) => station.id === 'data-trust');

  if (!trust || trust.verdict !== 'go' || trust.confidence === 'low') {
    return 'unverified';
  }
  if (stations.some((station) => station.verdict === 'nogo')) {
    return 'nogo';
  }
  if (stations.some((station) => station.verdict === 'hold')) {
    return 'hold';
  }
  return 'go';
};
