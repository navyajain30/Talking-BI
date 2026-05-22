'use client';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import styles from './KPICard.module.css';

interface KPIData {
  value: number;
  formatted: string;
  trend: 'up' | 'down' | 'neutral';
  change_pct: number;
  sparkline: number[];
}

interface Props {
  name: string;
  data: KPIData;
}

export default function KPICard({ name, data }: Props) {
  const { formatted, trend, change_pct, sparkline } = data;
  const isUp = trend === 'up';
  const isDown = trend === 'down';

  const sparkData = (sparkline || []).map((v, i) => ({ i, v }));

  return (
    <article
      className={`${styles.card} glass-card`}
      style={{ borderLeft: `3px solid ${isUp ? 'var(--success)' : isDown ? 'var(--danger)' : 'var(--accent-purple)'}` }}
      aria-label={`${name}: ${formatted}`}
    >
      <div className={styles.top}>
        <span className={styles.kpiName}>{name}</span>
        {change_pct !== 0 && (
          <span className={`${styles.trendBadge} ${isUp ? styles.trendUp : isDown ? styles.trendDown : styles.trendNeutral}`}>
            {isUp ? '▲' : isDown ? '▼' : '–'} {Math.abs(change_pct).toFixed(1)}%
          </span>
        )}
      </div>

      <div className={styles.value}>{formatted}</div>

      {sparkData.length > 1 && (
        <div className={styles.sparkline} aria-hidden="true">
          <ResponsiveContainer width="100%" height={40}>
            <LineChart data={sparkData}>
              <Line
                type="monotone"
                dataKey="v"
                stroke={isUp ? 'var(--success)' : isDown ? 'var(--danger)' : 'var(--accent-purple)'}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}
