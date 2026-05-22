'use client';
import ChartCard from '../ChartCard/ChartCard';
import styles from './DashboardGrid.module.css';

interface ChartConfig {
  id: string;
  title: string;
  chart_type: string;
  data: Record<string, unknown>[];
  x_key: string;
  y_key: string;
  description: string;
  size: 'full' | 'half' | 'third' | 'twothird';
}

interface LayoutConfig {
  template: string;
  columns: string;
  sizes: string[];
  areas: string[];
}

interface Props {
  charts: ChartConfig[];
  layout: LayoutConfig;
}

export default function DashboardGrid({ charts, layout }: Props) {
  const { areas = [] } = layout;

  return (
    <div
      className={styles.grid}
      style={{
        gridTemplateAreas: layout.template,
        gridTemplateColumns: layout.columns,
      }}
      role="region"
      aria-label="Chart grid"
    >
      {charts.map((chart, i) => (
        <ChartCard
          key={chart.id}
          config={chart as Parameters<typeof ChartCard>[0]['config']}
          area={areas[i] || undefined}
        />
      ))}
    </div>
  );
}
