import Resolver from '@forge/resolver';
import { getReadinessReport } from './readiness.js';
import { readVersion } from './changes.js';

const resolver = new Resolver();

const projectKeyFrom = (context) => {
  const project = context.extension && context.extension.project;
  return project ? project.key : null;
};

resolver.define('getReadiness', async ({ payload, context }) => {
  const projectKey = projectKeyFrom(context);

  if (payload && payload.mode === 'sample') {
    return { ...(await getReadinessReport(projectKey, 'sample')), version: null };
  }

  const version = await readVersion(projectKey);
  return { ...(await getReadinessReport(projectKey, 'live')), version };
});

resolver.define('getVersion', async ({ context }) => ({
  version: await readVersion(projectKeyFrom(context)),
}));

export const handler = resolver.getDefinitions();
