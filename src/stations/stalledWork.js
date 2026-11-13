import { searchIssues } from '../jira';
import { unverified } from './common';

const STALLED_DAYS = 7;

export const stalledWorkStation = async (projectKey) => {
  const base = { id: 'stalled-work', label: 'Stalled Work', evidence: [] };

  if (!projectKey) {
    return unverified(
      base,
      'No project is selected, so stalled work cannot be read.'
    );
  }

  try {
    const jql =
      `project = "${projectKey}" AND statusCategory = "In Progress" ` +
      `AND updated <= -${STALLED_DAYS}d ORDER BY updated ASC`;
    const issues = await searchIssues(jql);

    if (issues.length === 0) {
      return {
        ...base,
        verdict: 'go',
        confidence: 'high',
        summary: `Nothing in progress has gone ${STALLED_DAYS} days without an update.`,
      };
    }

    return {
      ...base,
      verdict: 'hold',
      confidence: 'high',
      summary: `${issues.length} in-progress issue${issues.length === 1 ? ' has' : 's have'} had no update for ${STALLED_DAYS}+ days.`,
      evidence: issues,
    };
  } catch (error) {
    console.error(error);
    return unverified(
      base,
      'Jira could not be read, so this station cannot give a verdict.'
    );
  }
};
