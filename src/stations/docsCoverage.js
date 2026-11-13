import { searchIssues, getRemoteLinks } from '../jira';
import { isConfluenceLink } from '../docs';
import { unverified } from './common';

const CAP = 25;

export const docsCoverageStation = async (projectKey) => {
  const base = { id: 'docs-coverage', label: 'Docs Coverage', evidence: [] };

  if (!projectKey) {
    return unverified(base, 'No project is selected, so docs cannot be checked.');
  }

  try {
    const jql =
      `project = "${projectKey}" AND statusCategory = "In Progress" ` +
      `ORDER BY updated DESC`;
    const found = await searchIssues(jql, CAP + 1);
    const truncated = found.length > CAP;
    const issues = found.slice(0, CAP);

    if (issues.length === 0) {
      return {
        ...base,
        verdict: 'go',
        confidence: 'high',
        summary: 'Nothing is in progress, so there is nothing to document.',
      };
    }

    const results = await Promise.all(
      issues.map(async (issue) => {
        const links = await getRemoteLinks(issue.key);
        return { issue, documented: links.some(isConfluenceLink) };
      })
    );

    const missing = results
      .filter((result) => !result.documented)
      .map((result) => result.issue);
    const covered = results.length - missing.length;
    const scope = truncated
      ? `the ${CAP} most recently updated in-progress issues`
      : `${results.length} in-progress issue${results.length === 1 ? '' : 's'}`;
    const confidence = truncated ? 'medium' : 'high';

    if (missing.length === 0) {
      return {
        ...base,
        verdict: 'go',
        confidence,
        summary: `All of ${scope} link to a Confluence page.`,
      };
    }

    return {
      ...base,
      verdict: 'hold',
      confidence,
      summary: `${covered} of ${results.length} checked link to a Confluence page. Checked ${scope}.`,
      evidence: missing,
    };
  } catch (error) {
    console.error(error);
    return unverified(
      base,
      'Jira could not be read, so this station cannot give a verdict.'
    );
  }
};
