import { searchIssues } from '../jira';
import { unverified } from './common';

export const blockersStation = async (projectKey) => {
  const base = { id: 'blockers', label: 'Blockers', evidence: [] };

  if (!projectKey) {
    return unverified(base, 'No project is selected, so blockers cannot be read.');
  }

  try {
    const jql =
      `project = "${projectKey}" AND statusCategory != Done ` +
      `AND (priority = Highest OR labels = blocker) ORDER BY created DESC`;
    const issues = await searchIssues(jql);

    if (issues.length === 0) {
      return {
        ...base,
        verdict: 'go',
        confidence: 'high',
        summary: 'No unresolved blocker issues in this project.',
      };
    }

    return {
      ...base,
      verdict: 'nogo',
      confidence: 'high',
      summary: `${issues.length} unresolved blocker issue${issues.length === 1 ? '' : 's'} in this project.`,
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
