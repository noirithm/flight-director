export const analyzeOwnership = (issues) => {
  const total = issues.length;
  const people = new Map();
  const components = new Map();
  let assigned = 0;

  issues.forEach((issue) => {
    const assignee = issue.assignee;
    if (!assignee) {
      return;
    }
    assigned += 1;

    const person = people.get(assignee.id) || {
      id: assignee.id,
      name: assignee.name,
      count: 0,
    };
    person.count += 1;
    people.set(assignee.id, person);

    issue.components.forEach((name) => {
      const entry = components.get(name) || {
        count: 0,
        owners: new Set(),
        ownerName: assignee.name,
      };
      entry.count += 1;
      entry.owners.add(assignee.id);
      components.set(name, entry);
    });
  });

  const ranked = Array.from(people.values())
    .sort((a, b) => b.count - a.count)
    .map((person) => ({
      ...person,
      share: Math.round((person.count / assigned) * 100),
    }));

  const singleOwnerComponents = [];
  components.forEach((entry, component) => {
    if (entry.count >= 2 && entry.owners.size === 1) {
      singleOwnerComponents.push({
        component,
        owner: entry.ownerName,
        count: entry.count,
      });
    }
  });

  return {
    total,
    assigned,
    people: ranked,
    unassignedPercent: total ? Math.round(((total - assigned) / total) * 100) : 0,
    singleOwnerComponents,
  };
};
