import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Matchup Explorer',
  description:
    'Explore NFL coin toss head-to-head records between any two teams. See every toss result, game outcome, and historical trend for any matchup in NFL history.',
  keywords: [
    'NFL coin toss matchup',
    'head to head coin toss',
    'NFL team vs team coin toss',
    'coin toss history matchup',
    'NFL rivalry coin toss',
    'coin toss head to head record',
  ],
  alternates: { canonical: `${SITE_URL}/matchup` },
  openGraph: {
    title: 'NFL Coin Toss Matchup Explorer | NFLTossStats.com',
    description:
      'Head-to-head NFL coin toss records between any two teams — every toss, every result.',
    url: `${SITE_URL}/matchup`,
    images: [{ url: `${SITE_URL}/opengraph-image` }],
  },
};

export default function MatchupLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
