import api, { route } from '@forge/api';
import { getReadinessReport } from './readiness.js';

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

const findIssueTypeId = async (projectKey) => {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/project/${projectKey}`);

  if (!response.ok) {
    throw new Error(`Project lookup failed (${response.status})`);
  }

  const project = await response.json();
  const types = (project.issueTypes || []).filter(
    (type) => !type.subtask && type.hierarchyLevel === 0
  );
  const chosen = types.find((type) => type.name === 'Task') || types[0];

  if (!chosen) {
    throw new Error('No standard issue type is available in this project');
  }
  return chosen.id;
};

export const createBlockerTask = async (payload) => {
  const projectKey = resolveProjectKey(payload);
  const summary = String(payload.summary || '').trim().slice(0, 200);

  if (!PROJECT_KEY.test(projectKey)) {
    return {
      created: false,
      error: 'A valid Jira project key is needed, for example SALES.',
    };
  }
  if (!summary) {
    return { created: false, error: 'A task title is needed.' };
  }

  try {
    const issueTypeId = await findIssueTypeId(projectKey);
    const response = await api.asUser().requestJira(route`/rest/api/3/issue`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          summary,
          issuetype: { id: issueTypeId },
        },
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error(`Issue creation failed (${response.status}): ${detail}`);
      return {
        created: false,
        error: `Jira did not accept the new task (status ${response.status}).`,
      };
    }

    const issue = await response.json();
    return { created: true, key: issue.key, project: projectKey, summary };
  } catch (error) {
    console.error(error);
    return { created: false, error: 'The task could not be created.' };
  }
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
