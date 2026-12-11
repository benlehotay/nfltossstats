'use client';

import { useState, useMemo, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Toss, Game, Team, ClickedGame } from '@/lib/types';
import { SITE_URL } from '@/lib/config';
import { CompactDataset, decodeDataset } from '@/lib/tossData';
import { formatGameDate } from '@/lib/calculations';
import { formatWeekLabel, formatWeekLabelCompact } from '@/lib/tossUtils';
import { parseSearchQuery } from '@/lib/search/parseSearchQuery';
import { answerSearchQuery, SearchAnswer } from '@/lib/search/answerSearchQuery';
import { SEARCH_EXAMPLES } from '@/lib/search/examples';
import GameDetailModal from '@/components/team/GameDetailModal';
import ShareButton from '@/components/shared/ShareButton';
import Image from 'next/image';

interface SearchPageClientProps {
  data: CompactDataset;
  teams: Team[];
}

const RESULTS_PAGE_SIZE = 50;

export default function SearchPageClient({ data, teams }: SearchPageClientProps) {
  const { tosses, games } = useMemo(() => decodeDataset(data), [data]);
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [inputValue, setInputValue] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [visibleCount, setVisibleCount] = useState(RESULTS_PAGE_SIZE);
  const [clickedGame, setClickedGame] = useState<ClickedGame | null>(null);
  const [clickedGameTeam, setClickedGameTeam] = useState<string | null>(null);

  const getTeamData = useMemo(() => {
    const map = new Map(teams.map(t => [t.abbreviation, t]));
    return (abbr: string) => map.get(abbr);
  }, [teams]);

  const parsed = useMemo(() => {
    if (!submittedQuery.trim()) return null;
    return parseSearchQuery(submittedQuery, teams);
  }, [submittedQuery, teams]);

  const answer: SearchAnswer | null = useMemo(() => {
    if (!parsed || !parsed.ok) return null;
    return answerSearchQuery(parsed.query, tosses, games, teams);
  }, [parsed, tosses, games, teams]);

  const runSearch = (q: string) => {
    setSubmittedQuery(q);
    setVisibleCount(RESULTS_PAGE_SIZE); // new question -> start from the first page of results
    const params = new URLSearchParams(searchParams.toString());
    if (q) params.set('q', q); else params.delete('q');
    router.replace(`/search?${params.toString()}`, { scroll: false });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(inputValue.trim());
  };

  const handleResultClick = (toss: Toss, game: Game | undefined) => {
    if (!parsed || !parsed.ok) return;
    const primaryCodes = parsed.query.primaryCodes;
    // No team named (league-wide browsing) — frame the modal from the toss
    // winner's perspective, same as the row coloring below.
    const teamWonToss = primaryCodes ? primaryCodes.includes(toss.winner) : true;
    const opponent = teamWonToss ? toss.loser : toss.winner;
    const referenceTeam = teamWonToss ? toss.winner : toss.loser;

    let gameResult: 'won' | 'lost' | 'tie' | null = null;
    if (game && game.home_score !== null && game.away_score !== null) {
      if (game.home_score === game.away_score) {
        gameResult = 'tie';
      } else {
        const gameWinner = (game.home_score ?? 0) > (game.away_score ?? 0) ? game.home_team : game.away_team;
        gameResult = (primaryCodes ? primaryCodes.includes(gameWinner) : gameWinner === toss.winner) ? 'won' : 'lost';
      }
    }

    setClickedGame({
      ...toss,
      game,
      opponent,
      gameResult,
      regularTossWon: toss.toss_type === 'Regular' ? teamWonToss : null,
      otTossWon: toss.toss_type === 'Overtime' ? teamWonToss : null,
      hasOT: false,
      title: formatWeekLabel(toss),
      season: toss.season,
      week: toss.week,
    });
    setClickedGameTeam(referenceTeam);
  };

  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <div className="max-w-[900px] mx-auto px-4 md:px-6 py-8 md:py-12">
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Ask the database</h1>
        <p className="text-gray-400 mb-6">
          Ask about any team, matchup, season range, or coin toss outcome — in plain English.
        </p>

        <form onSubmit={handleSubmit} className="mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="e.g. How many times have the Bills won the toss since 2015?"
              className="flex-1 px-4 py-3 bg-[#1a1f3a] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Search query"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
            >
              Search
            </button>
          </div>
        </form>

        {!submittedQuery.trim() && (
          <div className="mb-8">
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">Try one of these</div>
            <div className="flex flex-wrap gap-2">
              {SEARCH_EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => { setInputValue(ex); runSearch(ex); }}
                  className="px-3 py-2 bg-[#1a1f3a] border border-gray-700 hover:border-gray-500 text-gray-300 text-sm rounded-lg transition text-left"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {parsed && !parsed.ok && (
          <div className="bg-[#1a1f3a] border border-red-900/50 rounded-xl p-6 mb-8">
            <p className="text-red-400 font-medium mb-2">Couldn&rsquo;t understand that one.</p>
            <p className="text-gray-400 text-sm">{parsed.error}</p>
          </div>
        )}

        {answer && (
          <div className="space-y-6">
            <div className="bg-[#1a1f3a] rounded-xl border border-gray-800 p-6">
              <div className="flex items-start gap-4">
                {answer.primaryTeam?.logo_url && (
                  <Image width={48} height={48} src={answer.primaryTeam.logo_url} alt="" className="w-12 h-12 object-contain flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-white leading-snug">
                    {answer.headline.map((part, i) =>
                      part.teamAbbr ? (
                        <Link
                          key={i}
                          href={`/team/${part.teamAbbr}`}
                          className="text-blue-400 hover:text-blue-300 underline decoration-blue-400/40 hover:decoration-blue-300 transition"
                        >
                          {part.text}
                        </Link>
                      ) : (
                        <span key={i}>{part.text}</span>
                      )
                    )}
                  </p>
                  {answer.subtext.map((note, i) => (
                    <p key={i} className="text-sm text-gray-500 mt-2">{note}</p>
                  ))}
                </div>
                {submittedQuery.trim() && (
                  <ShareButton
                    title="NFLTossStats.com"
                    text={answer.headline.map(h => h.text).join('')}
                    url={`${SITE_URL}/search?q=${encodeURIComponent(submittedQuery)}`}
                    className="flex-shrink-0 px-3 py-1.5 bg-[#0f172a] border border-gray-700 hover:border-gray-500 text-gray-300 text-xs font-medium rounded-lg transition"
                  />
                )}
              </div>
            </div>

            {answer.results.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-400 uppercase mb-3">
                  Supporting games ({answer.results.length})
                </h2>
                <div className="space-y-1.5">
                  {answer.results.slice(0, visibleCount).map((r, idx) => {
                    const { toss, game } = r;
                    const primaryCodes = parsed && parsed.ok ? parsed.query.primaryCodes : null;
                    const primaryWonToss = primaryCodes ? primaryCodes.includes(toss.winner) : true;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleResultClick(toss, game)}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#0f172a] transition text-sm bg-[#1a1f3a] border border-gray-800"
                        style={{ borderLeft: `3px solid ${primaryWonToss ? '#22c55e' : '#ef4444'}` }}
                      >
                        <div className="w-24 flex-shrink-0 text-left">
                          <div className="text-[11px] font-semibold text-gray-300 tabular-nums leading-tight">
                            {toss.game_date ? formatGameDate(toss.game_date) : '—'}
                          </div>
                          <div className="text-[10px] text-gray-600 mt-0.5 leading-tight">
                            {toss.season} · {formatWeekLabelCompact(toss)}
                            {toss.toss_type === 'Overtime' && <span className="text-yellow-400 ml-1">OT</span>}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                          <span className={`text-xs font-bold ${primaryWonToss ? 'text-green-400' : 'text-red-400'}`}>{toss.winner}</span>
                          <span className="text-gray-600 text-[10px] mx-1.5">won toss</span>
                          <span className="text-gray-500 text-xs">{toss.loser}</span>
                        </div>
                        {game && (
                          <div className="text-right flex-shrink-0 w-16">
                            <div className="text-[10px] text-gray-600 tabular-nums">{game.home_score}–{game.away_score}</div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                {answer.results.length > visibleCount && (
                  <button
                    onClick={() => setVisibleCount(v => v + RESULTS_PAGE_SIZE)}
                    className="mt-3 text-sm text-blue-400 hover:text-blue-300 transition"
                  >
                    Show {Math.min(RESULTS_PAGE_SIZE, answer.results.length - visibleCount)} more
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {clickedGame && (
        <GameDetailModal
          clickedCell={clickedGame}
          teamAbbr={clickedGameTeam}
          getTeamData={getTeamData}
          onClose={() => setClickedGame(null)}
        />
      )}
    </div>
  );
}
