import Link from 'next/link';
import ArticleStatCallout from './ArticleStatCallout';
import ArticleDataTable, { TeamCell, ColumnDef } from './ArticleDataTable';
import { DeferTrendsData } from '@/lib/articleUtils';
import { TeamRankEntry } from '@/lib/teamSummary';

interface DeferStrategyProps {
  rankings: TeamRankEntry[];
  deferTrends: DeferTrendsData;
}

export default function DeferStrategy({ rankings, deferTrends }: DeferStrategyProps) {
  const { byYear, firstSeason, latestSeason, firstSeasonDeferRate, latestSeasonDeferRate } =
    deferTrends;

  const shift = latestSeasonDeferRate - firstSeasonDeferRate;
  const shiftDirection = shift > 0 ? 'up' : 'down';

  // Find the inflection point: first year where defer rate exceeded 50%
  const inflectionYear = byYear.find(y => y.deferRate >= 50);

  const byDeferRate = [...rankings].sort((a, b) => a.deferRateRank - b.deferRateRank);
  const top10 = byDeferRate.slice(0, 10);
  const bottom10 = [...byDeferRate].sort((a, b) => b.deferRateRank - a.deferRateRank).slice(0, 10);

  const leagueAvgDefer = Math.round(
    rankings.reduce((s, r) => s + r.deferRate, 0) / rankings.length
  );

  const teamColumns: ColumnDef<TeamRankEntry>[] = [
    {
      header: 'Rank',
      accessor: (_, i) => <span className="text-gray-600 tabular-nums">{i + 1}</span>,
      className: 'w-12',
    },
    {
      header: 'Team',
      accessor: row => (
        <TeamCell abbr={row.abbr} name={row.name} logo={row.logo_url} />
      ),
    },
    {
      header: 'Defer %',
      accessor: row => (
        <div className="flex items-center justify-end gap-2">
          <div
            className="h-1.5 rounded-full bg-yellow-500/40 hidden sm:block"
            style={{ width: `${Math.max(row.deferRate, 1)}px`, maxWidth: '80px' }}
          />
          <span className="font-semibold text-white tabular-nums">{row.deferRate}%</span>
        </div>
      ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: 'Defers / Wins',
      accessor: row => (
        <span className="text-gray-500 tabular-nums text-xs">
          {row.deferCount}/{row.tossWins}
        </span>
      ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
  ];

  const yearColumns: ColumnDef<{ season: number; deferRate: number; n: number }>[] = [
    {
      header: 'Season',
      accessor: row => (
        <span className="font-semibold text-white tabular-nums">{row.season}</span>
      ),
    },
    {
      header: 'League Defer Rate',
      accessor: row => (
        <div className="flex items-center gap-3">
          <div className="flex-1 max-w-[140px] bg-gray-800/60 rounded-full h-1.5 hidden sm:block">
            <div
              className={`h-1.5 rounded-full ${row.deferRate >= 50 ? 'bg-yellow-500/70' : 'bg-gray-600/70'}`}
              style={{ width: `${row.deferRate}%` }}
            />
          </div>
          <span
            className={`tabular-nums font-medium text-sm ${
              row.deferRate >= 70 ? 'text-yellow-400' : row.deferRate >= 50 ? 'text-gray-300' : 'text-gray-500'
            }`}
          >
            {row.deferRate}%
          </span>
        </div>
      ),
    },
    {
      header: 'Tosses',
      accessor: row => (
        <span className="text-gray-500 tabular-nums text-xs">{row.n}</span>
      ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
  ];

  return (
    <article className="space-y-8 text-gray-300 leading-relaxed">

      {/* Lead */}
      <section>
        <p className="text-base mb-4">
          When an NFL captain wins the coin toss, they face an immediate choice: take the ball
          and put your offense on the field, or decline — deferring first possession to your
          opponent and guaranteeing your team gets the ball to start the second half. For most of
          football history, teams received. Then something changed.
        </p>
        <p className="text-base">
          The data below shows one of the clearest strategic shifts in modern NFL history — a
          near-complete reversal in how teams use the coin toss, driven by analytics, coaching
          trends, and an evolving understanding of when possession is most valuable.
        </p>
      </section>

      {/* Stat callout */}
      <ArticleStatCallout
        value={`${latestSeasonDeferRate}%`}
        label={`of toss winners deferred in ${latestSeason}`}
        context={`In ${firstSeason}, only ${firstSeasonDeferRate}% chose to defer — the league has shifted ${shiftDirection} ${Math.abs(shift)} points over that span. The all-time average across every season is ${leagueAvgDefer}%.`}
        accentColor="#f59e0b"
      />

      {/* Why defer */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          Why Teams Defer — and Why It Took So Long to Catch On
        </h2>
        <p className="text-sm mb-3">
          Deferring means giving up first possession but locking in possession at the start of
          the second half — the most strategically valuable point in the game. The team that
          receives the second-half kickoff gets to respond to halftime adjustments with the ball,
          and in close games, having the ball with two minutes left in regulation often matters
          more than first possession at 0–0.
        </p>
        <p className="text-sm mb-3">
          The argument for receiving has always been: score first, set the tone, force the other
          team to play from behind. That logic made sense in an era when scoring drives were harder
          to come by. As NFL offenses became more efficient through the 2010s — and as
          analytics-driven coaching staffs started quantifying the marginal value of possession —
          the calculus shifted.
          {inflectionYear && (
            <> The tipping point came around{' '}
              <strong className="text-white">{inflectionYear.season}</strong>, the first season in
              this dataset where a majority of toss winners leaguewide chose to defer (
              {inflectionYear.deferRate}%).
            </>
          )}
        </p>
        <p className="text-sm">
          By {latestSeason}, receiving the ball is almost contrarian. The teams still doing it
          reliably are outliers — worth examining, because they&apos;re either philosophically
          committed to it or simply haven&apos;t fully embraced the consensus.
        </p>
      </section>

      {/* Top 10 deferrers */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-2"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          Teams That Defer the Most (All-Time)
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          These franchises defer at rates well above the historical league average of{' '}
          {leagueAvgDefer}%. Some were early adopters; others shifted more recently.
        </p>
        <ArticleDataTable
          columns={teamColumns}
          rows={top10}
          getAbbr={r => r.abbr}
          caption={`All-time · Opening toss wins only · Regular season & postseason · Since ${firstSeason}`}
        />
      </section>

      {/* Bottom 10 deferrers */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-2"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          Teams That Receive the Most (All-Time)
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          These teams bucked the league trend — consistently choosing to receive. Whether by
          philosophy, habit, or personnel, they&apos;ve diverged from the modern consensus.
        </p>
        <ArticleDataTable
          columns={teamColumns}
          rows={bottom10}
          getAbbr={r => r.abbr}
        />
      </section>

      {/* Season-by-season trend */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-1"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          League-Wide Defer Rate by Season ({firstSeason}–{latestSeason})
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          Watch the number climb. The shift from a minority behavior to a near-universal one
          happened gradually then rapidly — a textbook adoption curve.
        </p>
        <ArticleDataTable
          columns={yearColumns}
          rows={[...byYear].reverse()}
          caption={`All 32 teams · Regular season + postseason · Opening tosses only · Since ${firstSeason}`}
        />
      </section>

      {/* CTA */}
      <section className="bg-[#0f172a] border border-gray-800/50 rounded-xl p-5 text-sm">
        <p className="text-gray-400 mb-3">
          Every team page shows that franchise&apos;s individual defer rate alongside the league
          average, with season-by-season breakdowns. See where your team stands:
        </p>
        <Link href="/analytics" className="text-blue-400 hover:text-blue-300 transition-colors">
          Team analytics →
        </Link>
      </section>
    </article>
  );
}
