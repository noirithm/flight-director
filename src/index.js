import Resolver from '@forge/resolver';
import { getStations, summarize } from './stations';

const resolver = new Resolver();

resolver.define('getReadiness', () => {
  const stations = getStations();
  return { verdict: summarize(stations), stations };
});

export const handler = resolver.getDefinitions();
