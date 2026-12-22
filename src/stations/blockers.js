const lower = (value) => String(value || '').toLowerCase();

const isMarkedBlocker = (issue) =>
  lower(issue.priority) === 'blocker' ||
  issue.labels.some((label) => lower(label) === 'blocker') ||
  (issue.blocks || []).length > 0;

const isHighestPriority = (issue) => lower(issue.priority) === 'highest';

const brief = ({ key, summary }) => ({ key, summary });

export const blockersStation = (snapshot) => {
  const base = { id: 'blockers', label: 'Blockers', evidence: [] };

  const marked = snapshot.issues.filter(isMarkedBlocker);
  const high = snapshot.issues.filter(
    (issue) => !isMarkedBlocker(issue) && isHighestPriority(issue)
  );

  if (marked.length > 0) {
    const extra =
      high.length > 0
        ? ` ${high.length} more ${high.length === 1 ? 'has' : 'have'} the highest priority.`
        : '';
    return {
      ...base,
      verdict: 'nogo',
      confidence: 'high',
      summary: `${marked.length} unresolved issue${marked.length === 1 ? ' is' : 's are'} marked as ${marked.length === 1 ? 'a blocker' : 'blockers'}.${extra}`,
      evidence: [...marked.map(brief), ...high.map(brief)],
    };
  }

  if (high.length > 0) {
    return {
      ...base,
      verdict: 'hold',
      confidence: 'medium',
      summary: `No issue is marked as a blocker, but ${high.length} unresolved issue${high.length === 1 ? ' has' : 's have'} the highest priority.`,
      evidence: high.map(brief),
    };
  }

  return {
    ...base,
    verdict: 'go',
    confidence: 'high',
    summary: 'No unresolved issues are marked as blockers.',
  };
};
