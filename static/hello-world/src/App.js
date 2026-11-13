import React, { useEffect, useState } from 'react';
import { invoke, router } from '@forge/bridge';
import './App.css';

const VERDICTS = {
  go: { symbol: '✓', label: 'GO' },
  hold: { symbol: '!', label: 'HOLD' },
  nogo: { symbol: '✕', label: 'NO-GO' },
  unverified: { symbol: '?', label: 'UNVERIFIED' },
};

const CONFIDENCE = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence',
};

function Evidence({ issues }) {
  return (
    <ul className="station__evidence">
      {issues.slice(0, 3).map((issue) => (
        <li key={issue.key}>
          <button
            type="button"
            className="station__link"
            onClick={() => router.navigate(`/browse/${issue.key}`)}
          >
            {issue.key}
          </button>{' '}
          {issue.summary}
        </li>
      ))}
    </ul>
  );
}

function Checks({ checks }) {
  return (
    <ul className="station__checks">
      {checks.map((check) => (
        <li key={check.id}>
          {check.label}: <strong>{check.percent}%</strong>
        </li>
      ))}
    </ul>
  );
}

function Station({ station, index }) {
  const verdict = VERDICTS[station.verdict];

  return (
    <li
      className={`station station--${station.verdict}`}
      style={{ '--i': index }}
    >
      <span className="station__badge" aria-hidden="true">
        {verdict.symbol}
      </span>
      <div className="station__body">
        <h3 className="station__label">{station.label}</h3>
        <p className="station__verdict">{verdict.label}</p>
        <p className="station__summary">{station.summary}</p>
        {station.checks && station.checks.length > 0 && (
          <Checks checks={station.checks} />
        )}
        {station.evidence && station.evidence.length > 0 && (
          <Evidence issues={station.evidence} />
        )}
        <p className="station__confidence">{CONFIDENCE[station.confidence]}</p>
      </div>
    </li>
  );
}

function App() {
  const [readiness, setReadiness] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    invoke('getReadiness').then(setReadiness).catch(() => setFailed(true));
  }, []);

  if (failed) {
    return <p className="status">Readiness data could not be loaded.</p>;
  }
  if (!readiness) {
    return <p className="status">Loading…</p>;
  }

  const overall = VERDICTS[readiness.verdict];

  return (
    <main className="board">
      <header className={`board__header board__header--${readiness.verdict}`}>
        <h1 className="board__title">Release readiness</h1>
        <p className="board__call">
          <span aria-hidden="true">{overall.symbol}</span> {overall.label}
        </p>
      </header>
      <ul className="stations">
        {readiness.stations.map((station, index) => (
          <Station key={station.id} station={station} index={index} />
        ))}
      </ul>
    </main>
  );
}

export default App;
