import { kvs } from '@forge/kvs';
import { projectKeyFromEvent, versionKey } from './eventProject.js';

export const onIssueChanged = async (event) => {
  const projectKey = projectKeyFromEvent(event);
  if (!projectKey) {
    return;
  }

  try {
    await kvs.set(versionKey(projectKey), String(Date.now()));
  } catch (error) {
    console.error(error);
  }
};

export const readVersion = async (projectKey) => {
  if (!projectKey) {
    return null;
  }

  try {
    const value = await kvs.get(versionKey(projectKey));
    return value ? String(value) : null;
  } catch (error) {
    console.error(error);
    return null;
  }
};
