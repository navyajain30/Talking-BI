'use client';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';

export default function LandingPage() {
  const router = useRouter();

  return (
    <main className={styles.main}>
      {/* Animated orb background */}
      <div className={styles.orbs} aria-hidden="true">
        <div className={`${styles.orb} ${styles.orb1}`} />
        <div className={`${styles.orb} ${styles.orb2}`} />
        <div className={`${styles.orb} ${styles.orb3}`} />
      </div>

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.iconWrapper} aria-hidden="true">
          <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="iconGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#7C3AED" />
              </radialGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>
            {/* Brain + chart hybrid icon */}
            <circle cx="40" cy="40" r="38" fill="url(#iconGrad)" filter="url(#glow)" opacity="0.15"/>
            <circle cx="40" cy="40" r="30" stroke="#7C3AED" strokeWidth="1.5" fill="none"/>
            {/* Brain lobes */}
            <path d="M40 25 C30 25 22 32 22 40 C22 48 28 54 36 55 L40 56 L44 55 C52 54 58 48 58 40 C58 32 50 25 40 25Z"
                  fill="url(#iconGrad)" opacity="0.8"/>
            {/* Chart bars */}
            <rect x="28" y="44" width="5" height="10" rx="2" fill="white" opacity="0.9"/>
            <rect x="36" y="38" width="5" height="16" rx="2" fill="white" opacity="0.9"/>
            <rect x="44" y="41" width="5" height="13" rx="2" fill="white" opacity="0.9"/>
            {/* Sparkline */}
            <polyline points="26,36 32,30 40,34 50,26 56,28"
                      stroke="#A855F7" strokeWidth="2" fill="none" strokeLinecap="round"/>
            <circle cx="56" cy="28" r="2.5" fill="#A855F7"/>
          </svg>
        </div>

        <h1 className={styles.title}>Talking BI</h1>
        <p className={styles.subtitle}>Your data speaks. You listen.</p>

        <button
          id="cta-get-started"
          className={styles.ctaBtn}
          onClick={() => router.push('/configure')}
        >
          Get Started →
        </button>
      </section>

      {/* Feature Cards */}
      <section className={styles.featuresRow} aria-label="Features">
        {[
          {
            emoji: '🤖',
            title: '6 Specialized AI Agents',
            desc: 'Data, KPI, Chart, Insight, Layout & Conversation agents working in parallel.',
          },
          {
            emoji: '🎙️',
            title: 'Voice-Narrated Insights',
            desc: 'Every chart and insight narrated aloud via Web Speech API — hands-free BI.',
          },
          {
            emoji: '⚡',
            title: 'Real-Time Data Intelligence',
            desc: 'Live Supabase queries. LLaMA 3 on Groq. Zero mock data, ever.',
          },
        ].map((f, i) => (
          <article key={i} className={`${styles.featureCard} glass-card`}>
            <span className={styles.featureEmoji} role="img" aria-label={f.title}>
              {f.emoji}
            </span>
            <h2 className={styles.featureTitle}>{f.title}</h2>
            <p className={styles.featureDesc}>{f.desc}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
