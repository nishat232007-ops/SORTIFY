import { BookOpen, Clock, Cpu } from 'lucide-react';
import { ALGORITHMS } from '../types';

export function AboutSection() {
  return (
    <section id="about" className="section-block">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">Learn the Basics</div>
            <h2 className="section-title">Understanding Sorting Algorithms</h2>
          </div>
        </div>

        <div className="about-intro">
          <h3>
            <BookOpen size={20} style={{ verticalAlign: 'text-bottom', marginRight: 8 }} />
            What Does Sorting Mean?
          </h3>
          <p style={{ color: 'var(--charcoal-muted)', marginBottom: 12 }}>
            <strong>Sorting</strong> means arranging a collection of numbers in a specific order —
            either from smallest to largest (<strong>Ascending</strong>) or from largest to
            smallest (<strong>Descending</strong>).
          </p>
          <p style={{ color: 'var(--charcoal-muted)' }}>
            In computer science, sorting makes searching faster and data easier to read. In
            SORTIFY, your numbers are sent to a genuine <strong>C language backend</strong> compiled
            with GCC, which runs <code className="mono">bubbleSort()</code>,{' '}
            <code className="mono">selectionSort()</code>, or{' '}
            <code className="mono">insertionSort()</code> and returns every comparison and swap
            for visualization.
          </p>
        </div>

        <div className="about-grid">
          {ALGORITHMS.map((algo) => (
            <article key={algo.key} className="about-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  className="legend-swatch"
                  style={{
                    backgroundColor: algo.accentColor,
                    width: 14,
                    height: 14,
                    borderRadius: 4,
                  }}
                />
                <h3>{algo.name}</h3>
              </div>

              <p style={{ color: 'var(--charcoal-muted)', fontSize: '0.93rem' }}>
                {algo.summary}
              </p>

              <div className="complexity-table">
                <span className="complexity-row-label">
                  <Clock size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Best Case
                </span>
                <span className="complexity-row-val">{algo.bestCase}</span>

                <span className="complexity-row-label">Average Case</span>
                <span className="complexity-row-val">{algo.averageCase}</span>

                <span className="complexity-row-label">Worst Case</span>
                <span className="complexity-row-val">{algo.worstCase}</span>

                <span className="complexity-row-label">
                  <Cpu size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Extra Space
                </span>
                <span className="complexity-row-val">{algo.spaceComplexity}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
