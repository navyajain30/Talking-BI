'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { VoiceProvider } from '@/components/VoiceToggle/VoiceContext';
import { useVoice } from '@/components/VoiceToggle/VoiceContext';
import Navbar from '@/components/Navbar/Navbar';
import KPICard from '@/components/KPICard/KPICard';
import DashboardGrid from '@/components/DashboardGrid/DashboardGrid';
import InsightPanel from '@/components/InsightPanel/InsightPanel';
import FloatingChatOrb from '@/components/FloatingChatOrb/FloatingChatOrb';
import styles from './page.module.css';

interface KpiData {
  value: number;
  formatted: string;
  trend: 'up' | 'down' | 'neutral';
  change_pct: number;
  sparkline: number[];
}

interface ChartConfig {
  id: string;
  title: string;
  chart_type: string;
  data: Record<string, unknown>[];
  x_key: string;
  y_key: string;
  description: string;
  size: 'full' | 'half' | 'third';
}

interface Insight {
  icon: string;
  title: string;
  description: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  voice_text: string;
}

interface LayoutConfig {
  template: string;
  columns: string;
  sizes: string[];
  areas: string[];
}

interface DashboardData {
  kpis: Record<string, KpiData>;
  charts: ChartConfig[];
  insights: Insight[];
  layout: LayoutConfig;
  generated_at: string;
}

// ── Inner component (has access to VoiceContext) ──────────────
function DashboardInner({ data, schema, lastUpdated }: {
  data: DashboardData;
  schema: string;
  lastUpdated: string;
}) {
  const { voiceEnabled, speak } = useVoice();
  const narrated = useRef(false);

  // Feature 5: AI Load Narration — fires once per page load when data arrives
  useEffect(() => {
    if (narrated.current || !voiceEnabled || !data) return;
    narrated.current = true;

    const hour = new Date().getHours();
    const greeting =
      hour < 12 ? 'Good morning' :
      hour < 17 ? 'Good afternoon' : 'Good evening';

    // Build a summary from live KPI data
    const kpiEntries = Object.entries(data.kpis).filter(([k]) => !k.startsWith('_'));
    const firstKpi = kpiEntries[0];
    const kpiText = firstKpi
      ? `Your ${firstKpi[0].replace(/_/g, ' ')} is ${firstKpi[1].formatted}${
          firstKpi[1].change_pct !== 0
            ? `, ${firstKpi[1].change_pct > 0 ? 'up' : 'down'} ${Math.abs(firstKpi[1].change_pct).toFixed(1)} percent`
            : ''
        }.`
      : '';

    // Pick up to 3 insight titles
    const watchList = data.insights
      .slice(0, 3)
      .map((ins, i) => `${i + 1}: ${ins.title}`)
      .join('. ');

    const narration = [
      `${greeting}.`,
      kpiText,
      watchList ? `Here are ${Math.min(data.insights.length, 3)} things to watch: ${watchList}.` : '',
    ].filter(Boolean).join(' ');

    // Small delay so page has rendered
    const timer = setTimeout(() => speak(narration), 1200);
    return () => clearTimeout(timer);
  }, [voiceEnabled, data, speak]);

  const kpiEntries = Object.entries(data.kpis).filter(([k]) => !k.startsWith('_'));

  return (
    <div className={styles.dashboardRoot} data-schema={schema}>
      {/* ── Navbar (full width) ── */}
      <Navbar lastUpdated={lastUpdated} />

      {/* ── Full-width body (no right panel) ── */}
      <div className={styles.dashboardBody}>
        {/* KPI Cards */}
        <section className={styles.kpiRow} aria-label="KPI Summary">
          {kpiEntries.map(([name, kpiData]) => (
            <KPICard key={name} name={name} data={kpiData} />
          ))}
        </section>

        {/* Charts + Insights in two-column layout */}
        <div className={styles.mainContent}>
          {/* Chart Grid */}
          <section className={styles.chartSection} aria-label="Dashboard charts">
            <DashboardGrid charts={data.charts} layout={data.layout} />
          </section>

          {/* Insights panel — now full-height sidebar */}
          <aside className={styles.insightsSidebar} aria-label="AI Insights sidebar">
            <InsightPanel insights={data.insights} />
          </aside>
        </div>
      </div>

      {/* ── Floating Chat Orb ── */}
      <FloatingChatOrb />
    </div>
  );
}

// ── Page component ─────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [data, setData] = useState<DashboardData | null>(null);
  const [schema, setSchema] = useState('purple_dark');
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  // Mount guard — prevents SSR/hydration mismatch (fixes removeChild null)
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('dashboard_data');
      const sc = localStorage.getItem('dashboard_schema') || 'purple_dark';
      if (!raw) { router.push('/configure'); return; }
      const parsed: DashboardData = JSON.parse(raw);
      setData(parsed);
      setSchema(sc);
      const ts = parsed.generated_at
        ? new Date(parsed.generated_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : new Date().toLocaleTimeString();
      setLastUpdated(ts);
    } catch {
      setError('Failed to load dashboard data. Please reconfigure.');
    }
  }, [router]);

  if (error) {
    return (
      <div className={styles.errorPage}>
        <p className={styles.errorText}>{error}</p>
        <button className="btn-primary" onClick={() => router.push('/configure')}>
          Go to Configure
        </button>
      </div>
    );
  }

  // Show spinner until mounted (client-only) OR while data loads
  if (!mounted || !data) {
    return (
      <div className={styles.loadingPage}>
        <div className={styles.spinner} />
        <p>{!mounted ? 'Initialising...' : 'Loading dashboard...'}</p>
      </div>
    );
  }

  return (
    <VoiceProvider>
      <DashboardInner data={data} schema={schema} lastUpdated={lastUpdated} />
    </VoiceProvider>
  );
}
