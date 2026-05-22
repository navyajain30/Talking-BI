'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useVoice } from '../VoiceToggle/VoiceContext';
import styles from './FloatingChatOrb.module.css';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const SUGGESTED_QUESTIONS = [
  'What is our total revenue?',
  'Which city generates most sales?',
  'What is the cancellation rate?',
  'Show top 5 products',
  'Which payment method is most used?',
];

function now() {
  return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export default function FloatingChatOrb() {
  const { voiceEnabled, speak } = useVoice();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [pulse, setPulse] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<unknown>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Stop pulsing after user opens once
  useEffect(() => {
    if (open) setPulse(false);
  }, [open]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open, messages, typing]);

  const sendMessage = useCallback(async (text: string) => {
    const msgText = text.trim();
    if (!msgText) return;

    const userMsg: Message = { role: 'user', content: msgText, timestamp: now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msgText, history }),
      });
      const data = await res.json();
      const reply = data.reply || 'Sorry, I could not process that.';
      const aiMsg: Message = { role: 'assistant', content: reply, timestamp: now() };
      setMessages(prev => [...prev, aiMsg]);
      if (voiceEnabled) speak(reply);
    } catch {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: 'Something went wrong. Please check your connection.', timestamp: now() },
      ]);
    } finally {
      setTyping(false);
    }
  }, [messages, voiceEnabled, speak]);

  const startListening = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    if (!SpeechRecognition) { alert('Speech recognition not supported.'); return; }

    const recognition = new (SpeechRecognition as new() => {
      lang: string; continuous: boolean; interimResults: boolean;
      onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
      onend: () => void; onerror: () => void;
      start: () => void; stop: () => void;
    })();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (e) => { setInput(e.results[0][0].transcript); };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.start();
    recognitionRef.current = recognition;
    setListening(true);
  };

  const stopListening = () => {
    (recognitionRef.current as { stop?: () => void } | null)?.stop?.();
    setListening(false);
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <>
      {/* ── Slide-up Modal ── */}
      {open && (
        <div className={styles.backdrop} onClick={() => setOpen(false)} aria-modal="true" role="dialog" aria-label="Chat with your data">
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className={styles.modalHeader}>
              <div className={styles.headerLeft}>
                <span className={styles.orbDot} aria-hidden="true" />
                <h2 className={styles.modalTitle}>Ask Your Data</h2>
                {voiceEnabled && <span className={styles.voiceTag}>🔊 Auto-narrate</span>}
              </div>
              <button className={styles.closeBtn} onClick={() => setOpen(false)} aria-label="Close chat">✕</button>
            </div>

            {/* Suggestion chips — shown when no messages */}
            {messages.length === 0 && (
              <div className={styles.chips} role="list" aria-label="Suggested questions">
                {SUGGESTED_QUESTIONS.map((q, i) => (
                  <button key={i} className={styles.chip} onClick={() => sendMessage(q)} role="listitem">{q}</button>
                ))}
              </div>
            )}

            {/* Messages */}
            <div className={styles.messages} aria-live="polite">
              {messages.map((msg, i) => (
                <div key={i} className={`${styles.msgRow} ${msg.role === 'user' ? styles.userRow : styles.aiRow}`}>
                  {msg.role === 'assistant' && <span className={styles.avatar} aria-hidden="true">🤖</span>}
                  <div className={`${styles.bubble} ${msg.role === 'user' ? styles.userBubble : styles.aiBubble}`}>
                    <p className={styles.msgContent}>{msg.content}</p>
                    <span className={styles.timestamp}>{msg.timestamp}</span>
                  </div>
                  {msg.role === 'user' && <span className={styles.avatar} aria-hidden="true">👤</span>}
                </div>
              ))}
              {typing && (
                <div className={`${styles.msgRow} ${styles.aiRow}`}>
                  <span className={styles.avatar} aria-hidden="true">🤖</span>
                  <div className={`${styles.bubble} ${styles.aiBubble} ${styles.typingBubble}`} aria-label="AI is typing">
                    <span className={styles.dot} /><span className={styles.dot} /><span className={styles.dot} />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className={styles.inputRow}>
              <input
                ref={inputRef}
                id="orb-chat-input"
                type="text"
                className={styles.input}
                placeholder="Ask anything about your data..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
                aria-label="Type your question"
              />
              <button
                id="orb-mic-btn"
                className={`${styles.iconBtn} ${listening ? styles.micActive : ''}`}
                onClick={listening ? stopListening : startListening}
                aria-label={listening ? 'Stop listening' : 'Start voice input'}
                title={listening ? 'Stop' : 'Voice input'}
              >🎙️</button>
              <button
                id="orb-send-btn"
                className={`${styles.iconBtn} ${styles.sendBtn}`}
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || typing}
                aria-label="Send message"
              >➤</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Floating Orb Button ── */}
      <button
        id="floating-chat-orb"
        className={`${styles.orb} ${pulse ? styles.orbPulse : ''} ${open ? styles.orbOpen : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label="Open chat assistant"
        title="Ask your data"
      >
        <span className={styles.orbIcon}>{open ? '✕' : '💬'}</span>
        {messages.length > 0 && !open && (
          <span className={styles.unreadBadge}>{messages.filter(m => m.role === 'assistant').length}</span>
        )}
      </button>
    </>
  );
}
