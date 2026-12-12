import type { Metadata } from 'next';
import './feedback.css';

export const metadata: Metadata = {
  title: 'Hotel Monark – Share Your Feedback',
  robots: { index: false, follow: false },
};

export default function FeedbackLayout({ children }: { children: React.ReactNode }) {
  return <div className="fb-root">{children}</div>;
}