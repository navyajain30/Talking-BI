'use client';
import { useVoice } from '../VoiceToggle/VoiceContext';
import styles from './InsightPanel.module.css';

interface Insight {
  icon: string;
  title: string;
  description: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  voice_text: string;
}

interface Props {
  insights: Insight[];
}

type Severity = 'CRITICAL' | 'HEALTHY' | 'WATCH';

const CRITICAL_KEYWORDS = ['cancel', 'drop', 'decrease', 'low', 'decline', 'fall', 'loss', 'risk', 'down'];
const HEALTHY_KEYWORDS  = ['growth', 'increase', 'high', 'top', 'best', 'surge', 'up', 'gain', 'improve', 'lead'];

function classifySeverity(insight: Insight): Severity {
  const text = `${insight.title} ${insight.description}`.toLowerCase();
  if (CRITICAL_KEYWORDS.some(kw => text.includes(kw))) return 'CRITICAL';
  if (HEALTHY_KEYWORDS.some(kw => text.includes(kw)))  return 'HEALTHY';
  return 'WATCH';
}

const SEVERITY_CONFIG: Record<Severity, { label: string; emoji: string; badgeClass: string; borderClass: string }> = {
  CRITICAL: { label: 'CRITICAL', emoji: '🔴', badgeClass: styles.badgeCritical, borderClass: styles.borderCritical },
  HEALTHY:  { label: 'HEALTHY',  emoji: '🟢', badgeClass: styles.badgeHealthy,  borderClass: styles.borderHealthy  },
  WATCH:    { label: 'WATCH',    emoji: '🟡', badgeClass: styles.badgeWatch,    borderClass: styles.borderWatch    },
};

export default function InsightPanel({ insights }: Props) {
  const { voiceEnabled, speak } = useVoice();

  return (
    <section className={`${styles.panel} glass-card`} aria-label="AI Insights">
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>
          <span className={styles.titleGlow} aria-hidden="true">✦</span>
          AI Insights
        </h2>
        <span className={styles.badge}>{insights.length} Insights</span>
      </div>

      <div className={styles.insightList}>
        {insights.map((insight, i) => {
          const severity = classifySeverity(insight);
          const sev = SEVERITY_CONFIG[severity];

          return (
            <article
              key={i}
              className={`${styles.insightCard} ${sev.borderClass}`}
            >
              {/* Severity Pill Badge */}
              <span className={`${styles.severityBadge} ${sev.badgeClass}`} aria-label={`Severity: ${severity}`}>
                {sev.emoji} {sev.label}
              </span>

              <div className={styles.insightTop}>
                <span className={styles.icon} role="img" aria-label={insight.sentiment}>
                  {insight.icon}
                </span>
                <div className={styles.insightContent}>
                  <strong className={styles.insightTitle}>{insight.title}</strong>
                  <p className={styles.insightDesc}>{insight.description}</p>
                </div>
              </div>

              {voiceEnabled && (
                <button
                  className={styles.readAloudBtn}
                  onClick={() => speak(insight.voice_text || insight.description)}
                  aria-label={`Read aloud: ${insight.title}`}
                >
                  🔊 Read aloud
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
