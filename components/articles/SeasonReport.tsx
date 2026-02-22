import Link from 'next/link';
import ArticleStatCallout from './ArticleStatCallout';
import ArticleDataTable, { TeamCell, ColumnDef } from './ArticleDataTable';
import { SeasonReportData } from '@/lib/articleUtils';
import { TeamRankEntry } from '@/lib/teamSummary';

interface SeasonReportProps {
  report: SeasonReportData;
}

export default function SeasonReport({ report }: SeasonReportProps) {
  const { currentSeason, firstSeason, totalTosses, deferRate, byTeam, byWeekDeferRate } = report;

  const sorted = [...byTeam].sort((a, b) => a.winRateRank - b.winRateRank);
  const top3 = sorted.slice(0, 3);
  const bottom3 = sorted.slice(-3).reverse();

  // Defer leaders this season
  const byDefer = [...byTeam].sort((a, b) => a.deferRateRank - b.deferRateRank).slice(0, 3);

  // Week with highest and lowest defer rate
  const maxDeferWeek = byWeekDeferRate.length
    ? byWeekDeferRate.reduce((a, b) => (b.deferRate > a.deferRate ? b : a))
    : null;
  const minDeferWeek = byWeekDeferRate.length
    ? byWeekDeferRate.reduce((a, b) => (b.deferRate < a.deferRate ? b : a))
    : null;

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
      header: 'Win %',
      accessor: row => (
        <span className="font-semibold text-white tabular-nums">{row.winRate}%</span>
      ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: 'W–L',
      accessor: row => (
        <span className="text-gray-500 tabular-nums text-xs">
          {row.tossWins}–{row.totalTosses - row.tossWins}
        </span>
      ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
    {
      header: 'Defer %',
      accessor: row => (
        <span className="tabular-nums text-gray-400 text-xs">{row.deferRate}%</span>
      ),
      className: 'text-right',
      headerClassName: 'text-right',
    },
  ];

  const weekColumns: ColumnDef<{ week: number; deferRate: number; n: number }>[] = [
    {
      header: 'Week',
      accessor: row => (
        <span className="font-semibold text-white tabular-nums">{row.week}</span>
      ),
    },
    {
      header: 'League Defer Rate',
      accessor: row => (
        <div className="flex items-center gap-2">
          <div className="flex-1 max-w-[120px] bg-gray-800/60 rounded-full h-1.5 hidden sm:block">
            <div
              className="h-1.5 rounded-full bg-yellow-500/60"
              style={{ width: `${row.deferRate}%` }}
            />
          </div>
          <span className="tabular-nums text-gray-300">{row.deferRate}%</span>
        </div>
      ),
    },
    {
      header: 'Games',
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
          A fresh season means fresh coin toss luck — results from prior years carry no weight
          into September. This page tracks the {currentSeason} season in isolation: who&apos;s
          winning, who&apos;s deferring, and how the week-by-week patterns stack up across all{' '}
          {totalTosses} opening tosses recorded so far.
        </p>
        <p className="text-sm text-gray-500">
          Only opening (regular) tosses per game are counted. Data refreshes daily. Overtime tosses
          are excluded throughout.
        </p>
      </section>

      {/* Stat callout */}
      <ArticleStatCallout
        value={`${deferRate}%`}
        label={`of ${currentSeason} toss winners have chosen to defer`}
        context={`Across ${totalTosses} opening tosses in the ${currentSeason} season. The historical trend toward deferring — which began gaining momentum around ${firstSeason} — continues.`}
        accentColor="#8b5cf6"
      />

      {/* Top/bottom this season */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          {currentSeason} Season Highlights
        </h2>
        <div className="space-y-4 text-sm">
          <div>
            <p className="text-gray-400 text-[10px] uppercase tracking-widest mb-1.5" style={{ fontFamily: 'var(--font-barlow), sans-serif' }}>
              Leading the toss this season
            </p>
            <ul className="space-y-1.5">
              {top3.map((t, i) => (
                <li key={t.abbr}>
                  <Link href={`/team/${t.abbr}`} className="text-blue-400 hover:text-blue-300 transition-colors font-semibold">
                    {t.name}
                  </Link>{' '}
                  — <strong className="text-white">{t.winRate}%</strong> ({t.tossWins}–
                  {t.totalTosses - t.tossWins}) in {currentSeason}.
                  {i === 0 && ' Currently the luckiest team with the coin this season.'}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-gray-400 text-[10px] uppercase tracking-widest mb-1.5" style={{ fontFamily: 'var(--font-barlow), sans-serif' }}>
              Trailing this season
            </p>
            <ul className="space-y-1.5">
              {bottom3.map((t, i) => (
                <li key={t.abbr}>
                  <Link href={`/team/${t.abbr}`} className="text-blue-400 hover:text-blue-300 transition-colors font-semibold">
                    {t.name}
                  </Link>{' '}
                  — <strong className="text-white">{t.winRate}%</strong> ({t.tossWins}–
                  {t.totalTosses - t.tossWins}).
                  {i === 0 && ' The unluckiest team with the coin so far in ' + currentSeason + '.'}
                </li>
              ))}
            </ul>
          </div>
          {byDefer.length > 0 && (
            <div>
              <p className="text-gray-400 text-[10px] uppercase tracking-widest mb-1.5" style={{ fontFamily: 'var(--font-barlow), sans-serif' }}>
                Highest defer rate in {currentSeason}
              </p>
              <ul className="space-y-1.5">
                {byDefer.slice(0, 2).map(t => (
                  <li key={t.abbr}>
                    <Link href={`/team/${t.abbr}`} className="text-blue-400 hover:text-blue-300 transition-colors font-semibold">
                      {t.name}
                    </Link>{' '}
                    — deferring <strong className="text-white">{t.deferRate}%</strong> of toss wins
                    ({t.deferCount}/{t.tossWins}).
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Full rankings table */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-1"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          {currentSeason} Coin Toss Win Rate — All Teams
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          Ranked by win rate · {currentSeason} season only · Updates daily
        </p>
        <ArticleDataTable
          columns={teamColumns}
          rows={sorted}
          getAbbr={r => r.abbr}
          caption={`${currentSeason} season · Opening tosses only · Regular season`}
        />
      </section>

      {/* Week-by-week defer rate */}
      {byWeekDeferRate.length > 0 && (
        <section>
          <h2
            className="text-white text-lg font-bold mb-1"
            style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
          >
            {currentSeason} Week-by-Week Defer Rate
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            {maxDeferWeek && minDeferWeek && (
              <>
                Week {maxDeferWeek.week} saw the highest defer rate ({maxDeferWeek.deferRate}%) and
                Week {minDeferWeek.week} the lowest ({minDeferWeek.deferRate}%). Week-to-week
                variation is normal given small weekly sample sizes.
              </>
            )}
          </p>
          <ArticleDataTable
            columns={weekColumns}
            rows={byWeekDeferRate}
            caption={`League-wide defer rate per week · ${currentSeason} regular season`}
          />
        </section>
      )}

      {/* CTA */}
      <section className="bg-[#0f172a] border border-gray-800/50 rounded-xl p-5 text-sm">
        <p className="text-gray-400 mb-3">
          Single-season snapshots are noisy — a team can go 10-for-16 and that tells you almost
          nothing about their &quot;true&quot; luck. For the more stable all-time rankings across
          every season since {firstSeason}, see:
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <Link
            href="/articles/coin-toss-win-rate-rankings"
            className="text-blue-400 hover:text-blue-300 transition-colors"
          >
            All-time win rate rankings →
          </Link>
          <Link
            href="/analytics"
            className="text-blue-400 hover:text-blue-300 transition-colors"
          >
            Full team analytics →
          </Link>
        </div>
      </section>
    </article>
  );
}
