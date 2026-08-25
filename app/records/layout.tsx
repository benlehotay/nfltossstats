import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Records & Streaks',
  description:
    'NFL coin toss all-time records — longest win and loss streaks, highest defer rates, most consecutive defers, and best game conversion rates.',
  keywords: [
    'NFL coin toss records',
    'longest coin toss streak',
    'NFL coin toss history',
    'coin toss win streak',
    'NFL defer record',
    'coin toss all time records',
  ],
  alternates: { canonical: `${SITE_URL}/records` },
  openGraph: {
    title: 'NFL Coin Toss Records & Streaks | NFLTossStats.com',
    description:
      'All-time NFL coin toss records — longest streaks, highest defer rates, and more.',
    url: `${SITE_URL}/records`,
    images: [{ url: `${SITE_URL}/opengraph-image` }],
  },
};

export default function RecordsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
