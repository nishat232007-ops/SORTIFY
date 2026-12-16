import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { ALGORITHMS, AlgorithmKey, SortApiResponse, SortOrder } from '../types';

interface VisualizerSectionProps {
  selectedAlgo: AlgorithmKey;
  onSelectAlgo: (algo: AlgorithmKey) => void;
  backendConnected: boolean | null;
  onCheckBackend: () => Promise<boolean>;
}

const DEFAULT_NUMBERS = [38, -14, 22, 38, 0, -29, 51, 12];

function parseCommaSeparatedIntegers(raw: string): { numbers: number[]; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { numbers: [], error: 'Please enter at least one integer separated by commas.' };
  }

  const parts = trimmed.split(',');
  const parsed: number[] = [];

  for (let i = 0; i < parts.length; i++) {
    const token = parts[i].trim();
    if (!token) {
      return {
        numbers: [],
        error: 'Remove extra commas or empty values between commas.',
      };
    }
    if (!/^[+-]?\d+$/.test(token)) {
      return {
        numbers: [],
        error: `"${token}" is not a valid integer. Only whole numbers are allowed.`,
      };
    }
    const num = Number(token);
    if (!Number.isSafeInteger(num) || num < -1000000 || num > 1000000) {
      return {
        numbers: [],
        error: 'Numbers must be integers between -1,000,000 and 1,000,000.',
      };
    }
    parsed.push(num);
  }

  if (parsed.length > 50) {
    return { numbers: [], error: 'Please enter at most 50 numbers for clear visualization.' };
  }

  return { numbers: parsed, error: null };
}

