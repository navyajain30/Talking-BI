'use client';
import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';

const ALL_KPIS = [
  'Total Revenue',
  'Monthly Revenue Growth',
  'Average Order Value',
  'Cancellation Rate',
  'Top Selling Products',
  'Customer Segments',
  'Payment Method Breakdown',
  'New vs Returning Customers',
  'Revenue by City',
  'Revenue by Category',
  'Revenue by Sub-Category',
  'Order Volume Over Time',
];

const SCHEMAS = [
  { id: 'purple_dark', label: 'Purple Dark', colors: ['#7C3AED', '#A855F7', '#0D0D1A'] },
  { id: 'ocean_blue', label: 'Ocean Blue Dark', colors: ['#0EA5E9', '#38BDF8', '#082032'] },
  { id: 'emerald_green', label: 'Emerald Green Dark', colors: ['#059669', '#34D399', '#071A15'] },
];

const LOADING_MESSAGES = [
  'Querying your data...',
  'AI is analyzing patterns...',
  'Building your dashboard...',
  'Almost ready...',
];

export default function ConfigurePage() {
  const router = useRouter();
  const [selectedKPIs, setSelectedKPIs] = useState<string[]>(['Total Revenue']);
  const [customKPIs, setCustomKPIs] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [numCharts, setNumCharts] = useState(5);
  const [schema, setSchema] = useState('purple_dark');
  const [loading, setLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState('');

  const toggleKPI = useCallback((kpi: string) => {
    setSelectedKPIs(prev =>
      prev.includes(kpi) ? prev.filter(k => k !== kpi) : [...prev, kpi]
    );
  }, []);

  const addCustomKPI = useCallback(() => {
    const val = customInput.trim();
    if (!val) return;
    if (customKPIs.includes(val) || selectedKPIs.includes(val)) return;
    setCustomKPIs(prev => [...prev, val]);
    setSelectedKPIs(prev => [...prev, val]);
    setCustomInput('');
  }, [customInput, customKPIs, selectedKPIs]);

  const removeCustomKPI = useCallback((kpi: string) => {
    setCustomKPIs(prev => prev.filter(k => k !== kpi));
    setSelectedKPIs(prev => prev.filter(k => k !== kpi));
  }, []);

  const allSelected = [...selectedKPIs];

  const handleGenerate = async () => {
    if (allSelected.length === 0) {
      setError('Please select at least one KPI.');
      return;
    }
    setError('');
    setLoading(true);
    let idx = 0;
    const interval = setInterval(() => {
      idx = (idx + 1) % LOADING_MESSAGES.length;
      setLoadingMsgIdx(idx);
    }, 1800);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kpis: allSelected,
          num_charts: numCharts,
          color_schema: schema,
        }),
      });

      // Always parse as text first to catch non-JSON responses
      const text = await res.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Server error: ${text.slice(0, 200)}`);
      }

      if (!res.ok) {
        throw new Error((data as {detail?: string}).detail || `HTTP ${res.status}`);
      }

      localStorage.setItem('dashboard_data', JSON.stringify(data));
      localStorage.setItem('dashboard_schema', schema);
      router.push('/dashboard');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'An error occurred. Is the backend running on port 8000?');
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  // Slider fill %
  const sliderPct = ((numCharts - 3) / (10 - 3)) * 100;

  return (
    <>
      {loading && (
        <div className={styles.loadingOverlay} role="status" aria-live="polite">
          <div className={styles.spinner} aria-hidden="true" />
          <p className={styles.loadingMsg}>{LOADING_MESSAGES[loadingMsgIdx]}</p>
          <div className={styles.loadingDots} aria-hidden="true">
            <span /><span /><span />
          </div>
        </div>
      )}

      <div className={styles.page}>
        {/* Left Panel */}
        <aside className={styles.configPanel}>
          <div className={styles.panelHeader}>
            <span className={styles.logo}>Talking BI</span>
            <h1 className={styles.panelTitle}>Configure Dashboard</h1>
          </div>

          {/* Section 1: KPIs */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>01</span>
              Select KPIs
            </h2>
            <p className={styles.sectionHint}>Select metrics to display on your dashboard</p>
            <div className={styles.chipGrid}>
              {ALL_KPIS.map(kpi => (
                <button
                  key={kpi}
                  id={`kpi-chip-${kpi.replace(/\s+/g, '-').toLowerCase()}`}
                  className={`${styles.chip} ${selectedKPIs.includes(kpi) ? styles.chipActive : ''}`}
                  onClick={() => toggleKPI(kpi)}
                  aria-pressed={selectedKPIs.includes(kpi)}
                >
                  {selectedKPIs.includes(kpi) && <span className={styles.chipCheck}>✓</span>}
                  {kpi}
                </button>
              ))}

              {/* Custom KPI chips */}
              {customKPIs.map(kpi => (
                <span key={kpi} className={`${styles.chip} ${styles.chipActive} ${styles.chipCustom}`}>
                  <span className={styles.chipCheck}>✓</span>
                  {kpi}
                  <button
                    className={styles.chipRemove}
                    onClick={() => removeCustomKPI(kpi)}
                    aria-label={`Remove ${kpi}`}
                  >×</button>
                </span>
              ))}
            </div>

            {/* Custom KPI input */}
            <div className={styles.customKpiRow}>
              <input
                id="custom-kpi-input"
                type="text"
                className={styles.customKpiInput}
                placeholder="Type your own KPI..."
                value={customInput}
                onChange={e => setCustomInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') addCustomKPI(); }}
                aria-label="Custom KPI name"
              />
              <button
                id="add-custom-kpi-btn"
                className={styles.addKpiBtn}
                onClick={addCustomKPI}
                disabled={!customInput.trim()}
                aria-label="Add custom KPI"
              >
                Add +
              </button>
            </div>
          </section>

          {/* Section 2: Chart Count */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>02</span>
              Number of Charts
            </h2>
            <div className={styles.sliderRow}>
              <div className={styles.sliderWrapper}>
                <div
                  className={styles.sliderTrack}
                  style={{ '--fill-pct': `${sliderPct}%` } as React.CSSProperties}
                />
                <input
                  id="num-charts-slider"
                  type="range"
                  min={3}
                  max={10}
                  value={numCharts}
                  onChange={e => setNumCharts(Number(e.target.value))}
                  className={styles.slider}
                  aria-label="Number of charts"
                />
              </div>
              <span className={styles.sliderValue}>{numCharts}</span>
            </div>
            <div className={styles.sliderLabels}>
              <span>3</span><span>10</span>
            </div>
          </section>

          {/* Section 3: Color Schema */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNum}>03</span>
              Color Schema
            </h2>
            <div className={styles.schemaGrid}>
              {SCHEMAS.map(s => (
                <button
                  key={s.id}
                  id={`schema-${s.id}`}
                  className={`${styles.schemaCard} ${schema === s.id ? styles.schemaActive : ''}`}
                  onClick={() => setSchema(s.id)}
                  aria-pressed={schema === s.id}
                >
                  <div className={styles.swatchRow}>
                    {s.colors.map((c, i) => (
                      <span key={i} className={styles.swatch} style={{ background: c }} />
                    ))}
                  </div>
                  <span className={styles.schemaLabel}>{s.label}</span>
                  {schema === s.id && <span className={styles.schemaCheck}>✓</span>}
                </button>
              ))}
            </div>
          </section>

          {error && <p className={styles.errorMsg} role="alert">{error}</p>}

          <button
            id="generate-dashboard-btn"
            className={styles.generateBtn}
            onClick={handleGenerate}
            disabled={loading || allSelected.length === 0}
          >
            {loading ? 'Generating...' : 'Generate Dashboard →'}
          </button>
        </aside>

        {/* Right Panel — Live Preview */}
        <section className={styles.previewPanel} aria-label="Layout Preview">
          <div className={styles.previewHeader}>
            <span className={styles.previewBadge}>Layout Preview</span>
            <span className={styles.previewCount}>{numCharts} charts</span>
          </div>
          <div className={styles.kpiSkeletonRow}>
            {[1, 2, 3].map(i => <div key={i} className={`${styles.kpiSkeleton} skeleton`} />)}
          </div>
          <div
            className={styles.chartSkeletonGrid}
            style={{ gridTemplateColumns: numCharts <= 4 ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)' }}
          >
            {Array.from({ length: numCharts }, (_, i) => (
              <div
                key={i}
                className={`${styles.chartSkeleton} skeleton`}
                style={{ gridColumn: i === 0 && numCharts === 5 ? 'span 2' : 'span 1' }}
              />
            ))}
          </div>
          <p className={styles.previewHint}>
            AI will intelligently decide chart types and data sources
          </p>
        </section>
      </div>
    </>
  );
}
