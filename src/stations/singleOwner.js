import { searchIssueFields } from '../jira';
import { analyzeOwnership } from '../owners';
import { unverified } from './common';

const MIN_ASSIGNED = 5;
const CONCENTRATION_LIMIT = 50;
const FETCH_LIMIT = 100;

const confidenceFor = (assigned, total, truncated) => {
  const coverage = assigned / total;
  let level = 'low';
  if (coverage >= 0.8) {
    level = 'high';
  } else if (coverage >= 0.5) {
    level = 'medium';
  }
  return truncated && level === 'high' ? 'medium' : level;
};

export const singleOwnerStation = async (projectKey) => {
  const base = { id: 'single-owner', label: 'Single-Owner Risk', checks: [] };

  if (!projectKey) {
    return unverified(
      base,
      'No project is selected, so ownership cannot be checked.'
    );
  }

  try {
    const jql =
      `project = "${projectKey}" AND statusCategory != Done ` +
      `ORDER BY updated DESC`;
    const issues = await searchIssueFields(
      jql,
      ['assignee', 'components'],
      FETCH_LIMIT
    );
    const analysis = analyzeOwnership(issues);

    if (analysis.assigned < MIN_ASSIGNED) {
      return unverified(
        base,
        `Only ${analysis.assigned} assigned open issues, which is too few to judge ownership.`
      );
    }

    const top = analysis.people[0];
    const concentrated = top.share >= CONCENTRATION_LIMIT;
    const owned = analysis.singleOwnerComponents;
    const truncated = issues.length >= FETCH_LIMIT;

    const checks = analysis.people.slice(0, 3).map((person) => ({
      id: `person-${person.id}`,
      label: `${person.name} (of assigned)`,
      percent: person.share,
    }));
    checks.push({
      id: 'unassigned',
      label: 'Unassigned (of all open)',
      percent: analysis.unassignedPercent,
    });

    const parts = [
      concentrated
        ? `${top.name} holds ${top.share}% of assigned open work.`
        : `Open work is spread across ${analysis.people.length} people; the largest share is ${top.share}%.`,
    ];
    if (owned.length > 0) {
      parts.push(
        `${owned.length} component${owned.length === 1 ? ' has' : 's have'} all assigned open work with one person.`
      );
    }

    return {
      ...base,
      verdict: concentrated || owned.length > 0 ? 'hold' : 'go',
      confidence: confidenceFor(analysis.assigned, analysis.total, truncated),
      summary: parts.join(' '),
      checks,
    };
  } catch (error) {
    console.error(error);
    return unverified(
      base,
      'Jira could not be read, so this station cannot give a verdict.'
    );
  }
};
