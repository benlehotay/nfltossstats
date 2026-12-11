import Link from 'next/link';
import ArticleDataTable, { TeamCell, ColumnDef } from './ArticleDataTable';
import ArticleStatCallout from './ArticleStatCallout';
import { TeamRankEntry } from '@/lib/teamSummary';

interface WinRateRankingsProps {
  rankings: TeamRankEntry[];
  firstSeason: number;
}

export default function WinRateRankings({ rankings, firstSeason }: WinRateRankingsProps) {
  const sorted = [...rankings].sort((a, b) => a.winRateRank - b.winRateRank);
  const top5 = sorted.slice(0, 5);
  const bottom5 = sorted.slice(-5).reverse();
  const count = sorted.length;

  const above50 = sorted.filter(r => r.winRate > 50).length;
  const below50 = sorted.filter(r => r.winRate < 50).length;
  const at50 = count - above50 - below50;

  const best = sorted[0];
  const worst = sorted[count - 1];
  const spread = best && worst ? best.winRate - worst.winRate : 0;

  const leagueAvg = Math.round(
    sorted.reduce((s, r) => s + r.winRate, 0) / count
  );
  const totalTosses = sorted.reduce((s, r) => s + r.totalTosses, 0);

  const columns: ColumnDef<TeamRankEntry>[] = [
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
        <TeamCell abbr={row.abbr} name={row.name} logo={row.logo_url} />
      ),
    },
    {
      header: 'Win %',
      accessor: row => (
        <div className="flex items-center justify-end gap-2">
          <div
            className="h-1.5 rounded-full bg-blue-500/40 hidden sm:block"
            style={{ width: `${Math.max((row.winRate - 40) * 3, 2)}px` }}
          />
          <span className="font-semibold text-white tabular-nums">{row.winRate}%</span>
        </div>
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
      header: 'Tosses',
      accessor: row => (
        <span className="text-gray-600 tabular-nums text-xs">{row.totalTosses}</span>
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
          Since {firstSeason}, every NFL game has started with a coin flip. The result is a 50/50
          proposition — the coin has no memory, no preferences, no favorite team. And yet across{' '}
          {totalTosses.toLocaleString()} opening tosses in this dataset, real differences emerge
          between franchises. The range runs from{' '}
          <strong className="text-white">{best?.winRate}%</strong> ({best?.name}) down to{' '}
          <strong className="text-white">{worst?.winRate}%</strong> ({worst?.name}) — a{' '}
          {spread}-point spread that is almost entirely explainable by random variation, but is
          entirely real data.
        </p>
        <p className="text-sm text-gray-500">
          Only opening (regular) coin tosses are counted per game. Overtime tosses are excluded to
          avoid double-counting games that go to OT and to isolate the decision coaches actually
          control at kickoff.
        </p>
      </section>

      {/* Stat callout */}
      <ArticleStatCallout
        value={`${spread}pp`}
        label={`spread between the best and worst coin toss records since ${firstSeason}`}
        context={`${above50} teams sit above 50%, ${below50} below, and ${at50 > 0 ? `${at50} exactly at` : 'none exactly at'} 50%. The league average is ${leagueAvg}% — right where probability says it should be.`}
        accentColor="#3b82f6"
      />

      {/* Main table */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-1"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          All {count} Teams — Ranked by Coin Toss Win Rate
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          All-time, since {firstSeason}. Opening tosses only.
        </p>
        <ArticleDataTable
          columns={columns}
          rows={sorted}
          getAbbr={r => r.abbr}
          caption={`Opening coin tosses only · Regular season & postseason · Since ${firstSeason}`}
        />
      </section>

      {/* Top 5 */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          The Five Luckiest Teams
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          These franchises have won the coin toss more often than not since {firstSeason}. With
          sample sizes ranging from roughly 150–300 tosses, deviations above 53% start to look
          non-trivial — even if the true probability is still 50%.
        </p>
        <ul className="space-y-3 text-sm">
          {top5.map((t, i) => (
            <li key={t.abbr} className="flex gap-3 items-start">
              <span className="text-gray-600 tabular-nums w-4 flex-shrink-0 pt-px">{i + 1}.</span>
              <span>
                <Link href={`/team/${t.abbr}`} className="text-blue-400 hover:text-blue-300 transition-colors font-semibold">
                  {t.name}
                </Link>
                {' '}— <strong className="text-white">{t.winRate}%</strong> ({t.tossWins}W–{t.totalTosses - t.tossWins}L
                across {t.totalTosses} tosses). Defer rate when winning:{' '}
                <strong className="text-white">{t.deferRate}%</strong>.
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Bottom 5 */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          The Five Unluckiest Teams
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          On the other end — franchises whose coin toss luck has run cold. If you believe in
          regression to the mean (you should), these teams are statistically &ldquo;due.&rdquo; Though of
          course the coin doesn&apos;t know that.
        </p>
        <ul className="space-y-3 text-sm">
          {bottom5.map((t, i) => (
            <li key={t.abbr} className="flex gap-3 items-start">
              <span className="text-gray-600 tabular-nums w-4 flex-shrink-0 pt-px">{count - i}.</span>
              <span>
                <Link href={`/team/${t.abbr}`} className="text-blue-400 hover:text-blue-300 transition-colors font-semibold">
                  {t.name}
                </Link>
                {' '}— <strong className="text-white">{t.winRate}%</strong> ({t.tossWins}W–{t.totalTosses - t.tossWins}L
                across {t.totalTosses} tosses).
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Analysis */}
      <section>
        <h2
          className="text-white text-lg font-bold mb-3"
          style={{ fontFamily: 'var(--font-barlow), sans-serif', letterSpacing: '0.02em' }}
        >
          How to Read These Numbers
        </h2>
        <p className="text-sm mb-3">
          The coin toss is a Bernoulli trial with p = 0.5. After ~200 tosses — roughly what each
          team accumulates over a decade — the standard deviation of the observed win rate is about
          3.5 percentage points. That means a team sitting at 53–54% is well within normal
          variance. A team sitting at 56%+ is starting to be statistically unusual, but still
          likely luck over a 15-year span.
        </p>
        <p className="text-sm mb-3">
          What these rankings are not: predictive. Last season&apos;s coin toss luck has no bearing
          on this season&apos;s results. There is no &ldquo;hot hand&rdquo; in coin flips. The rankings are a
          historical record, nothing more — but they are a complete and accurate one, updated after
          every game.
        </p>
        <p className="text-sm">
          What is predictive: what a team does once they win the toss. The decision to defer or
          receive reflects actual strategy, and some franchises are far more consistent about it
          than others. The defer rate column in the table above captures that.
        </p>
      </section>

      {/* CTA */}
      <section className="bg-[#0f172a] border border-gray-800/50 rounded-xl p-5 text-sm">
        <p className="text-gray-400 mb-2">
          These rankings update after every game. Dig into any team&apos;s full coin toss history
          — season-by-season breakdowns, streak data, and head-to-head records — on their
          individual team page.
        </p>
        <Link href="/analytics" className="text-blue-400 hover:text-blue-300 transition-colors">
          Explore full team analytics →
        </Link>
      </section>
    </article>
  );
}
