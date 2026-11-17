const BLOCKER_PRIORITIES = ['highest', 'blocker', 'critical'];

const isBlocker = (issue) =>
  (issue.priority && BLOCKER_PRIORITIES.includes(issue.priority.toLowerCase())) ||
  issue.labels.some((label) => label.toLowerCase() === 'blocker');

export const blockersStation = (snapshot) => {
  const base = { id: 'blockers', label: 'Blockers', evidence: [] };
  const blockers = snapshot.issues.filter(isBlocker);

  if (blockers.length === 0) {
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
    summary: `${blockers.length} unresolved blocker issue${blockers.length === 1 ? '' : 's'} in this project.`,
    evidence: blockers.map(({ key, summary }) => ({ key, summary })),
  };
};
