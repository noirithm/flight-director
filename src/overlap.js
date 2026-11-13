export const findOverlaps = (issues) => {
  const byComponent = new Map();
  let withComponent = 0;

  issues.forEach((issue) => {
    const components = issue.fields.components || [];
    if (components.length === 0) {
      return;
    }
    withComponent += 1;

    const assignee = issue.fields.assignee;
    const entry = {
      key: issue.key,
      summary: issue.fields.summary,
      assigneeId: assignee ? assignee.accountId : null,
      assigneeName: assignee ? assignee.displayName : null,
    };

    components.forEach((component) => {
      const entries = byComponent.get(component.name) || [];
      entries.push(entry);
      byComponent.set(component.name, entries);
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
