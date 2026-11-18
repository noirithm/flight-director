import api, { route } from '@forge/api';
import { searchIssueFields } from './jira.js';
import { getReadinessReport } from './readiness.js';
import {
  STATION_IDS,
  buildFollowUpDoc,
  followUpSummary,
  normalizeStationId,
} from './followupDoc.js';

const MAX_LINKS = 3;
const JSON_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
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

const findExisting = async (projectKey, summary) => {
  const phrase = summary
    .replace(/[^A-Za-z0-9 -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const jql =
    `project = "${projectKey}" AND statusCategory != Done ` +
    `AND summary ~ "\\"${phrase}\\""`;
  const issues = await searchIssueFields(jql, ['summary'], 10);
  return issues.find((issue) => issue.fields.summary === summary) || null;
};

const findRelatesLinkType = async () => {
  const response = await api.asUser().requestJira(route`/rest/api/3/issueLinkType`);
  if (!response.ok) {
    return null;
  }
  const body = await response.json();
  const relates = (body.issueLinkTypes || []).find((type) => type.name === 'Relates');
  return relates ? relates.name : null;
};

const linkIssue = async (typeName, newKey, otherKey) => {
  const response = await api.asUser().requestJira(route`/rest/api/3/issueLink`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      type: { name: typeName },
      inwardIssue: { key: newKey },
      outwardIssue: { key: otherKey },
    }),
  });
  return response.ok;
};

const linkEvidence = async (newKey, evidence) => {
  const typeName = await findRelatesLinkType();
  if (!typeName) {
    return [];
  }

  const targets = evidence.slice(0, MAX_LINKS).map((issue) => issue.key);
  const results = await Promise.all(
    targets.map(async (key) => {
      try {
        return (await linkIssue(typeName, newKey, key)) ? key : null;
      } catch (error) {
        console.error(error);
        return null;
      }
    })
  );
  return results.filter(Boolean);
};

const isActionable = (station) =>
  station.verdict === 'hold' ||
  station.verdict === 'nogo' ||
  (station.id === 'data-trust' &&
    station.verdict === 'unverified' &&
    (station.checks || []).length > 0);

export const createFollowUp = async (projectKey, stationInput) => {
  const stationId = normalizeStationId(stationInput);
  if (!stationId) {
    return {
      created: false,
      error: `Unknown check. Use one of: ${STATION_IDS.join(', ')}.`,
    };
  }

  const report = await getReadinessReport(projectKey, 'live');
  const station = report.stations.find((item) => item.id === stationId);

  if (!station) {
    return { created: false, error: 'That check was not found.' };
  }
  if (station.verdict === 'go') {
    return {
      created: false,
      reason: `${station.label} is GO, so there is nothing to follow up on.`,
    };
  }
  if (!isActionable(station)) {
    return {
      created: false,
      reason: `${station.label} cannot be judged yet (${station.summary}) so no follow-up was created.`,
    };
  }

  const summary = followUpSummary(station.label);
  const existing = await findExisting(projectKey, summary);
  if (existing) {
    return {
      created: false,
      exists: true,
      key: existing.key,
      reason: `An open follow-up for ${station.label} already exists: ${existing.key}.`,
    };
  }

  const issueTypeId = await findIssueTypeId(projectKey);
  const response = await api.asUser().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        summary,
        issuetype: { id: issueTypeId },
        description: buildFollowUpDoc({ station, projectKey }),
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error(`Follow-up creation failed (${response.status}): ${detail}`);
    return {
      created: false,
      error: `Jira did not accept the new task (status ${response.status}).`,
    };
  }

  const issue = await response.json();
  const linked = await linkEvidence(issue.key, station.evidence || []);

  return {
    created: true,
    key: issue.key,
    project: projectKey,
    station: station.label,
    linked,
  };
};
