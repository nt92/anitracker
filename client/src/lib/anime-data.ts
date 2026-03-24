export interface Anime {
  rank: number;
  title: string;
  mal_score: number;
  url: string;
  genres: string[];
  synopsis: string;
}

export type SortField = "rank" | "mal_score" | "title" | "userRating";
export type SortDir = "asc" | "desc";

export function getGenreColor(genre: string): string {
  const colors: Record<string, string> = {
    "Action": "bg-red-500/15 text-red-400 dark:text-red-300",
    "Adventure": "bg-orange-500/15 text-orange-400 dark:text-orange-300",
    "Comedy": "bg-yellow-500/15 text-yellow-400 dark:text-yellow-300",
    "Drama": "bg-purple-500/15 text-purple-400 dark:text-purple-300",
    "Fantasy": "bg-blue-500/15 text-blue-400 dark:text-blue-300",
    "Sci-Fi": "bg-cyan-500/15 text-cyan-400 dark:text-cyan-300",
    "Thriller": "bg-pink-500/15 text-pink-400 dark:text-pink-300",
    "Romance": "bg-rose-500/15 text-rose-400 dark:text-rose-300",
    "Sports": "bg-green-500/15 text-green-400 dark:text-green-300",
    "Music": "bg-violet-500/15 text-violet-400 dark:text-violet-300",
    "Supernatural": "bg-indigo-500/15 text-indigo-400 dark:text-indigo-300",
    "Mystery": "bg-fuchsia-500/15 text-fuchsia-400 dark:text-fuchsia-300",
    "Horror": "bg-red-700/15 text-red-500 dark:text-red-400",
    "Historical": "bg-amber-500/15 text-amber-400 dark:text-amber-300",
    "Military": "bg-emerald-500/15 text-emerald-400 dark:text-emerald-300",
    "Mecha": "bg-teal-500/15 text-teal-400 dark:text-teal-300",
    "Psychological": "bg-purple-700/15 text-purple-500 dark:text-purple-400",
    "Slice of Life": "bg-lime-500/15 text-lime-400 dark:text-lime-300",
    "Superhero": "bg-sky-500/15 text-sky-400 dark:text-sky-300",
  };
  return colors[genre] || "bg-gray-500/15 text-gray-400 dark:text-gray-300";
}

export interface RecommendationResult {
  anime: Anime;
  score: number;
  reasons: string[];
}

export function generateRecommendations(
  allAnime: Anime[],
  ratings: Map<number, number>,
): RecommendationResult[] {
  if (ratings.size === 0) return [];

  // Build genre preference profile from user ratings
  const genreScores: Map<string, { total: number; count: number }> = new Map();
  const ratedAnimeRanks = new Set(ratings.keys());

  for (const [rank, rating] of ratings) {
    const anime = allAnime.find(a => a.rank === rank);
    if (!anime) continue;
    for (const genre of anime.genres) {
      const existing = genreScores.get(genre) || { total: 0, count: 0 };
      existing.total += rating;
      existing.count += 1;
      genreScores.set(genre, existing);
    }
  }

  // Calculate average rating per genre
  const genreAvg: Map<string, number> = new Map();
  for (const [genre, data] of genreScores) {
    genreAvg.set(genre, data.total / data.count);
  }

  // Score unwatched anime
  const unwatched = allAnime.filter(a => !ratedAnimeRanks.has(a.rank));
  const results: RecommendationResult[] = [];

  for (const anime of unwatched) {
    let score = 0;
    const reasons: string[] = [];

    // Genre match scoring
    let genreMatchScore = 0;
    let matchedGenres = 0;
    for (const genre of anime.genres) {
      const avg = genreAvg.get(genre);
      if (avg !== undefined) {
        genreMatchScore += avg;
        matchedGenres++;
      }
    }

    if (matchedGenres > 0) {
      const avgGenreScore = genreMatchScore / matchedGenres;
      score += avgGenreScore * 3; // Weight genre match heavily

      // Find the top matched genres
      const topGenres = anime.genres
        .filter(g => genreAvg.has(g))
        .sort((a, b) => (genreAvg.get(b) || 0) - (genreAvg.get(a) || 0))
        .slice(0, 2);

      if (topGenres.length > 0) {
        reasons.push(`You enjoy ${topGenres.join(" & ")} anime`);
      }
    }

    // MAL score bonus (normalized to 0-10)
    score += anime.mal_score * 0.5;
    if (anime.mal_score >= 8.7) {
      reasons.push(`Highly rated on MAL (${anime.mal_score})`);
    }

    // Genre diversity bonus — reward anime that match multiple liked genres
    if (matchedGenres >= 3) {
      score += 2;
      reasons.push("Matches multiple genres you like");
    }

    // Similar to highly rated anime — find users' best rated anime and compare genres
    const bestRated = [...ratings.entries()]
      .filter(([_, r]) => r >= 8)
      .map(([rank]) => allAnime.find(a => a.rank === rank))
      .filter(Boolean) as Anime[];

    for (const liked of bestRated) {
      const overlap = anime.genres.filter(g => liked.genres.includes(g)).length;
      if (overlap >= 2) {
        score += overlap * 0.5;
        if (!reasons.some(r => r.includes("Similar to"))) {
          reasons.push(`Similar to ${liked.title}`);
        }
        break;
      }
    }

    if (score > 0 && reasons.length > 0) {
      results.push({ anime, score, reasons });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, 30);
}
