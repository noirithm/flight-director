import { dataTrustStation } from './dataTrust.js';
import { blockersStation } from './blockers.js';
import { stalledWorkStation } from './stalledWork.js';
import { overlappingChangesStation } from './overlappingChanges.js';
import { docsCoverageStation } from './docsCoverage.js';
import { singleOwnerStation } from './singleOwner.js';

export const buildStationsFromSnapshot = (snapshot, now = new Date()) => [
  dataTrustStation(snapshot, now),
  blockersStation(snapshot),
  stalledWorkStation(snapshot, now),
  overlappingChangesStation(snapshot),
  docsCoverageStation(snapshot),
  singleOwnerStation(snapshot),
];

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
