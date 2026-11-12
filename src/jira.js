import api, { route } from '@forge/api';

export const searchIssues = async (jql, limit = 50) => {
  const response = await api
    .asUser()
    .requestJira(
      route`/rest/api/3/search/jql?jql=${jql}&fields=summary,status&maxResults=${limit}`
    );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Jira search failed (${response.status}): ${detail}`);
  }

  const body = await response.json();
  return body.issues.map((issue) => ({
    key: issue.key,
    summary: issue.fields.summary,
    status: issue.fields.status ? issue.fields.status.name : null,
  }));
};
