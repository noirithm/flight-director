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

const MODES = [
  { id: 'live', label: 'Live data' },
  { id: 'sample', label: 'Sample release' },
];

function Evidence({ issues, linkable }) {
  return (
    <ul className="station__evidence">
      {issues.slice(0, 3).map((issue) => (
        <li key={issue.key}>
          {linkable ? (
            <button
              type="button"
              className="station__link"
              onClick={() => router.navigate(`/browse/${issue.key}`)}
            >
              {issue.key}
            </button>
          ) : (
            <span className="station__key">{issue.key}</span>
          )}{' '}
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

function Station({ station, index, linkable }) {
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
          <Evidence issues={station.evidence} linkable={linkable} />
        )}
        <p className="station__confidence">{CONFIDENCE[station.confidence]}</p>
      </div>
    </li>
  );
}

function ModeSwitch({ mode, onChange }) {
  return (
    <div className="modes" role="group" aria-label="Data source">
      {MODES.map((option) => (
        <button
          key={option.id}
          type="button"
          className={`modes__button${mode === option.id ? ' modes__button--active' : ''}`}
          aria-pressed={mode === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function App() {
  const [mode, setMode] = useState('live');
  const [report, setReport] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setReport(null);
    setFailed(false);

    invoke('getReadiness', { mode })
      .then((result) => {
        if (active) {
          setReport(result);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, [mode]);

  const toolbar = <ModeSwitch mode={mode} onChange={setMode} />;

  if (failed) {
    return (
      <main className="board">
        {toolbar}
        <p className="status">Readiness data could not be loaded.</p>
      </main>
    );
  }

  if (!report) {
    return (
      <main className="board">
        {toolbar}
        <p className="status" role="status">
          Checking release readiness…
        </p>
      </main>
    );
  }

  const overall = VERDICTS[report.verdict];
  const isSample = report.source === 'sample';

  return (
    <main className="board">
      {toolbar}
      {isSample && (
        <p className="banner" role="note">
          Sample data: a made-up release ({report.release}) used to show how the
          board works. None of it comes from your Jira.
        </p>
      )}
      <header className={`board__header board__header--${report.verdict}`}>
        <h1 className="board__title">
          Release readiness{isSample ? ` · ${report.release} (sample)` : ''}
        </h1>
        <p className="board__call">
          <span aria-hidden="true">{overall.symbol}</span> {overall.label}
        </p>
      </header>
      {!isSample && report.verdict === 'unverified' && (
        <p className="hint">
          Not much data here yet?{' '}
          <button
            type="button"
            className="station__link"
            onClick={() => setMode('sample')}
          >
            Try the sample release
          </button>
        </p>
      )}
      <ul className="stations">
        {report.stations.map((station, index) => (
          <Station
            key={station.id}
            station={station}
            index={index}
            linkable={!isSample}
          />
        ))}
      </ul>
    </main>
  );
}

export default App;
