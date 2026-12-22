const DAY_MS = 24 * 60 * 60 * 1000;

const PEOPLE = {
  priya: { id: 'sample-priya', name: 'Priya Nair' },
  marcus: { id: 'sample-marcus', name: 'Marcus Lee' },
  sofia: { id: 'sample-sofia', name: 'Sofia Alvarez' },
  tomas: { id: 'sample-tomas', name: 'Tomás Weber' },
  aiko: { id: 'sample-aiko', name: 'Aiko Tanaka' },
};

const IN_PROGRESS = 'indeterminate';
const TO_DO = 'new';

// key, summary, status category, priority, component, person, days since update, linked docs
const ROWS = [
  ['SAMPLE-1', 'Fix payment retry loop', IN_PROGRESS, 'Highest', 'Payments', 'priya', 1, true],
  ['SAMPLE-2', 'Checkout crashes on saved cards', IN_PROGRESS, 'Highest', 'Checkout', 'marcus', 2, false],
  ['SAMPLE-3', 'Update tax rules for EU orders', IN_PROGRESS, 'Medium', 'Payments', 'priya', 12, false],
  ['SAMPLE-4', 'Fix search ranking regression', IN_PROGRESS, 'Highest', 'Search', 'sofia', 3, true],
  ['SAMPLE-5', 'Redesign checkout summary', IN_PROGRESS, 'Medium', 'Checkout', 'tomas', 2, true],
  ['SAMPLE-6', 'Rewrite onboarding email copy', IN_PROGRESS, 'Low', 'Onboarding', 'aiko', 9, false],
  ['SAMPLE-7', 'Export reports as CSV', IN_PROGRESS, 'Medium', 'Reporting', 'aiko', 1, true],
  ['SAMPLE-8', 'Rate limit the search API', IN_PROGRESS, 'Medium', 'Search', 'sofia', 4, true],
  ['SAMPLE-9', 'Migrate the invoices table', IN_PROGRESS, 'High', 'Payments', 'priya', 2, false],
  ['SAMPLE-10', 'Add Apple Pay', TO_DO, 'Medium', 'Payments', 'priya', 5, null],
  ['SAMPLE-11', 'Dark mode for the dashboard', TO_DO, 'Low', 'Reporting', 'aiko', 6, null],
  ['SAMPLE-12', 'Improve search autocomplete', TO_DO, 'Medium', 'Search', 'sofia', 3, null],
  ['SAMPLE-13', 'Add checkout analytics events', TO_DO, 'Medium', 'Checkout', 'marcus', 2, null],
  ['SAMPLE-14', 'Build welcome tour v2', TO_DO, 'Low', 'Onboarding', 'aiko', 8, null],
  ['SAMPLE-15', 'Document the refund policy', TO_DO, 'Low', 'Payments', 'tomas', 7, null],
  ['SAMPLE-16', 'Fix timezones in reports', TO_DO, 'Medium', 'Reporting', 'aiko', 1, null],
  ['SAMPLE-17', 'Clean up old feature flags', TO_DO, 'Low', null, null, 20, null],
  ['SAMPLE-18', 'Add audit logging', TO_DO, 'Medium', 'Checkout', 'marcus', 10, null],
];

const EXTRAS = {
  'SAMPLE-1': { blocks: ['SAMPLE-10'] },
  'SAMPLE-2': { labels: ['blocker'] },
};

export const buildSampleSnapshot = (now = new Date()) => ({
  source: 'sample',
  projectKey: 'SAMPLE',
  release: 'Release 2.4',
  truncated: false,
  docsError: false,
  issues: ROWS.map(
    ([key, summary, statusCategory, priority, component, person, daysAgo, documented]) => ({
      key,
      summary,
      statusCategory,
      priority,
      labels: (EXTRAS[key] && EXTRAS[key].labels) || [],
      blocks: (EXTRAS[key] && EXTRAS[key].blocks) || [],
      components: component ? [component] : [],
      assignee: person ? PEOPLE[person] : null,
      updated: new Date(now.getTime() - daysAgo * DAY_MS).toISOString(),
      documented,
    })
  ),
});
