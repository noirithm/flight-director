import { searchIssueFields } from '../jira';
import { scoreTrust, trustVerdict } from '../trust';
import { unverified } from './common';

export const dataTrustStation = async (projectKey) => {
  const base = { id: 'data-trust', label: 'Data Trust', checks: [] };

  if (!projectKey) {
    return unverified(
      base,
      'No project is selected, so data quality cannot be measured.'
    );
  }

  try {
    const jql =
      `project = "${projectKey}" AND statusCategory != Done ` +
      `ORDER BY updated DESC`;
    const issues = await searchIssueFields(
      jql,
      ['assignee', 'components', 'updated'],
      100
    );
    const result = scoreTrust(issues);
    const { verdict, confidence } = trustVerdict(result);

    return {
      ...base,
      verdict,
      confidence,
      checks: result.checks,
      summary: result.enough
        ? `Data quality is ${result.score}% across ${result.total} open issues.`
        : `Only ${result.total} open issues, which is too few to judge data quality.`,
    };
  } catch (error) {
    console.error(error);
    return unverified(base, 'Jira could not be read, so data quality is unknown.');
  }
};
