import React, { useCallback, useEffect, useRef, useState } from 'react';
import { invoke, router } from '@forge/bridge';
import './App.css';

const POLL_MS = 10000;
const MAX_POLLS = 360;
const FLASH_MS = 2500;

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

const formatTime = (date) =>
  date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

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

function Station({ station, index, linkable, changed }) {
  const verdict = VERDICTS[station.verdict];

  return (
    <li
      className={`station station--${station.verdict}${changed ? ' station--changed' : ''}`}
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
  const [updatedAt, setUpdatedAt] = useState(null);
  const [changed, setChanged] = useState([]);
  const [paused, setPaused] = useState(false);

  const currentMode = useRef(mode);
  const verdicts = useRef({});
  const version = useRef(null);
  const polls = useRef(0);

  const load = useCallback(
    (quiet) => {
      const requested = mode;
      if (!quiet) {
        setReport(null);
      }
      setFailed(false);

      return invoke('getReadiness', { mode: requested })
        .then((result) => {
          if (currentMode.current !== requested) {
            return;
          }

          const previous = verdicts.current;
          const flips = quiet
            ? result.stations
                .filter(
                  (station) =>
                    previous[station.id] && previous[station.id] !== station.verdict
                )
                .map((station) => station.id)
            : [];

          verdicts.current = Object.fromEntries(
            result.stations.map((station) => [station.id, station.verdict])
          );
          version.current = result.version || null;
          setReport(result);
          setUpdatedAt(new Date());
          if (flips.length > 0) {
            setChanged(flips);
          }
        })
        .catch(() => {
          if (!quiet && currentMode.current === requested) {
            setFailed(true);
          }
        });
    },
    [mode]
  );

  useEffect(() => {
    currentMode.current = mode;
    verdicts.current = {};
    version.current = null;
    polls.current = 0;
    setPaused(false);
    setChanged([]);
    load(false);
  }, [mode, load]);

  useEffect(() => {
    if (mode !== 'live') {
      return undefined;
    }

    const timer = setInterval(async () => {
      if (document.hidden) {
        return;
      }
      if (polls.current >= MAX_POLLS) {
        setPaused(true);
        return;
      }
      polls.current += 1;

      try {
        const result = await invoke('getVersion');
        const latest = result.version || null;
        if (latest !== version.current) {
          load(true);
        }
      } catch (error) {
        // A failed check is retried on the next tick.
      }
    }, POLL_MS);

    return () => clearInterval(timer);
  }, [mode, load]);

  useEffect(() => {
    if (changed.length === 0) {
      return undefined;
    }
    const timer = setTimeout(() => setChanged([]), FLASH_MS);
    return () => clearTimeout(timer);
  }, [changed]);

  const refresh = () => {
    polls.current = 0;
    setPaused(false);
    load(true);
  };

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
      {!isSample && (
        <p className="live" role="status">
          {paused
            ? 'Live updates paused. '
            : `Live · updated ${updatedAt ? formatTime(updatedAt) : ''} `}
          <button type="button" className="station__link" onClick={refresh}>
            Refresh
          </button>
        </p>
      )}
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
            changed={changed.includes(station.id)}
          />
        ))}
      </ul>
    </main>
  );
}

export default App;
