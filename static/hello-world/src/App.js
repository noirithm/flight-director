import React, { useCallback, useEffect, useRef, useState } from 'react';
import { invoke, router, view } from '@forge/bridge';
import { RULES } from './rules';
import './App.css';

const POLL_MS = 10000;
const MAX_POLLS = 360;
const FLASH_MS = 2500;
const PREVIEW_COUNT = 3;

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

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

const formatTime = (date) =>
  date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

function Evidence({ issues, linkable, scroll }) {
  return (
    <ul className={`station__evidence${scroll ? ' station__evidence--all' : ''}`}>
      {issues.map((issue) => (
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

function Station({ station, index, linkable, changed, open, onToggle }) {
  const verdict = VERDICTS[station.verdict];
  const evidence = station.evidence || [];
  const panelId = `details-${station.id}`;

  let toggleLabel = 'Details';
  if (open) {
    toggleLabel = 'Hide details';
  } else if (evidence.length > PREVIEW_COUNT) {
    toggleLabel = `Details (${plural(evidence.length, 'issue')})`;
  }

  return (
    <li
      className={`station station--${station.verdict}${changed ? ' station--changed' : ''}${open ? ' station--open' : ''}`}
      style={{ '--i': index }}
    >
      <span className="station__badge" aria-hidden="true">
        {verdict.symbol}
      </span>
      <div className="station__body">
        <h2 className="station__label">{station.label}</h2>
        <p className="station__verdict">{verdict.label}</p>
        <p className="station__summary">{station.summary}</p>
        {station.checks && station.checks.length > 0 && (
          <Checks checks={station.checks} />
        )}
        {!open && evidence.length > 0 && (
          <Evidence issues={evidence.slice(0, PREVIEW_COUNT)} linkable={linkable} />
        )}
        <p className="station__confidence">{CONFIDENCE[station.confidence]}</p>
        <button
          type="button"
          className="station__toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          {toggleLabel}
        </button>
        <div id={panelId} className="station__details" hidden={!open}>
          <p className="station__rule">
            <strong>How this is decided.</strong> {RULES[station.id]}
          </p>
          {evidence.length > 0 && (
            <>
              <p className="station__count">{plural(evidence.length, 'issue')}</p>
              <Evidence issues={evidence} linkable={linkable} scroll />
            </>
          )}
        </div>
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

function Skeleton() {
  return (
    <ul className="stations" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((slot) => (
        <li key={slot} className="skeleton" />
      ))}
    </ul>
  );
}

function App() {
  const [mode, setMode] = useState('live');
  const [report, setReport] = useState(null);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [changed, setChanged] = useState([]);
  const [paused, setPaused] = useState(false);
  const [openId, setOpenId] = useState(null);

  const currentMode = useRef(mode);
  const verdicts = useRef({});
  const version = useRef(null);
  const polls = useRef(0);

  useEffect(() => {
    try {
      Promise.resolve(view.theme.enable()).catch(() => {});
    } catch (error) {
      // Theming is optional; the board keeps its fallback colours.
    }
  }, []);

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
    setOpenId(null);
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
        <p className="status" role="alert">
          Readiness data could not be loaded.{' '}
          <button type="button" className="station__link" onClick={() => load(false)}>
            Retry
          </button>
        </p>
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
        <Skeleton />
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
            open={openId === station.id}
            onToggle={() =>
              setOpenId(openId === station.id ? null : station.id)
            }
          />
        ))}
      </ul>
    </main>
  );
}

export default App;
