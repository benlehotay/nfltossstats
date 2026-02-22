import Link from 'next/link';
import ArticleStatCallout from './ArticleStatCallout';
import ArticleDataTable, { ColumnDef } from './ArticleDataTable';
import { SuperBowlResult } from '@/lib/articleUtils';

interface SuperBowlHistoryProps {
  superBowls: SuperBowlResult[];
  firstSeason: number;
}

export default function SuperBowlHistory({ superBowls, firstSeason }: SuperBowlHistoryProps) {
  const total = superBowls.length;
  const tossWinnerAlsoWonGame = superBowls.filter(s => s.tossWinnerWonGame && s.gameWinner).length;
  const gamesWithOutcome = superBowls.filter(s => !!s.gameWinner).length;
  const winnerWonPct =
    gamesWithOutcome > 0 ? Math.round((tossWinnerAlsoWonGame / gamesWithOutcome) * 100) : 0;

  const deferCount = superBowls.filter(s => s.choice === 'Defer').length;
  const deferRate = total > 0 ? Math.round((deferCount / total) * 100) : 0;

  // How often did the team that deferred win the Super Bowl?
  const deferAndWin = superBowls.filter(s => s.choice === 'Defer' && s.tossWinnerWonGame && s.gameWinner).length;
  const deferAndWinPct = deferCount > 0 ? Math.round((deferAndWin / deferCount) * 100) : 0;
  const receiveAndWin = superBowls.filter(s => s.choice === 'Receive' && s.tossWinnerWonGame && s.gameWinner).length;
  const receiveCount = superBowls.filter(s => s.choice === 'Receive').length;
  const receiveAndWinPct = receiveCount > 0 ? Math.round((receiveAndWin / receiveCount) * 100) : 0;

  const mostRecentGame = superBowls[0];

  // Running tally (cumulative)
  let running = 0;
  const rowsWithTally = superBowls.map(s => {
    if (s.gameWinner && s.tossWinnerWonGame) running++;
    return { ...s, _runningWins: running };
  });
  // Reset for display
  let cumulativeWins = 0;
  let cumulativeTotal = 0;

  const columns: ColumnDef<SuperBowlResult & { _runningWins?: number }>[] = [
    {
      header: 'Season',
      accessor: row => (
        <span className="font-semibold text-white tabular-nums">{row.season}</span>
      ),
      className: 'w-20',
    },
    {
      header: 'Toss Winner',
      accessor: row => (
        <div className="flex items-center gap-2">
          {row.tossWinnerLogo && (
            <img
              src={row.tossWinnerLogo}
              alt={row.tossWinner}
              className="w-6 h-6 object-contain flex-shrink-0"
            />
          )}
          <Link
            href={`/team/${row.tossWinner}`}
            className="text-xs text-gray-400 hover:text-white transition-colors"
          >
            {row.tossWinnerName}
          </Link>
        </div>
      ),
    },
    {
      header: 'Choice',
      accessor: row => (
        <span
          className={`text-xs font-semibold ${
            row.choice === 'Defer' ? 'text-yellow-400' : 'text-blue-400'
          }`}
        >
          {row.choice}
        </span>
      ),
    },
    {
      header: 'Champion',
      accessor: row =>
        row.gameWinner ? (
          <div className="flex items-center gap-2">
            {row.gameWinnerLogo && (
              <img
                src={row.gameWinnerLogo}
                alt={row.gameWinner}
                className="w-6 h-6 object-contain flex-shrink-0"
              />
            )}
            <Link
              href={`/team/${row.gameWinner}`}
              className={`text-xs transition-colors ${
                row.tossWinnerWonGame
                  ? 'text-green-400 hover:text-green-300 font-semibold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {row.gameWinnerName}
            </Link>
          </div>
        ) : (
          <span className="text-gray-600 text-xs">—</span>
        ),
    },
    {
      header: 'Toss → Trophy',
      accessor: row =>
        row.gameWinner ? (
          <span
            className={`text-xs font-bold ${
              row.tossWinnerWonGame ? 'text-green-400' : 'text-gray-600'
            }`}
          >
            {row.tossWinnerWonGame ? '✓' : '✗'}
          </span>
        ) : (
          <span className="text-gray-600 text-xs">—</span>
        ),
      className: 'text-center',
      headerClassName: 'text-center',
    },
  ];

  return (
    <article className="space-y-8 text-gray-300 leading-relaxed">

      {/* Lead */}
      <section>
        <p className="text-base mb-4">
          Every Super Bowl begins with a coin toss. Unlike a random regular-season game where the
          stakes are one of sixteen, the championship coin flip happens once a year and determines
          first possession in the game that defines a franchise&apos;s season. Below is the
          complete record of every Super Bowl coin toss since {firstSeason}: who won it, what
          they chose, and whether winning the toss also meant winning the ring.
        </p>
        {mostRecentGame && (
          <p className="text-base">
            The most recent Super Bowl toss ({mostRecentGame.season} season) was won by the{' '}
            <Link href={`/team/${mostRecentGame.tossWinner}`} className="text-blue-400 hover:text-blue-300 transition-colors font-semibold">
              {mostRecentGame.tossWinnerName}
            </Link>
            , who chose to{' '}
            <strong className="text-white">{mostRecentGame.choice.toLowerCase()}</strong>.
            {mostRecentGame.gameWinner && (
              <>
                {' '}The{' '}
                <Link href={`/team/${mostRecentGame.gameWinner}`} className="text-blue-400 hover:text-blue-300 transition-colors font-semibold">
                  {mostRecentGame.gameWinnerName}
                </Link>{' '}
                won the game —{' '}
                {mostRecentGame.tossWinnerWonGame
                  ? 'the toss winner added a championship to their luck.'
                  : 'the toss winner came up short when it mattered most.'}
              </>
            )}
          </p>
        )}
      </section>

      {/* Stat callouts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ArticleStatCallout
          value={`${winnerWonPct}%`}
          label="of Super Bowl toss winners also won the game"
          context={`${tossWinnerAlsoWonGame} of ${gamesWithOutcome} Super Bowls ended with the toss winner lifting the trophy.`}
          accentColor="#22c55e"
        />
        <ArticleStatCallout
          value={`${deferRate}%`}
          label="defer rate in Super Bowls"
          context={`${deferCount} of ${total} Super Bowl toss winners deferred. Of those, ${deferAndWinPct}% won the game vs. ${receiveAndWinPct}% who chose to receive.`}
          accentColor="#f59e0b"
        />
      </div>

      {/* Analysis */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          Does the Super Bowl Toss Matter More?
        </h2>
        <p className="text-sm mb-3">
          {winnerWonPct}% of Super Bowl toss winners also won the game — compared to roughly 50%
          in the regular season. With only {gamesWithOutcome} data points this is an extremely
          small sample, and any deviation from 50% is almost certainly noise. But the question
          is worth asking: in a single-elimination championship where teams are evenly matched by
          definition, does first possession carry more weight?
        </p>
        <p className="text-sm mb-3">
          The defer/receive split in Super Bowls is also telling. With {deferAndWinPct}% of
          deferrers winning compared to {receiveAndWinPct}% of receivers, there&apos;s a
          {Math.abs(deferAndWinPct - receiveAndWinPct)}-point gap — but again, in a sample this
          small, that difference is within the range of pure chance. What it does reflect is a
          broader truth: the choice you make with the coin is a real strategic decision, and the
          best coaches in the league on the biggest stage are thinking carefully about it.
        </p>
        <p className="text-sm">
          The table below is the full record. Green names in the Champion column indicate the
          toss winner also won the game. A checkmark (✓) in the final column confirms it.
        </p>
      </section>

      {/* Table */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-1"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          Super Bowl Coin Toss Results — Newest First
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          {total} Super Bowl{total !== 1 ? 's' : ''} · Opening toss only · Since {firstSeason}
        </p>
        <ArticleDataTable
          columns={columns}
          rows={superBowls}
          caption={`Postseason data · Since ${firstSeason} · Opening toss only`}
        />
      </section>

      {/* CTA */}
      <section className="bg-[#0f172a] border border-gray-800/50 rounded-xl p-5 text-sm">
        <p className="text-gray-400 mb-3">
          For the full postseason coin toss record — including all playoff rounds, not just the
          Super Bowl — and all-time records and streaks:
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/records" className="text-blue-400 hover:text-blue-300 transition-colors">
            Records &amp; Streaks page →
          </Link>
          <Link href="/articles/does-winning-nfl-coin-toss-matter" className="text-blue-400 hover:text-blue-300 transition-colors">
            Does the coin toss matter? →
          </Link>
        </div>
      </section>
    </article>
  );
}
