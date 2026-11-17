import { isInProgress, unverified } from './common.js';

export const docsCoverageStation = (snapshot) => {
  const base = { id: 'docs-coverage', label: 'Docs Coverage', evidence: [] };

  if (snapshot.docsError) {
    return unverified(
      base,
      'Linked pages could not be read, so documentation cannot be checked.'
    );
  }

  const inProgress = snapshot.issues.filter(isInProgress);

  if (inProgress.length === 0) {
    return {
      ...base,
      verdict: 'go',
      confidence: 'high',
      summary: 'Nothing is in progress, so there is nothing to document.',
    };
  }

  const checked = inProgress.filter((issue) => issue.documented !== null);
  const missing = checked.filter((issue) => !issue.documented);
  const covered = checked.length - missing.length;
  const truncated = inProgress.length > checked.length;
  const scope = truncated
    ? `the ${checked.length} most recently updated in-progress issues`
    : `${checked.length} in-progress issue${checked.length === 1 ? '' : 's'}`;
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
    summary: `${covered} of ${checked.length} checked link to a Confluence page. Checked ${scope}.`,
    evidence: missing.map(({ key, summary }) => ({ key, summary })),
  };
};
