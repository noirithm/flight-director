import { dataTrustStation } from './dataTrust';
import { blockersStation } from './blockers';
import { stalledWorkStation } from './stalledWork';
import { overlappingChangesStation } from './overlappingChanges';
import { sampleStations } from './sample';

export const buildStations = async (projectKey) => {
  const [trust, blockers, stalled, overlaps] = await Promise.all([
    dataTrustStation(projectKey),
    blockersStation(projectKey),
    stalledWorkStation(projectKey),
    overlappingChangesStation(projectKey),
  ]);
  return [trust, blockers, stalled, overlaps, ...sampleStations()];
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
