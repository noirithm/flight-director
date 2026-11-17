import { findOverlaps } from '../overlap.js';
import { isInProgress, unverified } from './common.js';

const confidenceFor = (withComponent, total) => {
  const coverage = withComponent / total;
  if (coverage >= 0.8) {
    return 'high';
  }
  if (coverage >= 0.5) {
    return 'medium';
  }
  return 'low';
};

export const overlappingChangesStation = (snapshot) => {
  const base = {
    id: 'overlapping-changes',
    label: 'Overlapping Changes',
    evidence: [],
  };

  const { total, withComponent, groups } = findOverlaps(
    snapshot.issues.filter(isInProgress)
  );

  if (total === 0) {
    return {
      ...base,
      verdict: 'go',
      confidence: 'high',
      summary: 'Nothing is in progress, so there is nothing to overlap.',
    };
  }

  if (withComponent === 0) {
    return unverified(
      base,
      'No in-progress issue has a component, so overlaps cannot be checked.'
    );
  }

  const confidence = confidenceFor(withComponent, total);
  const coverage = `${withComponent} of ${total} in-progress issues have a component.`;

  if (groups.length === 0) {
    return {
      ...base,
      verdict: 'go',
      confidence,
      summary: `No component has in-progress work from more than one person. ${coverage}`,
    };
  }

  const evidence = groups.flatMap((group) =>
    group.issues.map((issue) => ({
      key: issue.key,
      summary: `${group.component}: ${issue.summary}${issue.assigneeName ? ` (${issue.assigneeName})` : ''}`,
    }))
  );

  return {
    ...base,
    verdict: 'hold',
    confidence,
    summary: `${groups.length} component${groups.length === 1 ? ' has' : 's have'} in-progress work from more than one person. ${coverage}`,
    evidence,
  };
};
