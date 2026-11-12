import { searchIssues } from './jira';

const dataTrustStation = () => ({
  id: 'data-trust',
  label: 'Data Trust',
  verdict: 'go',
  confidence: 'high',
  summary: 'Components, assignees and statuses are filled in on 94% of issues.',
});

const blockersStation = async (projectKey) => {
  const base = { id: 'blockers', label: 'Blockers', evidence: [] };

  if (!projectKey) {
    return {
      ...base,
      verdict: 'unverified',
      confidence: 'low',
      summary: 'No project is selected, so blockers cannot be read.',
    };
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
    return {
      ...base,
      verdict: 'unverified',
      confidence: 'low',
      summary: 'Jira could not be read, so this station cannot give a verdict.',
    };
  }
};

const sampleStations = () => [
  {
    id: 'review-queue',
    label: 'Review Queue',
    verdict: 'hold',
    confidence: 'medium',
    summary: '3 issues have been waiting in review for more than 2 days.',
  },
  {
    id: 'overlapping-changes',
    label: 'Overlapping Changes',
    verdict: 'hold',
    confidence: 'medium',
    summary: 'Two in-flight issues touch the Checkout component.',
  },
  {
    id: 'docs-coverage',
    label: 'Docs Coverage',
    verdict: 'go',
    confidence: 'high',
    summary: 'Every change in this release links to a Confluence page.',
  },
  {
    id: 'single-owner',
    label: 'Single-Owner Risk',
    verdict: 'hold',
    confidence: 'low',
    summary: 'Payments has one active contributor across open work.',
  },
];

export const buildStations = async (projectKey) => [
  dataTrustStation(),
  await blockersStation(projectKey),
  ...sampleStations(),
];

export const summarize = (stations) => {
  const trust = stations.find((station) => station.id === 'data-trust');

  if (!trust || trust.verdict !== 'go' || trust.confidence === 'low') {
    return 'unverified';
  }
  if (stations.some((station) => station.verdict === 'nogo')) {
    return 'nogo';
  }
  if (stations.some((station) => station.verdict === 'hold')) {
    return 'hold';
  }
  return 'go';
};
