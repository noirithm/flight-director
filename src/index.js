import Resolver from '@forge/resolver';
import { buildStations, summarize } from './stations/index';

const resolver = new Resolver();

resolver.define('getReadiness', async ({ context }) => {
  const project = context.extension && context.extension.project;
  const projectKey = project ? project.key : null;
  const stations = await buildStations(projectKey);
  return { verdict: summarize(stations), stations };
});

export const handler = resolver.getDefinitions();
