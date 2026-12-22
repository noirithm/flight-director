import { searchIssueFields, getRemoteLinks } from './jira.js';
import { isConfluenceLink } from './docs.js';
import { isInProgress } from './stations/common.js';
import { normalizeIssue } from './normalize.js';

const FETCH_LIMIT = 100;
export const DOCS_CAP = 25;

const FIELDS = [
  'summary',
  'status',
  'priority',
  'labels',
  'assignee',
  'components',
  'updated',
  'issuelinks',
];

const attachDocs = async (issues) => {
  const targets = issues.filter(isInProgress).slice(0, DOCS_CAP);
  const results = await Promise.all(
    targets.map(async (issue) => {
      const links = await getRemoteLinks(issue.key);
      return { issue, documented: links.some(isConfluenceLink) };
    })
  );
  results.forEach(({ issue, documented }) => {
    issue.documented = documented;
  });
};

export const loadLiveSnapshot = async (projectKey) => {
  const jql =
    `project = "${projectKey}" AND statusCategory != Done ` +
    `ORDER BY updated DESC`;
  const raw = await searchIssueFields(jql, FIELDS, FETCH_LIMIT);
  const issues = raw.map(normalizeIssue);

  let docsError = false;
  try {
    await attachDocs(issues);
  } catch (error) {
    console.error(error);
    docsError = true;
  }

  return {
    source: 'live',
    projectKey,
    truncated: raw.length >= FETCH_LIMIT,
    docsError,
    issues,
  };
};
