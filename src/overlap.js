export const findOverlaps = (issues) => {
  const byComponent = new Map();
  let withComponent = 0;

  issues.forEach((issue) => {
    if (issue.components.length === 0) {
      return;
    }
    withComponent += 1;

    const entry = {
      key: issue.key,
      summary: issue.summary,
      assigneeId: issue.assignee ? issue.assignee.id : null,
      assigneeName: issue.assignee ? issue.assignee.name : null,
    };

    issue.components.forEach((name) => {
      const entries = byComponent.get(name) || [];
      entries.push(entry);
      byComponent.set(name, entries);
    });
  });

  const groups = [];
  byComponent.forEach((entries, component) => {
    const people = new Set(
      entries.filter((entry) => entry.assigneeId).map((entry) => entry.assigneeId)
    );
    if (entries.length >= 2 && people.size >= 2) {
      groups.push({ component, issues: entries });
    }
  });
  groups.sort((a, b) => b.issues.length - a.issues.length);

  return { total: issues.length, withComponent, groups };
};
