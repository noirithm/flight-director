import { searchIssueFields, getRemoteLinks } from './jira.js';
import { isConfluenceLink } from './docs.js';
import { isInProgress } from './stations/common.js';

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
];

const toIso = (value) => {
  if (!value) {
    return null;
  }
  const date = new Date(String(value).replace(/([+-]\d\d)(\d\d)$/, '$1:$2'));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

export const normalizeIssue = (issue) => {
  const fields = issue.fields || {};
  const status = fields.status;
  const assignee = fields.assignee;

  return {
    key: issue.key,
    summary: fields.summary || '',
    statusCategory:
      status && status.statusCategory ? status.statusCategory.key : null,
    priority: fields.priority ? fields.priority.name : null,
    labels: fields.labels || [],
    components: (fields.components || []).map((component) => component.name),
    assignee: assignee
      ? { id: assignee.accountId, name: assignee.displayName }
      : null,
    updated: toIso(fields.updated),
    documented: null,
  };
};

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
