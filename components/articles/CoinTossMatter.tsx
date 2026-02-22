import Link from 'next/link';
import ArticleStatCallout from './ArticleStatCallout';
import ArticleDataTable, { ColumnDef } from './ArticleDataTable';
import { CorrelationResult } from '@/lib/articleUtils';

interface CoinTossMatterProps {
  correlation: CorrelationResult;
  firstSeason: number;
}

export default function CoinTossMatter({ correlation, firstSeason }: CoinTossMatterProps) {
  const { totalGames, tossWinRate, bySeasonRate } = correlation;

  const minRate = Math.min(...bySeasonRate.map(s => s.rate));
  const maxRate = Math.max(...bySeasonRate.map(s => s.rate));
  const minYear = bySeasonRate.find(s => s.rate === minRate);
  const maxYear = bySeasonRate.find(s => s.rate === maxRate);

  // How many seasons came in above 50% for toss winner?
  const seasonsAbove50 = bySeasonRate.filter(s => s.rate > 50).length;
  const seasonsBelow50 = bySeasonRate.filter(s => s.rate < 50).length;

  const columns: ColumnDef<{ season: number; rate: number; n: number }>[] = [
    {
      header: 'Season',
      accessor: row => (
        <span className="tabular-nums font-semibold text-white">{row.season}</span>
      ),
    },
    {
      header: 'Toss Winner Won Game',
      accessor: row => (
        <div className="flex items-center gap-3">
          <div className="flex-1 max-w-[140px] bg-gray-800/60 rounded-full h-1.5 hidden sm:block">
            <div
              className={`h-1.5 rounded-full ${row.rate >= 50 ? 'bg-blue-500/70' : 'bg-gray-600'}`}
              style={{ width: `${row.rate}%` }}
            />
          </div>
          <span
            className={`tabular-nums font-medium text-sm ${
              row.rate > 53 ? 'text-blue-400' : row.rate < 47 ? 'text-red-400' : 'text-gray-300'
            }`}
          >
            {row.rate}%
          </span>
        </div>
      ),
    },
    {
      header: 'Sample',
      accessor: row => (
        <span className="tabular-nums text-gray-500 text-xs">{row.n.toLocaleString()} games</span>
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
          It&apos;s the question every fan asks on the broadcast: does it actually matter who wins
          the coin toss? The pregame ceremony feels significant — announcers treat it like a
          strategic moment, captains jog out with visible purpose. But significance and effect are
          different things. We checked the data.
        </p>
        <p className="text-base">
          Across every regular-season NFL game since {firstSeason} with a clear winner, we tracked
          whether the team that won the opening coin toss also won the game. The answer is
          unambiguous — and probably not what the broadcast would have you believe.
        </p>
      </section>

      {/* Stat callout */}
      <ArticleStatCallout
        value={`${tossWinRate}%`}
        label="of toss winners also won the game"
        context={`Measured across ${totalGames.toLocaleString()} decisive regular-season games since ${firstSeason}. Tied games excluded (no winner). Overtime tosses excluded — opening toss only.`}
        accentColor="#3b82f6"
      />

      {/* Analysis */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          Indistinguishable from a Coin Flip
        </h2>
        <p className="text-sm mb-3">
          <strong className="text-white">{tossWinRate}%</strong> is statistically
          indistinguishable from 50%. With a sample of {totalGames.toLocaleString()} games, you
          have enormous statistical power — a real effect of even 1–2 percentage points would show
          up clearly. There is no signal here. The coin toss does not predict who wins the football
          game.
        </p>
        <p className="text-sm mb-3">
          The year-by-year breakdown reinforces this. In {seasonsAbove50} of {bySeasonRate.length}{' '}
          seasons, toss winners won more than half their games. In {seasonsBelow50} seasons they
          won less than half. The best year was {maxYear?.season} at{' '}
          <strong className="text-white">{maxRate}%</strong>, the worst was {minYear?.season} at{' '}
          <strong className="text-white">{minRate}%</strong>. That {maxRate - minRate}-point range
          across seasons is consistent with pure sampling variance — not a meaningful signal.
        </p>
        <p className="text-sm">
          This makes intuitive sense. First possession gives you a modest field position advantage,
          but the team that scores last before halftime still gets the ball to start the second
          half regardless of who won the toss. Both teams play the same number of possessions over
          the course of the game. The coin toss shuffles which half each team starts with — it
          doesn&apos;t change the balance.
        </p>
      </section>

      {/* Season table */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-1"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          Season-by-Season: Did the Toss Winner Win the Game?
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          Each row shows what percentage of that season&apos;s toss winners went on to win the
          game. A value near 50% is expected. Values highlighted in blue exceeded 53%; red fell
          below 47%.
        </p>
        <ArticleDataTable
          columns={columns}
          rows={[...bySeasonRate].reverse()}
          caption="Regular season only · Decisive games (no ties) · Opening toss only"
        />
      </section>

      {/* Why people think it matters */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          So Why Does Everyone Think It Matters?
        </h2>
        <p className="text-sm mb-3">
          Recency bias, narrative, and the way football broadcasts are constructed. When a team
          wins the toss, receives the ball, and scores a touchdown on the opening drive, it feels
          causal. When that same team wins the game, the toss gets credit it didn&apos;t earn. The
          human brain is a pattern-matching machine, and football — with its long stretches of
          anticipation and sudden bursts of action — is fertile ground for false patterns.
        </p>
        <p className="text-sm">
          The data across {totalGames.toLocaleString()} games cuts through that. No effect. What
          does have a measurable and growing strategic footprint is not whether you win the toss,
          but what you choose to do with it — specifically, whether you defer.
        </p>
      </section>

      {/* CTA */}
      <section className="bg-[#0f172a] border border-gray-800/50 rounded-xl p-5 text-sm">
        <p className="text-gray-400 mb-2">
          <strong className="text-white">The real strategic question</strong> isn&apos;t whether
          to win the toss. It&apos;s what you do once you have it. The league-wide shift toward
          deferring — from a minority choice to a near-universal one — tells a more interesting
          story.
        </p>
        <Link
          href="/articles/nfl-coin-toss-defer-strategy"
          className="text-blue-400 hover:text-blue-300 transition-colors"
        >
          How defer strategy has evolved since {firstSeason} →
        </Link>
      </section>
    </article>
  );
}
