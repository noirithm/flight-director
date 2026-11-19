const PROJECT_KEY = /^[A-Z][A-Z0-9_]+$/;

export const projectKeyFromEvent = (event) => {
  const project =
    event && event.issue && event.issue.fields && event.issue.fields.project;
  const key = project && project.key;
  return PROJECT_KEY.test(key || '') ? key : null;
};

export const versionKey = (projectKey) => `project-version:${projectKey}`;
