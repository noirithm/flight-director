import { analyzeOwnership } from '../owners.js';
import { unverified } from './common.js';

const MIN_ASSIGNED = 5;
const CONCENTRATION_LIMIT = 50;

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

export const singleOwnerStation = (snapshot) => {
  const base = { id: 'single-owner', label: 'Single-Owner Risk', checks: [] };
  const analysis = analyzeOwnership(snapshot.issues);

  if (analysis.assigned < MIN_ASSIGNED) {
    return unverified(
      base,
      `Only ${analysis.assigned} assigned open issues, which is too few to judge ownership.`
    );
  }

  const top = analysis.people[0];
  const concentrated = top.share >= CONCENTRATION_LIMIT;
  const owned = analysis.singleOwnerComponents;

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
    confidence: confidenceFor(analysis.assigned, analysis.total, snapshot.truncated),
    summary: parts.join(' '),
    checks,
  };
};
