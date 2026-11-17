import { scoreTrust, trustVerdict } from '../trust.js';

export const dataTrustStation = (snapshot, now = new Date()) => {
  const result = scoreTrust(snapshot.issues, now);
  const { verdict, confidence } = trustVerdict(result);

  return {
    id: 'data-trust',
    label: 'Data Trust',
    verdict,
    confidence,
    checks: result.checks,
    summary: result.enough
      ? `Data quality is ${result.score}% across ${result.total} open issues.`
      : `Only ${result.total} open issues, which is too few to judge data quality.`,
  };
};
