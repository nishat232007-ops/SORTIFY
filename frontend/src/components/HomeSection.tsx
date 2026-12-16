import { ArrowRight, ArrowUpDown, Layers, Repeat, Sparkles } from 'lucide-react';
import { ALGORITHMS, AlgorithmKey } from '../types';

interface HomeSectionProps {
  onStartSorting: (algo?: AlgorithmKey) => void;
  onLearnMore: () => void;
}

const PREVIEW_BARS = [
  { value: 38, color: '#E58B67' },
  { value: 84, color: '#702F3B' },
  { value: 26, color: '#D2AD62' },
  { value: 65, color: '#287C78' },
  { value: 92, color: '#702F3B' },
  { value: 48, color: '#E58B67' },
  { value: 74, color: '#287C78' },
];

export function HomeSection({ onStartSorting, onLearnMore }: HomeSectionProps) {
  const getAlgoIcon = (key: AlgorithmKey) => {
    switch (key) {
      case 'bubble':
        return <Repeat size={20} />;
      case 'selection':
        return <ArrowUpDown size={20} />;
      case 'insertion':
        return <Layers size={20} />;
    }
  };

  return (
    <section id="home" className="hero-section">
      <div className="container">
        <div className="hero-card">
          <div>
            <div className="hero-badge">
              <Sparkles size={15} />
              Powered by C Programming &amp; GCC
            </div>
            <h1 className="hero-title">Sorting Made Simple.</h1>
            <p className="hero-subtitle">
              Explore, understand and visualize sorting algorithms. Enter your own numbers,
              watch comparisons and swaps step by step, and see real C code in action.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onStartSorting()}
              >
                Start Sorting
                <ArrowRight size={18} />
              </button>
              <button type="button" className="btn btn-outline" onClick={onLearnMore}>
                How It Works
              </button>
            </div>
          </div>

          <div className="hero-preview" aria-hidden="true">
            <div className="preview-bars">
              {PREVIEW_BARS.map((bar, idx) => (
                <div
                  key={idx}
                  className="preview-bar"
                  style={{
                    height: `${bar.value}%`,
                    backgroundColor: bar.color,
                  }}
                />
              ))}
            </div>
            <div className="preview-caption">
              <span>Interactive Bar Visualization</span>
              <span className="mono">C + React</span>
            </div>
          </div>
        </div>

        <div className="algo-cards-grid">
          {ALGORITHMS.map((algo) => (
            <article key={algo.key} className="algo-card">
              <div className="algo-card-header">
                <span
                  className="algo-icon-box"
                  style={{ backgroundColor: algo.accentColor }}
                >
                  {getAlgoIcon(algo.key)}
                </span>
                <span className="complexity-chip mono">{algo.averageCase}</span>
              </div>
              <h3>{algo.name}</h3>
              <p>{algo.summary}</p>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onStartSorting(algo.key)}
              >
                Try {algo.name}
                <ArrowRight size={16} />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
