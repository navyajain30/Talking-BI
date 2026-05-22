'use client';
import { useEffect, useState, useCallback } from 'react';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  PieChart, Pie, Cell, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, ComposedChart, Treemap,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import styles from './ChartDrillModal.module.css';

const CHART_COLORS_HEX = [
  '#7C3AED', '#A855F7', '#06B6D4', '#10B981', '#F59E0B', '#EC4899',
];

const TOOLTIP_STYLE = {
  backgroundColor: '#1A1A35',
  border: '1px solid #2E2B5F',
  borderRadius: '8px',
  color: '#F1F0FF',
  fontSize: '12px',
};

type ChartType = 'line' | 'bar' | 'area' | 'pie' | 'composed' | 'radar' | 'treemap';

interface ChartConfig {
  id: string;
  title: string;
  chart_type: ChartType;
  data: Record<string, unknown>[];
  x_key: string;
  y_key: string;
  description: string;
}

interface Props {
  config: ChartConfig;
  onClose: () => void;
}

function renderBigChart(config: ChartConfig) {
  const { data = [], chart_type, x_key, y_key } = config;
  const truncated = data.slice(0, 30).map(d => ({
    ...d,
    [x_key]: String(d[x_key] || '').substring(0, 14),
  }));
  const H = 340;

  switch (chart_type) {
    case 'line':
      return (
        <ResponsiveContainer width="100%" height={H}>
          <LineChart data={truncated}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(46,43,95,0.6)" />
            <XAxis dataKey={x_key} tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} />
            <YAxis tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend formatter={(v: string) => <span style={{ color: '#9B99C4', fontSize: 11 }}>{v}</span>} />
            <Line type="monotone" dataKey={y_key} stroke={CHART_COLORS_HEX[0]} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      );
    case 'area':
      return (
        <ResponsiveContainer width="100%" height={H}>
          <AreaChart data={truncated}>
            <defs>
              <linearGradient id="drillAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(46,43,95,0.6)" />
            <XAxis dataKey={x_key} tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} />
            <YAxis tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Area type="monotone" dataKey={y_key} stroke="#7C3AED" strokeWidth={2.5} fill="url(#drillAreaGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      );
    case 'bar':
      return (
        <ResponsiveContainer width="100%" height={H}>
          <BarChart data={truncated} barSize={24}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(46,43,95,0.6)" />
            <XAxis dataKey={x_key} tick={{ fill: '#9B99C4', fontSize: 10 }} tickLine={false} angle={-15} textAnchor="end" height={48} />
            <YAxis tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey={y_key} radius={[6, 6, 0, 0]}>
              {truncated.map((_, i) => <Cell key={i} fill={CHART_COLORS_HEX[i % CHART_COLORS_HEX.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      );
    case 'pie':
      return (
        <ResponsiveContainer width="100%" height={H}>
          <PieChart>
            <Pie data={truncated.slice(0, 8)} dataKey={y_key} nameKey={x_key} cx="50%" cy="50%" innerRadius={70} outerRadius={120} paddingAngle={3}>
              {truncated.slice(0, 8).map((_, i) => <Cell key={i} fill={CHART_COLORS_HEX[i % CHART_COLORS_HEX.length]} />)}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend iconType="circle" formatter={(v: string) => <span style={{ color: '#9B99C4', fontSize: 11 }}>{v}</span>} />
          </PieChart>
        </ResponsiveContainer>
      );
    case 'radar':
      return (
        <ResponsiveContainer width="100%" height={H}>
          <RadarChart data={truncated.slice(0, 8)}>
            <PolarGrid stroke="rgba(46,43,95,0.8)" />
            <PolarAngleAxis dataKey={x_key} tick={{ fill: '#9B99C4', fontSize: 10 }} />
            <Radar dataKey={y_key} stroke="#7C3AED" fill="#7C3AED" fillOpacity={0.35} strokeWidth={2} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
          </RadarChart>
        </ResponsiveContainer>
      );
    case 'treemap':
      return (
        <ResponsiveContainer width="100%" height={H}>
          <Treemap
            data={truncated.slice(0, 12).map((d, i) => ({
              name: String(d[x_key] || ''),
              size: Number(d[y_key] || 0),
              fill: CHART_COLORS_HEX[i % CHART_COLORS_HEX.length],
            }))}
            dataKey="size"
            aspectRatio={4 / 3}
          >
            <Tooltip contentStyle={TOOLTIP_STYLE} />
          </Treemap>
        </ResponsiveContainer>
      );
    default:
      return (
        <ResponsiveContainer width="100%" height={H}>
          <ComposedChart data={truncated}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(46,43,95,0.6)" />
            <XAxis dataKey={x_key} tick={{ fill: '#9B99C4', fontSize: 10 }} tickLine={false} angle={-15} textAnchor="end" height={44} />
            <YAxis tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey={y_key} fill="#7C3AED" radius={[4, 4, 0, 0]} opacity={0.8} />
            <Line type="monotone" dataKey={y_key} stroke="#A855F7" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      );
  }
}

function downloadCSV(data: Record<string, unknown>[], filename: string) {
  if (!data || data.length === 0) return;
  const headers = Object.keys(data[0]);
  const csv = [
    headers.join(','),
    ...data.map(row => headers.map(h => JSON.stringify(row[h] ?? '')).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ChartDrillModal({ config, onClose }: Props) {
  const [analysis, setAnalysis] = useState<string>('');
  const [analysisLoading, setAnalysisLoading] = useState(true);

  const fetchAnalysis = useCallback(async () => {
    setAnalysisLoading(true);
    try {
      const res = await fetch(
        `/api/drilldown?chart_type=${encodeURIComponent(config.chart_type)}&metric=${encodeURIComponent(config.y_key)}`
      );
      const json = await res.json();
      setAnalysis(json.analysis || config.description);
    } catch {
      setAnalysis(config.description);
    } finally {
      setAnalysisLoading(false);
    }
  }, [config.chart_type, config.y_key, config.description]);

  useEffect(() => {
    fetchAnalysis();
    // Close on Escape
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [fetchAnalysis, onClose]);

  const csvFilename = `${config.title.replace(/\s+/g, '_')}_data.csv`;

  return (
    <div className={styles.backdrop} onClick={onClose} role="dialog" aria-modal="true" aria-label={`Drill-down: ${config.title}`}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h2 className={styles.title}>{config.title}</h2>
            <span className={styles.typeBadge}>{config.chart_type}</span>
          </div>
          <div className={styles.headerActions}>
            <button
              id={`csv-download-${config.id}`}
              className={styles.csvBtn}
              onClick={() => downloadCSV(config.data, csvFilename)}
              aria-label="Download CSV"
            >
              ⬇ Download CSV
            </button>
            <button className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
          </div>
        </div>

        {/* Big Chart */}
        <div className={styles.chartArea}>
          {renderBigChart(config)}
        </div>

        {/* AI Analysis */}
        <div className={styles.analysisSection}>
          <div className={styles.analysisHeader}>
            <span className={styles.analysisIcon}>✦</span>
            <strong className={styles.analysisTitle}>AI Analysis</strong>
          </div>
          {analysisLoading ? (
            <div className={styles.analysisLoading}>
              <span className={styles.analysisDot} /><span className={styles.analysisDot} /><span className={styles.analysisDot} />
            </div>
          ) : (
            <p className={styles.analysisText}>{analysis}</p>
          )}
        </div>

        {/* Raw Data Table */}
        <div className={styles.tableSection}>
          <h3 className={styles.tableTitle}>Raw Data</h3>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {config.data.length > 0 && Object.keys(config.data[0]).map(h => (
                    <th key={h} className={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {config.data.slice(0, 20).map((row, i) => (
                  <tr key={i} className={styles.tr}>
                    {Object.values(row).map((val, j) => (
                      <td key={j} className={styles.td}>{String(val ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {config.data.length > 20 && (
              <p className={styles.tableNote}>Showing 20 of {config.data.length} rows. Download CSV for full data.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
