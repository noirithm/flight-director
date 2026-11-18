export const STATION_IDS = [
  'data-trust',
  'blockers',
  'stalled-work',
  'overlapping-changes',
  'docs-coverage',
  'single-owner',
];

const ALIASES = {
  'single-owner-risk': 'single-owner',
  'data-quality': 'data-trust',
  blocker: 'blockers',
  docs: 'docs-coverage',
};

export const VERDICT_LABELS = {
  go: 'GO',
  hold: 'HOLD',
  nogo: 'NO-GO',
  unverified: 'UNVERIFIED',
};

const MAX_EVIDENCE = 10;

export const normalizeStationId = (input) => {
  const id = String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  const resolved = ALIASES[id] || id;
  return STATION_IDS.includes(resolved) ? resolved : null;
};

export const followUpSummary = (label) => `Flight Director: resolve ${label}`;

const paragraph = (value) => ({
  type: 'paragraph',
  content: [{ type: 'text', text: value }],
});

const bulletList = (items) => ({
  type: 'bulletList',
  content: items.map((item) => ({
    type: 'listItem',
    content: [paragraph(item)],
  })),
});

export const buildFollowUpDoc = ({ station, projectKey, now = new Date() }) => {
  const content = [
    paragraph(
      `${station.label} is ${VERDICT_LABELS[station.verdict]} for ${projectKey} (${station.confidence} confidence).`
    ),
    paragraph(station.summary),
  ];

  const checks = station.checks || [];
  if (checks.length > 0) {
    content.push(paragraph('Measurements:'));
    content.push(
      bulletList(checks.map((check) => `${check.label}: ${check.percent}%`))
    );
  }

  const evidence = station.evidence || [];
  if (evidence.length > 0) {
    content.push(paragraph('Issues involved:'));
    content.push(
      bulletList(
        evidence.slice(0, MAX_EVIDENCE).map((issue) => `${issue.key}: ${issue.summary}`)
      )
    );
    if (evidence.length > MAX_EVIDENCE) {
      content.push(paragraph(`and ${evidence.length - MAX_EVIDENCE} more.`));
    }
  }

  content.push(
    paragraph(
      `Created by Flight Director from a release readiness check on ${now.toISOString().slice(0, 10)}. Run the check again after fixing this.`
    )
  );

  return { type: 'doc', version: 1, content };
};