export function VisualizerSection({
  selectedAlgo,
  onSelectAlgo,
  backendConnected,
  onCheckBackend,
}: VisualizerSectionProps) {
  const [inputText, setInputText] = useState<string>(DEFAULT_NUMBERS.join(', '));
  const [order, setOrder] = useState<SortOrder>('asc');
  const [inputError, setInputError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [displayArray, setDisplayArray] = useState<number[]>(DEFAULT_NUMBERS);
  const [activeIndices, setActiveIndices] = useState<[number, number] | null>(null);
  const [activeStepType, setActiveStepType] = useState<'compare' | 'swap' | null>(null);

  const [sortResult, setSortResult] = useState<SortApiResponse | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'done'>('idle');
  const [speedMs, setSpeedMs] = useState<number>(320);

  const timerRef = useRef<number | null>(null);

  // Sync preview bars when user edits input while idle
  const handleInputChange = (value: string) => {
    setInputText(value);
    setApiError(null);
    if (status !== 'playing' && status !== 'paused') {
      const { numbers, error } = parseCommaSeparatedIntegers(value);
      setInputError(error);
      if (!error) {
        setDisplayArray(numbers);
        setSortResult(null);
        setActiveIndices(null);
        setActiveStepType(null);
        setStatus('idle');
      }
    }
  };

  const handleGenerateRandom = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const count = 10;
    const generated: number[] = [];
    for (let i = 0; i < count; i++) {
      // Mix of negative, zero, positive, and occasional duplicates
      const val = Math.floor(Math.random() * 141) - 45;
      generated.push(val);
    }
    const text = generated.join(', ');
    setInputText(text);
    setInputError(null);
    setApiError(null);
    setDisplayArray(generated);
    setSortResult(null);
    setActiveIndices(null);
    setActiveStepType(null);
    setStepIndex(0);
    setStatus('idle');
  };

  const handleClear = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setInputText('');
    setInputError(null);
    setApiError(null);
    setDisplayArray([]);
    setSortResult(null);
    setActiveIndices(null);
    setActiveStepType(null);
    setStepIndex(0);
    setStatus('idle');
  };

  const handleReset = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const { numbers, error } = parseCommaSeparatedIntegers(inputText);
    setInputError(error);
    setApiError(null);
    if (!error) {
      setDisplayArray(numbers);
    }
    setActiveIndices(null);
    setActiveStepType(null);
    setStepIndex(0);
    setStatus('idle');
  };

  const handleStartSorting = async () => {
    const { numbers, error } = parseCommaSeparatedIntegers(inputText);
    if (error) {
      setInputError(error);
      return;
    }

    setInputError(null);
    setApiError(null);
    setStatus('loading');
    setActiveIndices(null);
    setActiveStepType(null);
    setDisplayArray(numbers);

    try {
      const response = await fetch('/api/sort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          numbers,
          algorithm: selectedAlgo,
          order,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setApiError(data.error || 'C backend returned an error.');
        setStatus('idle');
        return;
      }

      const result = data as SortApiResponse;
      await onCheckBackend();
      setSortResult(result);
      setStepIndex(0);

      if (result.steps.length === 0) {
        setDisplayArray(result.sorted);
        setStatus('done');
      } else {
        setStatus('playing');
      }
    } catch {
      await onCheckBackend();
      setApiError(
        'Cannot reach the C backend at http://localhost:8080. Start sortify_server.exe first — SORTIFY never fakes sorting in JavaScript.'
      );
      setStatus('idle');
    }
  };

  // Playback loop driven strictly by steps returned from the C backend
  useEffect(() => {
    if (status !== 'playing' || !sortResult) {
      return;
    }

    if (stepIndex >= sortResult.steps.length) {
      setDisplayArray(sortResult.sorted);
      setActiveIndices(null);
      setActiveStepType(null);
      setStatus('done');
      return;
    }

    timerRef.current = window.setTimeout(() => {
      const step = sortResult.steps[stepIndex];
      setDisplayArray(step.array);
      setActiveIndices(step.indices);
      setActiveStepType(step.type);
      setStepIndex((prev) => prev + 1);
    }, speedMs);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [status, stepIndex, sortResult, speedMs]);

  const maxAbsValue = useMemo(() => {
    if (displayArray.length === 0) return 1;
    const max = Math.max(...displayArray.map((n) => Math.abs(n)));
    return max === 0 ? 1 : max;
  }, [displayArray]);

  const selectedAlgoName =
    ALGORITHMS.find((a) => a.key === selectedAlgo)?.name || 'Bubble Sort';

  const isBusy = status === 'playing' || status === 'loading';

  return (
    <section id="visualizer" className="section-block">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">Interactive Workspace</div>
            <h2 className="section-title">Sorting Visualizer</h2>
          </div>
          <div style={{ fontSize: '0.88rem', color: 'var(--charcoal-muted)', fontWeight: 600 }}>
            Bar height represents <code className="mono">|value|</code> (striped bars = negative)
          </div>
        </div>

        <div className="visualizer-shell">
          {backendConnected === false && (
            <div className="backend-alert" role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertCircle size={19} />
                <span>
                  <strong>C Backend Offline:</strong> Compile &amp; run the C server to sort numbers:{' '}
                  <code className="mono">sortify\backend\sortify_server.exe</code>
                </span>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => void onCheckBackend()}
              >
                <RefreshCw size={15} />
                Retry Connection
              </button>
            </div>
          )}

          <div className="controls-grid">
            {/* Number Input */}
            <div className="control-group">
              <label htmlFor="numbers-input" className="control-label">
                <span>Enter Integers (comma-separated)</span>
                <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--charcoal-muted)' }}>
                  {displayArray.length} items
                </span>
              </label>

              <input
                id="numbers-input"
                type="text"
                className="text-input"
                placeholder="e.g. 38, -14, 22, 38, 0, -29, 51"
                value={inputText}
                onChange={(e) => handleInputChange(e.target.value)}
                disabled={isBusy}
              />

              <div className="input-actions">
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={handleGenerateRandom}
                  disabled={isBusy}
                >
                  <Shuffle size={16} />
                  Generate Random Numbers
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleClear}
                  disabled={isBusy}
                >
                  <Trash2 size={16} />
                  Clear
                </button>
              </div>

              {inputError && <div className="error-text">{inputError}</div>}
              {apiError && <div className="error-text">{apiError}</div>}
            </div>

            {/* Algorithm & Order Selection */}
            <div className="control-group">
              <div className="control-label">Algorithm Selection</div>
              <div className="segmented-row">
                {ALGORITHMS.map((algo) => (
                  <button
                    key={algo.key}
                    type="button"
                    disabled={isBusy}
                    className={`seg-btn ${selectedAlgo === algo.key ? 'active-burgundy' : ''}`}
                    onClick={() => onSelectAlgo(algo.key)}
                  >
                    {algo.name}
                  </button>
                ))}
              </div>

              <div className="control-label" style={{ marginTop: 6 }}>
                Sorting Order
              </div>
              <div className="segmented-row">
                <button
                  type="button"
                  disabled={isBusy}
                  className={`seg-btn ${order === 'asc' ? 'active-teal' : ''}`}
                  onClick={() => setOrder('asc')}
                >
                  Ascending (Low → High)
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  className={`seg-btn ${order === 'desc' ? 'active-teal' : ''}`}
                  onClick={() => setOrder('desc')}
                >
                  Descending (High → Low)
                </button>
              </div>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="playback-bar">
            <div className="playback-buttons">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleStartSorting()}
                disabled={isBusy || displayArray.length === 0}
              >
                <Play size={16} />
                {status === 'loading' ? 'Sorting in C...' : 'Start Sorting'}
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setStatus('paused')}
                disabled={status !== 'playing'}
              >
                <Pause size={16} />
                Pause
              </button>

              <button
                type="button"
                className="btn btn-teal"
                onClick={() => setStatus('playing')}
                disabled={status !== 'paused'}
              >
                <Play size={16} />
                Resume
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={handleReset}
                disabled={status === 'loading' || !inputText.trim()}
              >
                <RotateCcw size={16} />
                Reset
              </button>
            </div>

            <div className="speed-control">
              <label htmlFor="speed-slider" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                Speed
              </label>
              <input
                id="speed-slider"
                type="range"
                min={60}
                max={800}
                step={20}
                value={860 - speedMs}
                onChange={(e) => setSpeedMs(860 - Number(e.target.value))}
                className="speed-slider"
              />
              <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--charcoal-muted)' }}>
                {speedMs}ms
              </span>
            </div>
          </div>

          {/* Bars Stage */}
          <div className="stage-card">
            <div className="stage-legend">
              <div className="legend-items">
                <span className="legend-item">
                  <span className="legend-swatch" style={{ backgroundColor: '#E58B67' }} />
                  Unsorted
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ backgroundColor: '#D2AD62' }} />
                  Comparing
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ backgroundColor: '#702F3B' }} />
                  Swapping
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ backgroundColor: '#287C78' }} />
                  Sorted
                </span>
              </div>
              <span className="mono">
                {sortResult
                  ? `Step ${Math.min(stepIndex, sortResult.steps.length)} / ${sortResult.steps.length}`
                  : 'Ready'}
              </span>
            </div>

            <div className="bars-stage" aria-label="Sorting bars visualization">
              {displayArray.length === 0 ? (
                <div style={{ alignSelf: 'center', color: 'var(--charcoal-muted)', fontWeight: 600 }}>
                  Enter numbers above or click &ldquo;Generate Random Numbers&rdquo; to begin.
                </div>
              ) : (
                displayArray.map((num, idx) => {
                  const isActive =
                    activeIndices !== null &&
                    (activeIndices[0] === idx || activeIndices[1] === idx);

                  let barColor = '#E58B67'; // Soft coral default
                  let stateClass = '';

                  if (status === 'done') {
                    barColor = '#287C78'; // Teal sorted
                  } else if (isActive && activeStepType === 'swap') {
                    barColor = '#702F3B'; // Deep burgundy swap
                    stateClass = 'state-swap';
                  } else if (isActive && activeStepType === 'compare') {
                    barColor = '#D2AD62'; // Muted gold compare
                    stateClass = 'state-compare';
                  }

                  const heightPct =
                    num === 0
                      ? 8
                      : Math.max(12, Math.round((Math.abs(num) / maxAbsValue) * 92));

                  return (
                    <div key={idx} className="bar-column">
                      <div
                        className={`bar-rect ${stateClass} ${num < 0 ? 'negative-bar' : ''}`}
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: barColor,
                        }}
                        title={`Value: ${num} (|${num}| = ${Math.abs(num)})`}
                      />
                      <span className={`bar-label ${num < 0 ? 'is-negative' : ''}`}>{num}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Results Summary */}
          <div className="results-grid">
            <div className="stat-card">
              <span className="stat-label">Algorithm</span>
              <span className="stat-value">
                {selectedAlgoName} ({order === 'asc' ? 'Asc' : 'Desc'})
              </span>
            </div>

            <div className="stat-card">
              <span className="stat-label">Comparisons</span>
              <span className="stat-value mono">
                {sortResult ? sortResult.comparisons : '—'}
              </span>
            </div>

            <div className="stat-card">
              <span className="stat-label">Swaps</span>
              <span className="stat-value mono">{sortResult ? sortResult.swaps : '—'}</span>
            </div>

            <div className="stat-card wide">
              <span className="stat-label">Original Array</span>
              <span className="stat-value mono" style={{ fontSize: '0.92rem' }}>
                {sortResult ? `[${sortResult.original.join(', ')}]` : `[${displayArray.join(', ')}]`}
              </span>
            </div>

            <div className="stat-card wide" style={{ gridColumn: '1 / -1' }}>
              <span className="stat-label">
                Sorted Array {sortResult ? `(Executed by ${sortResult.engine})` : ''}
              </span>
              <span
                className="stat-value mono"
                style={{ fontSize: '0.98rem', color: sortResult ? 'var(--teal-dark)' : undefined }}
              >
                {sortResult ? `[${sortResult.sorted.join(', ')}]` : 'Click "Start Sorting" to run C backend'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
