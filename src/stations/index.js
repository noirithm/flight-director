import { loadLiveSnapshot } from '../snapshot.js';
import { buildStationsFromSnapshot } from './compute.js';
import { unverified } from './common.js';

export { buildStationsFromSnapshot, summarize } from './compute.js';

const STATIONS = [
  ['data-trust', 'Data Trust'],
  ['blockers', 'Blockers'],
  ['stalled-work', 'Stalled Work'],
  ['overlapping-changes', 'Overlapping Changes'],
  ['docs-coverage', 'Docs Coverage'],
  ['single-owner', 'Single-Owner Risk'],
];

const allUnverified = (summary) =>
  STATIONS.map(([id, label]) => unverified({ id, label, evidence: [] }, summary));

export const buildStations = async (projectKey) => {
  if (!projectKey) {
    return allUnverified('No project is selected, so nothing can be checked.');
  }

  try {
    const snapshot = await loadLiveSnapshot(projectKey);
    return buildStationsFromSnapshot(snapshot);
  } catch (error) {
    console.error(error);
    return allUnverified('Jira could not be read, so this station cannot give a verdict.');
  }
};
