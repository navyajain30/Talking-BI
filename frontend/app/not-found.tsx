'use client';
import { useRouter } from 'next/navigation';
import styles from './not-found.module.css';

export default function NotFound() {
  const router = useRouter();
  return (
    <div className={styles.page}>
      <h1 className={styles.code}>404</h1>
      <p className={styles.msg}>Page not found</p>
      <button className="btn-primary" onClick={() => router.push('/')}>
        Go Home
      </button>
    </div>
  );
}
