'use client';

import Link from 'next/link';
import { useMemo, useState, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Toss, Game, Team } from '@/lib/types';
import { compareTossesChronologically, DEFER_RULE_SEASON, gameWinner } from '@/lib/tossUtils';
import { SEARCH_EXAMPLES } from '@/lib/search/examples';
import Image from 'next/image';

const sections = [
  {
    href: '/analytics',
    label: 'Team Analytics',
    sub: 'Win rates, streak history, and defer trends for every team',
  },
  {
    href: '/records',
    label: 'Records & Streaks',
    sub: 'All-time records, longest streaks, and H2H dominance',
  },
  {
    href: '/matchup',
    label: 'Matchup Explorer',
    sub: 'Head-to-head coin toss history between any two teams',
  },
  {
    href: '/search',
    label: 'Search',
    sub: 'Ask any question about coin toss history in plain English',
  },
];

interface HomeClientProps {
  tosses: Toss[];
  games: Game[];
  teams: Team[];
}

export default function HomeClient({ tosses, games, teams }: HomeClientProps) {
  const router = useRouter();
  const [heroQuery, setHeroQuery] = useState('');

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const stats = useMemo(() => {
    if (tosses.length === 0 || games.length === 0) return null;

    const gameMap = new Map(games.map(g => [String(g.game_id), g]));
    const seasons = [...new Set(tosses.map(t => t.season))].sort((a, b) => b - a);
    const latestSeason = seasons[0];
    const oldestSeason = seasons[seasons.length - 1];

    // 1. Toss winner → game winner (regular season, decisive games, opening toss only)
    const rsRegular = tosses.filter(t => t.toss_type === 'Regular' && t.game_type === 'Regular Season');
    const scoredGames = rsRegular.filter(t => {
      const g = gameMap.get(String(t.game_id));
      return g !== undefined && gameWinner(g) !== null;
    });
    const tossWonGame = scoredGames.filter(t => t.winner === gameWinner(gameMap.get(String(t.game_id))!));
    const gameWinRate = scoredGames.length > 0
      ? (Math.round((tossWonGame.length / scoredGames.length) * 1000) / 10).toFixed(1)
      : '50.0';

    // 2. Defer rate: latest season vs. oldest season in the dataset
    const getDeferRate = (season: number) => {
      const st = tosses.filter(t => t.season === season && t.toss_type === 'Regular' && t.winner_choice);
      if (st.length === 0) return 0;
      return Math.round((st.filter(t => t.winner_choice === 'Defer').length / st.length) * 100);
    };
    const latestDeferRate = getDeferRate(latestSeason);
    // Defer trend starts in 2008, the first season deferring was allowed
    const deferBaseSeason = Math.max(oldestSeason, DEFER_RULE_SEASON);
    const oldestDeferRate = getDeferRate(deferBaseSeason);

    // 3. Active win + loss streaks — use ALL tosses (Regular + OT), matching Records page behavior.
    //    Sort chronologically with Regular before OT for the same game.
    const allSorted = [...tosses].sort(compareTossesChronologically);

    const teamTossMap: Record<string, Toss[]> = {};
    allSorted.forEach(toss => {
      [toss.winner, toss.loser].forEach(team => {
        if (!team || team === 'Unknown') return;
        if (!teamTossMap[team]) teamTossMap[team] = [];
        teamTossMap[team].push(toss);
      });
    });

    const defunctSet = new Set(teams.filter(t => t.defunct).map(t => t.abbreviation));
    const activeTeamSet = new Set(teams.map(t => t.abbreviation));

    let bestWinStreak = 0; let bestWinTeams: string[] = [];
    let bestLossStreak = 0; let bestLossTeams: string[] = [];

    // All-time records
    let allTimeWinStreak = 0; let allTimeWinTeam = '';
    let allTimeLossStreak = 0; let allTimeLossTeam = '';
    let bestWinPct = 0; let bestWinPctTeam = '';
    let worstWinPct = 101; let worstWinPctTeam = '';
    let mostDefersStreak = 0; let mostDefersTeam = '';

    Object.keys(teamTossMap).forEach(team => {
      if (defunctSet.has(team) || !activeTeamSet.has(team)) return;
      const list = teamTossMap[team]; // chronological
      const recentFirst = [...list].reverse();
      let winStreak = 0, loseStreak = 0;

      for (const toss of recentFirst) {
        if (toss.winner === team) {
          winStreak++;
          if (loseStreak > 0) break;
        } else {
          loseStreak++;
          if (winStreak > 0) break;
        }
      }

      if (winStreak > bestWinStreak) { bestWinStreak = winStreak; bestWinTeams = [team]; }
      else if (winStreak === bestWinStreak && winStreak > 0) { bestWinTeams.push(team); }
      if (loseStreak > bestLossStreak) { bestLossStreak = loseStreak; bestLossTeams = [team]; }
      else if (loseStreak === bestLossStreak && loseStreak > 0) { bestLossTeams.push(team); }

      // All-time longest streaks
      let curW = 0, curL = 0;
      list.forEach(t => {
        if (t.winner === team) {
          curW++; curL = 0;
          if (curW > allTimeWinStreak) { allTimeWinStreak = curW; allTimeWinTeam = team; }
        } else {
          curL++; curW = 0;
          if (curL > allTimeLossStreak) { allTimeLossStreak = curL; allTimeLossTeam = team; }
        }
      });

      // Best / worst win rate (min 50 tosses)
      if (list.length >= 50) {
        const wins = list.filter(t => t.winner === team).length;
        const pct = (wins / list.length) * 100;
        if (pct > bestWinPct) { bestWinPct = pct; bestWinPctTeam = team; }
        if (pct < worstWinPct) { worstWinPct = pct; worstWinPctTeam = team; }
      }
    });

    // Most consecutive defers (Regular opening tosses only)
    const regularByWinner: Record<string, Toss[]> = {};
    allSorted
      .filter(t => t.toss_type === 'Regular' && t.game_type !== 'Preseason')
      .forEach(t => {
        if (!regularByWinner[t.winner]) regularByWinner[t.winner] = [];
        regularByWinner[t.winner].push(t);
      });
    Object.keys(regularByWinner).forEach(team => {
      if (defunctSet.has(team) || !activeTeamSet.has(team)) return;
      let cur = 0;
      regularByWinner[team].forEach(t => {
        if (t.winner_choice === 'Defer') { cur++; if (cur > mostDefersStreak) { mostDefersStreak = cur; mostDefersTeam = team; } }
        else cur = 0;
      });
    });

    // Most lopsided H2H rivalry (Regular tosses, min 5 meetings, active teams only)
    const pairWins: Record<string, number> = {};
    const pairGames: Record<string, number> = {};
    allSorted
      .filter(t => t.toss_type === 'Regular' && !defunctSet.has(t.winner) && !defunctSet.has(t.loser) && activeTeamSet.has(t.winner) && activeTeamSet.has(t.loser))
      .forEach(t => {
        const sortedKey = [t.winner, t.loser].sort().join('|');
        pairGames[sortedKey] = (pairGames[sortedKey] || 0) + 1;
        const winKey = `${t.winner}|${t.loser}`;
        pairWins[winKey] = (pairWins[winKey] || 0) + 1;
      });
    let lopsidedWins = 0, lopsidedTotal = 0, lopsidedTeam = '', lopsidedOpp = '';
    Object.keys(pairWins).forEach(key => {
      const [team, opp] = key.split('|');
      const sortedKey = [team, opp].sort().join('|');
      const total = pairGames[sortedKey] || 0;
      if (total < 5) return;
      const wins = pairWins[key] || 0;
      if (wins / total > lopsidedWins / Math.max(lopsidedTotal, 1)) {
        lopsidedWins = wins; lopsidedTotal = total; lopsidedTeam = team; lopsidedOpp = opp;
      }
    });

    return {
      gameWinRate,
      totalScoredGames: scoredGames.length,
      latestSeason,
      oldestSeason,
      deferBaseSeason,
      latestDeferRate,
      oldestDeferRate,
      activeWinStreak: bestWinStreak,
      winStreakTeams: bestWinTeams,
      activeLossStreak: bestLossStreak,
      lossStreakTeams: bestLossTeams,
      allTimeWinStreak, allTimeWinTeam,
      allTimeLossStreak, allTimeLossTeam,
      bestWinPct: Math.round(bestWinPct * 10) / 10, bestWinPctTeam,
      worstWinPct: Math.round(worstWinPct * 10) / 10, worstWinPctTeam,
      mostDefersStreak, mostDefersTeam,
      lopsidedWins, lopsidedTotal, lopsidedTeam, lopsidedOpp,
    };
  }, [tosses, games, teams]);

  const teamMap = useMemo(() => new Map(teams.map(t => [t.abbreviation, t])), [teams]);
  const carouselSlides = useMemo((): CarouselSlide[] => {
    if (!stats) return [];
    return [
      {
        category: 'Longest active win streak',
        value: String(stats.activeWinStreak),
        label: 'consecutive wins',
        context: stats.winStreakTeams[0]
          ? `The ${teamMap.get(stats.winStreakTeams[0])?.name ?? stats.winStreakTeams[0]} lead all active teams right now.`
          : '',
        teamAbbr: stats.winStreakTeams[0] ?? '',
        accentColor: '#22c55e',
      },
      {
        category: 'Longest active loss streak',
        value: String(stats.activeLossStreak),
        label: 'consecutive losses',
        context: stats.lossStreakTeams[0]
          ? `The ${teamMap.get(stats.lossStreakTeams[0])?.name ?? stats.lossStreakTeams[0]} are on the wrong end right now.`
          : '',
        teamAbbr: stats.lossStreakTeams[0] ?? '',
        accentColor: '#ef4444',
      },
      {
        category: 'All-time win streak record',
        value: String(stats.allTimeWinStreak),
        label: 'consecutive toss wins',
        context: 'The longest single-franchise winning run in the entire dataset.',
        teamAbbr: stats.allTimeWinTeam,
        accentColor: '#22c55e',
      },
      {
        category: 'All-time loss streak record',
        value: String(stats.allTimeLossStreak),
        label: 'consecutive toss losses',
        context: 'The most coin tosses lost in a row by any franchise — ever.',
        teamAbbr: stats.allTimeLossTeam,
        accentColor: '#ef4444',
      },
      {
        category: 'Best all-time win rate',
        value: `${stats.bestWinPct}%`,
        label: 'toss win rate',
        context: 'Among teams with at least 50 tosses — the gold standard for coin toss luck.',
        teamAbbr: stats.bestWinPctTeam,
        accentColor: '#3b82f6',
      },
      {
        category: 'Most consecutive defers',
        value: String(stats.mostDefersStreak),
        label: 'straight defers',
        context: 'The most times any team chose to defer immediately after winning the toss.',
        teamAbbr: stats.mostDefersTeam,
        accentColor: '#f59e0b',
      },
    ].filter(s => s.teamAbbr);
  }, [stats, teamMap]);

  return (
    <div className="min-h-screen bg-[#0a0e27] flex flex-col">

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col items-center pt-12 pb-10 px-6 text-center">

        <div style={{ perspective: '1000px' }} className="mb-7">
          <svg className="coin-spin w-20 h-20" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="landingCoinGrad" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#fde68a"/>
                <stop offset="60%" stopColor="#f59e0b"/>
                <stop offset="100%" stopColor="#b45309"/>
              </radialGradient>
            </defs>
            <circle cx="24" cy="24" r="23" fill="url(#landingCoinGrad)" stroke="#b45309" strokeWidth="1.5"/>
            <circle cx="24" cy="24" r="19" fill="none" stroke="#fcd34d" strokeWidth="0.75" strokeDasharray="3 2" opacity="0.6"/>
            <ellipse cx="24" cy="24" rx="10" ry="14" fill="#92400e" stroke="#b45309" strokeWidth="1"/>
            <line x1="24" y1="13" x2="24" y2="35" stroke="#fcd34d" strokeWidth="1.2"/>
            <line x1="20" y1="19" x2="28" y2="19" stroke="#fcd34d" strokeWidth="1"/>
            <line x1="19" y1="23" x2="29" y2="23" stroke="#fcd34d" strokeWidth="1"/>
            <line x1="20" y1="27" x2="28" y2="27" stroke="#fcd34d" strokeWidth="1"/>
          </svg>
        </div>

        <h1
          className="headline-text leading-none mb-3"
          style={{ fontSize: 'clamp(2.8rem, 9vw, 5rem)', fontFamily: "var(--font-barlow), sans-serif", letterSpacing: '0.02em' }}
        >
          <span style={{
            background: 'linear-gradient(135deg, #93c5fd 0%, #60a5fa 40%, #3b82f6 70%, #1d4ed8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>NFLTossStats</span>
          <span style={{ color: '#64748b' }}>.com</span>
        </h1>

        <div className="flex items-center gap-2">
          <span className="stat-badge inline-flex items-center gap-1 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded-full uppercase"
            style={{ fontFamily: "var(--font-barlow), sans-serif" }}>
            🏈 Every Toss
          </span>
          <span className="stat-badge inline-flex items-center gap-1 bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded-full uppercase"
            style={{ fontFamily: "var(--font-barlow), sans-serif" }}>
            📊 Every Season
          </span>
          <span className="stat-badge inline-flex items-center gap-1 bg-green-500/10 border border-green-500/30 text-green-400 text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded-full uppercase"
            style={{ fontFamily: "var(--font-barlow), sans-serif" }}>
            🏆 32 Teams
          </span>
        </div>
      </div>

      {/* ── Hero Search ──────────────────────────────────────────────── */}
      <div className="w-full max-w-2xl mx-auto px-4 md:px-6 pb-12">
        <p
          className="text-center text-sm text-gray-400 mb-3"
          style={{ fontFamily: "var(--font-barlow), sans-serif" }}
        >
          Ask anything about NFL coin toss history
        </p>
        <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={heroQuery}
            onChange={(e) => setHeroQuery(e.target.value)}
            placeholder="e.g. How many times have the Bills won the toss since 2015?"
            className="flex-1 px-4 py-3 bg-[#1a1f3a] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Search NFL coin toss history"
          />
          <button
            type="submit"
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
          >
            Search
          </button>
        </form>
        <div className="flex flex-wrap justify-center gap-2 mt-3">
          {SEARCH_EXAMPLES.slice(0, 3).map((ex) => (
            <button
              key={ex}
              onClick={() => router.push(`/search?q=${encodeURIComponent(ex)}`)}
              className="px-3 py-1.5 bg-[#1a1f3a] border border-gray-700 hover:border-gray-500 text-gray-400 text-xs rounded-lg transition"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      {/* ── Key Findings ─────────────────────────────────────────────── */}
      <div className="w-full max-w-5xl mx-auto px-4 md:px-6 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          {/* Stat 1 — Toss-to-game correlation */}
          <StatCard
            loading={!stats}
            category="Does winning the toss help?"
            value={stats ? `${stats.gameWinRate}%` : null}
            label="of toss winners won the game"
            context={
              stats
                ? `Measured across ${stats.totalScoredGames.toLocaleString()} regular season games since ${stats.oldestSeason}. The coin is fair — and so, it turns out, is the game.`
                : ''
            }
            accentColor="#3b82f6"
          />

          {/* Stat 2 — Defer rate shift */}
          <StatCard
            loading={!stats}
            category="The strategy shift"
            value={stats ? `${stats.latestDeferRate}%` : null}
            label={`of winners deferred in ${stats?.latestSeason ?? '—'}`}
            context={
              stats
                ? `In ${stats.deferBaseSeason}, the first season teams could defer, just ${stats.oldestDeferRate}% did. The league has reversed course since.`
                : ''
            }
            accentColor="#3b82f6"
          />

          {/* Stat 3 — Cycling stat carousel */}
          <CarouselCard
            loading={!stats}
            slides={carouselSlides}
            getTeamData={(abbr) => teamMap.get(abbr)}
          />

        </div>
      </div>

      {/* ── Section navigation ───────────────────────────────────────── */}
      <div className="w-full max-w-5xl mx-auto px-4 md:px-6 pb-16">
        <div className="border-t border-gray-800 pt-8 mb-2">
          <p className="text-[11px] text-gray-600 uppercase tracking-widest mb-4"
            style={{ fontFamily: "var(--font-barlow), sans-serif" }}>
            Explore the data
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {sections.map(({ href, label, sub }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center justify-between bg-[#1a1f3a] hover:bg-[#1e2444] border border-gray-800 hover:border-gray-700 rounded-xl px-5 py-4 transition-colors"
            >
              <div>
                <div
                  className="font-bold text-white mb-0.5"
                  style={{ fontFamily: "var(--font-barlow), sans-serif", fontSize: '1.05rem', letterSpacing: '0.02em' }}
                >
                  {label}
                </div>
                <div className="text-xs text-gray-500">{sub}</div>
              </div>
              <span className="text-gray-600 group-hover:text-gray-300 transition-colors ml-5 flex-shrink-0">→</span>
            </Link>
          ))}
        </div>
      </div>

    </div>
  );
}

// ── StatCard ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  loading: boolean;
  category: string;
  value: string | null;
  label: string;
  context: string;
  accentColor: string;
  logo?: string;
}

function StatCard({ loading, category, value, label, context, accentColor, logo }: StatCardProps) {
  if (loading) {
    return (
      <div className="bg-[#1a1f3a] rounded-xl border border-gray-800 p-6 animate-pulse"
        style={{ borderTopWidth: '3px', borderTopColor: '#374151' }}>
        <div className="h-2.5 w-28 bg-gray-700 rounded mb-5" />
        <div className="h-14 w-36 bg-gray-700 rounded mb-2" />
        <div className="h-3.5 w-44 bg-gray-700 rounded mb-5" />
        <div className="h-2.5 w-full bg-gray-800 rounded mb-1" />
        <div className="h-2.5 w-4/5 bg-gray-800 rounded" />
      </div>
    );
  }

  return (
    <div
      className="bg-[#1a1f3a] rounded-xl border border-gray-800 p-6 flex flex-col"
      style={{ borderTopWidth: '3px', borderTopColor: accentColor }}
    >
      <div
        className="text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-4"
        style={{ fontFamily: "var(--font-barlow), sans-serif" }}
      >
        {category}
      </div>

      {logo && (
        <Image width={40} height={40} src={logo} alt="" className="w-10 h-10 object-contain mb-2" />
      )}

      <div
        className="font-bold leading-none mb-2"
        style={{
          fontSize: 'clamp(3rem, 6vw, 4.5rem)',
          fontFamily: "var(--font-bebas), var(--font-barlow), sans-serif",
          color: accentColor,
        }}
      >
        {value}
      </div>

      <div className="text-white text-sm font-medium mb-4">{label}</div>

      <div className="text-gray-500 text-xs leading-relaxed mt-auto">{context}</div>
    </div>
  );
}

// ── CarouselCard ──────────────────────────────────────────────────────────────

interface CarouselSlide {
  category: string;
  value: string;
  label: string;
  context: string;
  teamAbbr: string;
  accentColor: string;
}

interface CarouselCardProps {
  loading: boolean;
  slides: CarouselSlide[];
  getTeamData: (abbr: string) => Team | undefined;
}

function CarouselCard({ loading, slides, getTeamData }: CarouselCardProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const t = setTimeout(() => setIndex(i => (i + 1) % slides.length), 5000);
    return () => clearTimeout(t);
  }, [index, slides.length]);

  if (loading) {
    return (
      <div className="bg-[#1a1f3a] rounded-xl border border-gray-800 p-6 animate-pulse"
        style={{ borderTopWidth: '3px', borderTopColor: '#374151' }}>
        <div className="h-2.5 w-32 bg-gray-700 rounded mb-5" />
        <div className="flex items-center gap-3 mb-auto">
          <div className="w-10 h-10 bg-gray-700 rounded" />
          <div>
            <div className="h-12 w-16 bg-gray-700 rounded mb-1.5" />
            <div className="h-3 w-28 bg-gray-800 rounded" />
          </div>
        </div>
        <div className="h-2.5 w-full bg-gray-800 rounded mt-5 mb-1" />
        <div className="h-2.5 w-4/5 bg-gray-800 rounded" />
      </div>
    );
  }

  if (slides.length === 0) return null;
  const slide = slides[index];
  const teamData = getTeamData(slide.teamAbbr);

  const goTo = (i: number) => setIndex(i);
  const prev = () => setIndex(i => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex(i => (i + 1) % slides.length);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
  };

  return (
    <div
      className="bg-[#1a1f3a] rounded-xl border border-gray-800 flex flex-col overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
      style={{ borderTopWidth: '3px', borderTopColor: slide.accentColor, transition: 'border-top-color 0.4s ease' }}
      role="region"
      aria-label="Coin toss stat carousel"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className="p-6 flex flex-col flex-1">
        {/* Category label */}
        <div
          className="text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-4"
          style={{ fontFamily: "var(--font-barlow), sans-serif" }}
        >
          {slide.category}
        </div>

        {/* Logo + number */}
        <div className="flex items-center gap-3 mb-auto">
          {teamData?.logo_url && (
            <Link href={`/team/${slide.teamAbbr}`} className="flex-shrink-0 hover:opacity-80 transition">
              <Image width={40} height={40} src={teamData.logo_url} alt={slide.teamAbbr} className="w-10 h-10 object-contain" />
            </Link>
          )}
          <div>
            <div
              className="font-bold leading-none mb-1"
              style={{
                fontSize: 'clamp(2.4rem, 5vw, 3.5rem)',
                fontFamily: "var(--font-bebas), var(--font-barlow), sans-serif",
                color: slide.accentColor,
              }}
            >
              {slide.value}
            </div>
            <div className="text-xs font-medium text-gray-500">
              {slide.label}
              {slide.teamAbbr && (
                <Link
                  href={`/team/${slide.teamAbbr}`}
                  className="ml-1.5 font-semibold hover:opacity-80 transition"
                  style={{ color: slide.accentColor, opacity: 0.8 }}
                >
                  · {slide.teamAbbr}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Context */}
        <div className="text-gray-500 text-xs leading-relaxed mt-4">{slide.context}</div>
      </div>

      {/* Nav controls */}
      <div className="px-6 py-3 border-t border-gray-800/60 flex items-center justify-between">
        <button
          onClick={prev}
          className="text-gray-600 hover:text-gray-300 transition-colors w-6 text-center text-sm"
          aria-label="Previous"
        >
          ‹
        </button>
        <div className="flex gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className="w-1.5 h-1.5 rounded-full transition-all duration-300"
              style={{ backgroundColor: i === index ? slide.accentColor : '#374151' }}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
        <button
          onClick={next}
          className="text-gray-600 hover:text-gray-300 transition-colors w-6 text-center text-sm"
          aria-label="Next"
        >
          ›
        </button>
      </div>
    </div>
  );
}
