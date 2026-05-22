'use client';
import { useState, useCallback } from 'react';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  PieChart, Pie, Cell, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, ComposedChart, Treemap,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import { useVoice } from '../VoiceToggle/VoiceContext';
import ChartDrillModal from '../ChartDrillModal/ChartDrillModal';
import styles from './ChartCard.module.css';

const CHART_COLORS = [
  'var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)',
  'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)',
];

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
  size: 'full' | 'half' | 'third' | 'twothird';
}

interface Props {
  config: ChartConfig;
  area?: string;
}

function renderChart(config: ChartConfig) {
  const { data = [], chart_type, x_key, y_key } = config;

  const truncated = data.slice(0, 20).map(d => ({
    ...d,
    [x_key]: String(d[x_key] || '').substring(0, 12),
  }));

  switch (chart_type) {
    case 'line':
      return (
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={truncated}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(46,43,95,0.6)" />
            <XAxis dataKey={x_key} tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} />
            <YAxis tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line type="monotone" dataKey={y_key} stroke={CHART_COLORS[0]} strokeWidth={2.5} dot={{ r: 3, fill: CHART_COLORS[0] }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      );

    case 'area':
      return (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={truncated}>
            <defs>
              <linearGradient id={`areaGrad-${config.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#7C3AED" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(46,43,95,0.6)" />
            <XAxis dataKey={x_key} tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} />
            <YAxis tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Area type="monotone" dataKey={y_key} stroke="#7C3AED" strokeWidth={2.5} fill={`url(#areaGrad-${config.id})`} />
          </AreaChart>
        </ResponsiveContainer>
      );

    case 'bar':
      return (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={truncated} barSize={28}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(46,43,95,0.6)" />
            <XAxis dataKey={x_key} tick={{ fill: '#9B99C4', fontSize: 10 }} tickLine={false} angle={-20} textAnchor="end" height={48} />
            <YAxis tick={{ fill: '#9B99C4', fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey={y_key} radius={[6, 6, 0, 0]}>
              {truncated.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS_HEX[i % CHART_COLORS_HEX.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      );

    case 'pie':
      return (
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={truncated.slice(0, 8)}
              dataKey={y_key}
              nameKey={x_key}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={3}
            >
              {truncated.slice(0, 8).map((_, i) => (
                <Cell key={i} fill={CHART_COLORS_HEX[i % CHART_COLORS_HEX.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend
              iconType="circle"
              formatter={(v: string) => <span style={{ color: '#9B99C4', fontSize: 11 }}>{v}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      );

    case 'radar':
      return (
        <ResponsiveContainer width="100%" height={220}>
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
        <ResponsiveContainer width="100%" height={220}>
          <Treemap
            data={truncated.slice(0, 12).map((d, i) => ({
              name: String(d[x_key] || ''),
              size: Number(d[y_key] || 0),
              fill: CHART_COLORS_HEX[i % CHART_COLORS_HEX.length],
            }))}
            dataKey="size"
            aspectRatio={4/3}
          >
            <Tooltip contentStyle={TOOLTIP_STYLE} />
          </Treemap>
        </ResponsiveContainer>
      );

    case 'composed':
    default:
      return (
        <ResponsiveContainer width="100%" height={220}>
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

const CHART_TYPE_LABELS: Record<string, string> = {
  line: 'Line Chart', bar: 'Bar Chart', area: 'Area Chart',
  pie: 'Pie Chart', composed: 'Composed', radar: 'Radar',
  treemap: 'Treemap',
};

export default function ChartCard({ config, area }: Props) {
  const { voiceEnabled, speak, stopSpeaking } = useVoice();
  const [hovered, setHovered] = useState(false);
  const [drillOpen, setDrillOpen] = useState(false);

  // Stable reference so ChartDrillModal’s effect doesn’t re-run every render
  const handleCloseDrill = useCallback(() => setDrillOpen(false), []);

  const handleMouseEnter = () => {
    setHovered(true);
    if (voiceEnabled && config.description) {
      speak(`This chart shows ${config.title}. ${config.description}`);
    }
  };

  const handleMouseLeave = () => {
    setHovered(false);
    if (voiceEnabled) stopSpeaking();
  };

  return (
    <>
      <article
        className={`${styles.card} glass-card ${styles.clickable}`}
        style={area ? { gridArea: area } : undefined}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={() => setDrillOpen(true)}
        aria-label={`Chart: ${config.title}. Click to expand.`}
        role="button"
        tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setDrillOpen(true); }}
      >
        <div className={styles.header}>
          <h3 className={styles.title}>{config.title}</h3>
          <div className={styles.headerRight}>
            <span className={styles.expandHint} aria-hidden="true">⤢ Expand</span>
            <span className={styles.typeBadge}>{CHART_TYPE_LABELS[config.chart_type] || config.chart_type}</span>
          </div>
        </div>

        <div className={styles.chartArea}>
          {config.data && config.data.length > 0
            ? renderChart(config)
            : <div className={`${styles.noData} skeleton`} aria-label="Loading chart data" />
          }
        </div>

        {/* Voice hover overlay */}
        {voiceEnabled && hovered && (
          <div className={styles.voiceOverlay} aria-hidden="true">
            <span className={styles.voiceIcon}>🔊</span>
            <span className={styles.voiceLabel}>Narrating...</span>
          </div>
        )}
      </article>

      {/* Drill-down Modal */}
      {drillOpen && (
        <ChartDrillModal config={config} onClose={handleCloseDrill} />
      )}
    </>
  );
}
