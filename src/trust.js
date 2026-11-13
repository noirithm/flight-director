const STALE_DAYS = 30;
const MIN_ISSUES = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

const parseJiraDate = (value) =>
  new Date(String(value).replace(/([+-]\d\d)(\d\d)$/, '$1:$2'));

const percent = (count, total) => Math.round((count / total) * 100);

export const scoreTrust = (issues, now = new Date()) => {
  const total = issues.length;

  if (total < MIN_ISSUES) {
    return { total, enough: false, score: 0, checks: [] };
  }

  const assigned = issues.filter((issue) => issue.fields.assignee).length;
  const withComponents = issues.filter(
    (issue) => (issue.fields.components || []).length > 0
  ).length;
  const fresh = issues.filter(
    (issue) => now - parseJiraDate(issue.fields.updated) <= STALE_DAYS * DAY_MS
  ).length;

  const checks = [
    { id: 'assignee', label: 'Assignee set', percent: percent(assigned, total) },
    { id: 'components', label: 'Component set', percent: percent(withComponents, total) },
    { id: 'fresh', label: `Updated in ${STALE_DAYS} days`, percent: percent(fresh, total) },
  ];

  const score = Math.round(
    checks.reduce((sum, check) => sum + check.percent, 0) / checks.length
  );

  return { total, enough: true, score, checks };
};

export const trustVerdict = ({ enough, score }) => {
  if (!enough) {
    return { verdict: 'unverified', confidence: 'low' };
  }
  if (score >= 80) {
    return { verdict: 'go', confidence: 'high' };
  }
  if (score >= 50) {
    return { verdict: 'hold', confidence: 'medium' };
  }
  return { verdict: 'unverified', confidence: 'low' };
};
