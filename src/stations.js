import { searchIssues, searchIssueFields } from './jira';
import { scoreTrust, trustVerdict } from './trust';

const STALLED_DAYS = 7;

const dataTrustStation = async (projectKey) => {
  const base = { id: 'data-trust', label: 'Data Trust', checks: [] };

  if (!projectKey) {
    return {
      ...base,
      verdict: 'unverified',
      confidence: 'low',
      summary: 'No project is selected, so data quality cannot be measured.',
    };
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
    return {
      ...base,
      verdict: 'unverified',
      confidence: 'low',
      summary: 'Jira could not be read, so data quality is unknown.',
    };
  }
};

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

const stalledWorkStation = async (projectKey) => {
  const base = { id: 'stalled-work', label: 'Stalled Work', evidence: [] };

  if (!projectKey) {
    return {
      ...base,
      verdict: 'unverified',
      confidence: 'low',
      summary: 'No project is selected, so stalled work cannot be read.',
    };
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

export const buildStations = async (projectKey) => {
  const [trust, blockers, stalled] = await Promise.all([
    dataTrustStation(projectKey),
    blockersStation(projectKey),
    stalledWorkStation(projectKey),
  ]);
  return [trust, blockers, stalled, ...sampleStations()];
};

export const summarize = (stations) => {
  const trust = stations.find((station) => station.id === 'data-trust');

  if (
    stations.some(
      (station) => station.verdict === 'nogo' && station.confidence === 'high'
    )
  ) {
    return 'nogo';
  }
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
