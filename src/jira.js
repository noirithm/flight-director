import api, { route } from '@forge/api';

export const searchIssueFields = async (jql, fields, limit = 100) => {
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
