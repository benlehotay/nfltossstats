import Link from 'next/link';
import ArticleDataTable, { TeamCell, ColumnDef } from './ArticleDataTable';
import { ActiveStreak } from '@/lib/articleUtils';
import { formatWeekLabelCompact } from '@/lib/tossUtils';

interface StreaksLeaderboardProps {
  streaks: ActiveStreak[];
  firstSeason: number;
}

export default function StreaksLeaderboard({ streaks, firstSeason }: StreaksLeaderboardProps) {
  const winStreaks = streaks.filter(s => s.direction === 'W').slice(0, 10);
  const lossStreaks = streaks.filter(s => s.direction === 'L').slice(0, 10);

  const latestSeason = Math.max(...streaks.map(s => s.lastSeason));
  const latestWeek = Math.max(
    ...streaks.filter(s => s.lastSeason === latestSeason).map(s => s.lastWeek)
  );

  const longestWin = winStreaks[0];
  const longestLoss = lossStreaks[0];

  const avgWinStreak = winStreaks.length
    ? Math.round(winStreaks.reduce((s, r) => s + r.streak, 0) / winStreaks.length)
    : 0;

  const streakColumns = (dir: 'W' | 'L'): ColumnDef<ActiveStreak>[] => [
    {
      header: 'Rank',
      accessor: (_, i) => (
        <span className="text-gray-600 tabular-nums">{i + 1}</span>
      ),
      className: 'w-12',
    },
    {
      header: 'Team',
      accessor: row => (
        <TeamCell
          abbr={row.team.abbreviation}
          name={row.team.name}
          logo={row.team.logo_url}
        />
      ),
    },
    {
      header: dir === 'W' ? 'Consecutive Wins' : 'Consecutive Losses',
      accessor: row => (
        <div className="flex items-center justify-end gap-2">
          <div
            className="h-1.5 rounded-full hidden sm:block"
            style={{
              width: `${Math.min(row.streak * 6, 80)}px`,
              backgroundColor: dir === 'W' ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)',
            }}
          />
          <span
            className="font-bold tabular-nums text-base"
            style={{ color: dir === 'W' ? '#22c55e' : '#ef4444' }}
          >
            {row.streak}
          </span>
        </div>
      ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: 'Last Toss',
      accessor: row => (
        <span className="text-gray-500 text-xs tabular-nums">
          {row.lastSeason} {formatWeekLabelCompact({ game_type: row.lastGameType, week: row.lastWeek, round_name: row.lastRoundName })}
        </span>
      ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
  ];

  return (
    <article className="space-y-8 text-gray-300 leading-relaxed">

      {/* Timestamp */}
      <section>
        <p
          className="text-[11px] text-gray-600 uppercase tracking-widest mb-4"
          style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
        >
          As of {latestSeason} Week {latestWeek} · Updates after every game
        </p>
        <p className="text-base mb-4">
          Every NFL team has an active coin toss streak right now — a run of consecutive wins or
          losses that will end the next time the result goes the other way. These streaks span
          regular season and playoffs without reset, and they include both opening and overtime
          tosses, since a toss result is a toss result regardless of when it happens in a game.
        </p>
        <p className="text-base">
          Right now the longest active win streak belongs to the{' '}
          <Link href={`/team/${longestWin?.team.abbreviation}`} className="text-blue-400 hover:text-blue-300 transition-colors font-semibold">
            {longestWin?.team.name}
          </Link>{' '}
          at <strong className="text-white">{longestWin?.streak} straight</strong>. On the other
          end, the{' '}
          <Link href={`/team/${longestLoss?.team.abbreviation}`} className="text-blue-400 hover:text-blue-300 transition-colors font-semibold">
            {longestLoss?.team.name}
          </Link>{' '}
          have dropped{' '}
          <strong className="text-white">{longestLoss?.streak} consecutive tosses</strong>{' '}
          — both streaks will end the next time those teams play and the coin doesn&apos;t
          cooperate.
        </p>
      </section>

      {/* Win streaks */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-1"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          Top 10 Active Win Streaks
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          The {winStreaks.length} teams currently on winning streaks average{' '}
          {avgWinStreak} consecutive wins.
        </p>
        <ArticleDataTable
          columns={streakColumns('W')}
          rows={winStreaks}
          getAbbr={r => r.team.abbreviation}
        />
      </section>

      {/* Loss streaks */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-1"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          Top 10 Active Loss Streaks
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          The teams that can&apos;t catch a break — though statistically, every one of these
          streaks is within the normal range of 50/50 variance.
        </p>
        <ArticleDataTable
          columns={streakColumns('L')}
          rows={lossStreaks}
          getAbbr={r => r.team.abbreviation}
        />
      </section>

      {/* Analysis */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          How Long Should We Expect a Streak to Last?
        </h2>
        <p className="text-sm mb-3">
          For a true 50/50 process, the expected length of any run is 2 — you&apos;ll win once
          and lose once on average, then the direction switches. A streak of 5 has roughly a 3%
          chance of occurring in any given 5-toss window. A streak of 8+ has less than a 0.4%
          chance — unusual, but not surprising across 32 teams and 16+ games per season.
        </p>
        <p className="text-sm mb-3">
          What this means practically: any streak you see on this page, however long, is consistent
          with a fair coin. The team at the top of the win streak table has not &quot;figured
          something out.&quot; The team at the top of the loss streak table is not cursed.
          Regression to 50% is guaranteed — the only unknown is the timing.
        </p>
        <p className="text-sm">
          That said, the all-time single-team records are genuinely remarkable and worth knowing.
          The longest confirmed win and loss streaks in the full dataset are available on the
          records page.
        </p>
      </section>

      {/* CTA */}
      <section className="bg-[#0f172a] border border-gray-800/50 rounded-xl p-5 text-sm">
        <p className="text-gray-400 mb-2">
          Active streaks update after every game. For all-time records — including the longest
          single-franchise win and loss streaks ever recorded in this dataset — visit:
        </p>
        <Link href="/records" className="text-blue-400 hover:text-blue-300 transition-colors">
          All-Time Records &amp; Streaks →
        </Link>
      </section>
    </article>
  );
}
