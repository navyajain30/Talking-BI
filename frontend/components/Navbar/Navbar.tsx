'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import VoiceToggle from '../VoiceToggle/VoiceToggle';
import styles from './Navbar.module.css';

interface Props {
  lastUpdated: string;
}

export default function Navbar({ lastUpdated }: Props) {
  const router = useRouter();
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const { exportDashboardPDF } = await import('@/utils/exportPDF');
      await exportDashboardPDF();
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <nav className={styles.navbar} role="navigation" aria-label="Main navigation">
      <div className={styles.left}>
        <button className={styles.logoBtn} onClick={() => router.push('/')} aria-label="Go to home">
          <svg width="28" height="28" viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <circle cx="40" cy="40" r="30" stroke="#7C3AED" strokeWidth="2" fill="none"/>
            <path d="M40 25 C30 25 22 32 22 40 C22 48 28 54 36 55 L40 56 L44 55 C52 54 58 48 58 40 C58 32 50 25 40 25Z"
                  fill="#7C3AED" opacity="0.8"/>
            <rect x="28" y="44" width="5" height="10" rx="2" fill="white" opacity="0.9"/>
            <rect x="36" y="38" width="5" height="16" rx="2" fill="white" opacity="0.9"/>
            <rect x="44" y="41" width="5" height="13" rx="2" fill="white" opacity="0.9"/>
          </svg>
          <span className={styles.logoText}>Talking BI</span>
        </button>
        <span className={styles.divider} aria-hidden="true" />
        <span className={styles.pageLabel}>Live Dashboard</span>
      </div>

      <div className={styles.right}>
        <span className={styles.updatedAt} aria-label={`Last updated at ${lastUpdated}`}>
          ⏱ Updated {lastUpdated}
        </span>
        <VoiceToggle lastUpdated={lastUpdated} />
        <button
          id="export-pdf-btn"
          className={`${styles.exportBtn} ${exporting ? styles.exportBtnLoading : ''}`}
          onClick={handleExport}
          disabled={exporting}
          aria-label="Export dashboard as PDF"
          title="Export Report"
        >
          {exporting ? (
            <><span className={styles.exportSpinner} />Exporting...</>
          ) : (
            <>📄 Export Report</>
          )}
        </button>
        <button
          id="reconfigure-btn"
          className={styles.reconfigBtn}
          onClick={() => router.push('/configure')}
        >
          ⚙ Reconfigure
        </button>
      </div>
    </nav>
  );
}
