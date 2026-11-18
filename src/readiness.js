import {
  buildStations,
  buildStationsFromSnapshot,
  summarize,
} from './stations/index.js';
import { buildSampleSnapshot } from './sample.js';

export const getReadinessReport = async (projectKey, mode = 'live') => {
  if (mode === 'sample') {
    const snapshot = buildSampleSnapshot();
    const stations = buildStationsFromSnapshot(snapshot);
    return {
      source: 'sample',
      projectKey: snapshot.projectKey,
      release: snapshot.release,
      verdict: summarize(stations),
      stations,
    };
  }

  const stations = await buildStations(projectKey);
  return {
    source: 'live',
    projectKey,
    release: null,
    verdict: summarize(stations),
    stations,
  };
};
