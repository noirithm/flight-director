import api, { route } from '@forge/api';

const search = async (jql, fields, limit) => {
  const response = await api
    .asUser()
    .requestJira(
      route`/rest/api/3/search/jql?jql=${jql}&fields=${fields.join(',')}&maxResults=${limit}`
    );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Jira search failed (${response.status}): ${detail}`);
  }

  const body = await response.json();
  return body.issues;
};

export const searchIssues = async (jql, limit = 50) => {
  const issues = await search(jql, ['summary', 'status'], limit);
  return issues.map((issue) => ({
    key: issue.key,
    summary: issue.fields.summary,
    status: issue.fields.status ? issue.fields.status.name : null,
  }));
};

export const searchIssueFields = (jql, fields, limit = 100) =>
  search(jql, fields, limit);

export const getRemoteLinks = async (issueKey) => {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/remotelink`);

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Remote link lookup failed (${response.status}): ${detail}`);
  }

  return response.json();
};
