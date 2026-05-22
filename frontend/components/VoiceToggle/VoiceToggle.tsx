'use client';
import { useVoice } from './VoiceContext';
import styles from './VoiceToggle.module.css';

interface Props {
  lastUpdated: string;
}

export default function VoiceToggle({ lastUpdated }: Props) {
  const { voiceEnabled, toggleVoice } = useVoice();

  return (
    <div className={styles.wrapper}>
      {voiceEnabled && (
        <span className={styles.activeDot} aria-label="Voice mode active" />
      )}
      <span className={styles.label}>🔊 Voice Mode</span>
      <button
        id="voice-toggle-btn"
        className={`${styles.toggle} ${voiceEnabled ? styles.toggleOn : ''}`}
        onClick={toggleVoice}
        aria-pressed={voiceEnabled}
        aria-label="Toggle voice narration"
        role="switch"
      >
        <span className={styles.thumb} />
      </button>
    </div>
  );
}
