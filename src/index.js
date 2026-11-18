import Resolver from '@forge/resolver';
import { getReadinessReport } from './readiness.js';

const resolver = new Resolver();

resolver.define('getReadiness', async ({ payload, context }) => {
  const mode = payload && payload.mode === 'sample' ? 'sample' : 'live';
  const project = context.extension && context.extension.project;
  return getReadinessReport(project ? project.key : null, mode);
});

export const handler = resolver.getDefinitions();
