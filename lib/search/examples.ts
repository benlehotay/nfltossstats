// Shared between the homepage hero search box and the /search page itself,
// so the two example lists can't silently drift apart. The homepage only
// previews the first 3 — ordered so that slice alone still spans the
// engine's range (a deep team/opponent/location/season query, a query with
// no team at all, and a defer/receive outcome query) rather than just
// showing three variations on the same team-vs-team shape.
export const SEARCH_EXAMPLES = [
  'How many times have the Bills won the toss on the road against the Patriots since 2015?',
  'Super Bowl coin toss results',
  'How often do the Chiefs defer after winning the toss?',
  'How often did the 49ers win the game after winning the toss since 2020?',
  'All Week 17 results in the 2019 regular season',
  'Cowboys coin toss record in the playoffs',
];
