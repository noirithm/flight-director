const toIso = (value) => {
  if (!value) {
    return null;
  }
  const date = new Date(String(value).replace(/([+-]\d\d)(\d\d)$/, '$1:$2'));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const isBlocksLink = (type) => {
  if (!type) {
    return false;
  }
  return (
    String(type.name || '').toLowerCase() === 'blocks' ||
    String(type.outward || '').toLowerCase() === 'blocks'
  );
};

const isDone = (issue) => {
  const status = issue && issue.fields && issue.fields.status;
  return Boolean(
    status && status.statusCategory && status.statusCategory.key === 'done'
  );
};

const blockedKeys = (fields) =>
  (fields.issuelinks || [])
    .filter(
      (link) =>
        link.outwardIssue && isBlocksLink(link.type) && !isDone(link.outwardIssue)
    )
    .map((link) => link.outwardIssue.key);

export const normalizeIssue = (issue) => {
  const fields = issue.fields || {};
  const status = fields.status;
  const assignee = fields.assignee;

  return {
    key: issue.key,
    summary: fields.summary || '',
    statusCategory:
      status && status.statusCategory ? status.statusCategory.key : null,
    priority: fields.priority ? fields.priority.name : null,
    labels: fields.labels || [],
    components: (fields.components || []).map((component) => component.name),
    assignee: assignee
      ? { id: assignee.accountId, name: assignee.displayName }
      : null,
    updated: toIso(fields.updated),
    blocks: blockedKeys(fields),
    documented: null,
  };
};
