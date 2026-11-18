import { getReadinessReport } from './readiness.js';
import { createFollowUp } from './followup.js';

const PROJECT_KEY = /^[A-Z][A-Z0-9_]+$/;

const CALLS = {
  go: 'GO',
  hold: 'HOLD',
  nogo: 'NO-GO',
  unverified: 'UNVERIFIED',
};

const resolveProjectKey = (payload) => {
  const jira = (payload.context && payload.context.jira) || {};
  return String(jira.projectKey || payload.projectKey || '')
    .trim()
    .toUpperCase();
};

const compactStation = (station) => ({
  station: station.label,
  verdict: CALLS[station.verdict],
  confidence: station.confidence,
  summary: station.summary,
  issues: (station.evidence || []).slice(0, 5).map((issue) => issue.key),
});

export const checkReleaseReadiness = async (payload) => {
  const sample = String(payload.mode || '').trim().toLowerCase() === 'sample';
  const projectKey = resolveProjectKey(payload);

  if (!sample && !PROJECT_KEY.test(projectKey)) {
    return {
      error: 'A valid Jira project key is needed, for example SALES.',
    };
  }

  try {
    const report = await getReadinessReport(
      projectKey,
      sample ? 'sample' : 'live'
    );
    return {
      source: report.source,
      note:
        report.source === 'sample'
          ? 'This is built-in sample data, not a real project.'
          : undefined,
      project: report.projectKey,
      overall: CALLS[report.verdict],
      stations: report.stations.map(compactStation),
    };
  } catch (error) {
    console.error(error);
    return { error: 'Release readiness could not be checked.' };
  }
};

export const resolveStation = async (payload) => {
  const projectKey = resolveProjectKey(payload);

  if (!PROJECT_KEY.test(projectKey) || projectKey === 'SAMPLE') {
    return {
      created: false,
      error:
        'A real Jira project key is needed, for example SALES. Follow-up tasks cannot be created for the sample release.',
    };
  }

  try {
    return await createFollowUp(projectKey, payload.station);
  } catch (error) {
    console.error(error);
    return { created: false, error: 'The follow-up task could not be created.' };
  }
};
