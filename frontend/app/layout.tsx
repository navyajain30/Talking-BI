import type { Metadata } from 'next';
import '../styles/globals.css';
import '../styles/recharts.css';


export const metadata: Metadata = {
  title: 'Talking BI — Your Data Speaks. You Listen.',
  description:
    'AI-powered Business Intelligence platform with voice narration, multi-agent analysis, and real-time data insights powered by LLaMA 3 and Groq.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
