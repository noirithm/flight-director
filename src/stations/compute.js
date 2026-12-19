import { dataTrustStation } from './dataTrust.js';
import { blockersStation } from './blockers.js';
import { stalledWorkStation } from './stalledWork.js';
import { overlappingChangesStation } from './overlappingChanges.js';
import { docsCoverageStation } from './docsCoverage.js';
import { singleOwnerStation } from './singleOwner.js';

const STATIONS = [
  ['data-trust', 'Data Trust'],
  ['blockers', 'Blockers'],
  ['stalled-work', 'Stalled Work'],
  ['overlapping-changes', 'Overlapping Changes'],
  ['docs-coverage', 'Docs Coverage'],
  ['single-owner', 'Single-Owner Risk'],
];

const emptyProject = () =>
  STATIONS.map(([id, label]) => ({
    id,
    label,
    verdict: 'unverified',
    confidence: 'low',
    summary:
      'No open issues in this project yet, so there is nothing to check.',
    evidence: [],
  }));

export const buildStationsFromSnapshot = (snapshot, now = new Date()) => {
  if (snapshot.issues.length === 0) {
    return emptyProject();
  }

  return [
    dataTrustStation(snapshot, now),
    blockersStation(snapshot),
    stalledWorkStation(snapshot, now),
    overlappingChangesStation(snapshot),
    docsCoverageStation(snapshot),
    singleOwnerStation(snapshot),
  ];
};

export const summarize = (stations) => {
  const trust = stations.find((station) => station.id === 'data-trust');

  if (
    stations.some(
      (station) => station.verdict === 'nogo' && station.confidence === 'high'
    )
  ) {
    return 'nogo';
  }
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
