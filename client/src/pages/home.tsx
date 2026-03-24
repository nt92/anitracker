import { useState, useMemo, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import {
  Star, Search, Sparkles, ListOrdered, X, ExternalLink,
  ChevronUp, ChevronDown, ArrowUpDown, BarChart3, Filter
} from "lucide-react";
import type { Anime, RecommendationResult, SortField, SortDir } from "@/lib/anime-data";
import { getGenreColor, generateRecommendations } from "@/lib/anime-data";
import animeDataRaw from "../../../anime-data.json";

const animeData: Anime[] = animeDataRaw as Anime[];

function StarRating({ value, onChange, size = 18 }: { value: number; onChange: (v: number) => void; size?: number }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="star-rating flex items-center gap-0.5">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
        <button
          key={i}
          type="button"
          data-testid={`star-${i}`}
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(i)}
          className="p-0"
        >
          <Star
            size={size}
            className={`transition-colors ${
              (hover || value) >= i
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground/30"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function GenreBadge({ genre }: { genre: string }) {
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium leading-none ${getGenreColor(genre)}`}>
      {genre}
    </span>
  );
}

function AnimeRow({
  anime,
  userRating,
  onRate,
  onRemove,
}: {
  anime: Anime;
  userRating: number | null;
  onRate: (rank: number, rating: number) => void;
  onRemove: (rank: number) => void;
}) {
  return (
    <div
      data-testid={`anime-row-${anime.rank}`}
      className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors hover:bg-accent/50 ${
        userRating ? "bg-primary/5" : ""
      }`}
    >
      <span className="text-xs text-muted-foreground w-8 text-right font-mono shrink-0">
        #{anime.rank}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <a
            href={anime.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium truncate hover:text-primary transition-colors"
            data-testid={`anime-link-${anime.rank}`}
          >
            {anime.title}
          </a>
          <ExternalLink size={12} className="text-muted-foreground/40 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          {anime.genres.slice(0, 4).map(g => (
            <GenreBadge key={g} genre={g} />
          ))}
          <span className="text-[10px] text-muted-foreground ml-1">
            MAL {anime.mal_score}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <StarRating
          value={userRating || 0}
          onChange={(v) => onRate(anime.rank, v)}
          size={14}
        />
        {userRating && (
          <button
            data-testid={`remove-rating-${anime.rank}`}
            onClick={() => onRemove(anime.rank)}
            className="text-muted-foreground/40 hover:text-destructive transition-colors p-0.5"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

function RecommendationCard({ rec }: { rec: RecommendationResult }) {
  return (
    <Card
      data-testid={`rec-card-${rec.anime.rank}`}
      className="p-4 bg-card hover:bg-accent/30 transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <a
              href={rec.anime.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold hover:text-primary transition-colors"
            >
              {rec.anime.title}
            </a>
            <ExternalLink size={12} className="text-muted-foreground/40 shrink-0" />
          </div>
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
            {rec.anime.synopsis}
          </p>
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            {rec.anime.genres.map(g => (
              <GenreBadge key={g} genre={g} />
            ))}
          </div>
          <div className="flex items-center gap-2 mt-2">
            {rec.reasons.map((r, i) => (
              <span key={i} className="text-[10px] text-primary/70 bg-primary/10 px-1.5 py-0.5 rounded">
                {r}
              </span>
            ))}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xs text-muted-foreground">MAL</div>
          <div className="text-lg font-bold text-primary">{rec.anime.mal_score}</div>
          <div className="text-xs text-muted-foreground">#{rec.anime.rank}</div>
        </div>
      </div>
    </Card>
  );
}

export default function Home() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("browse");
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [genreFilter, setGenreFilter] = useState<string | null>(null);
  const [showRatedOnly, setShowRatedOnly] = useState(false);

  const [ratingsMap, setRatingsMap] = useState<Map<number, number>>(() => new Map());

  const handleRate = useCallback((animeRank: number, rating: number) => {
    setRatingsMap(prev => {
      const next = new Map(prev);
      next.set(animeRank, rating);
      return next;
    });
  }, []);

  const handleRemove = useCallback((animeRank: number) => {
    setRatingsMap(prev => {
      const next = new Map(prev);
      next.delete(animeRank);
      return next;
    });
  }, []);

  const allGenres = useMemo(() => {
    const set = new Set<string>();
    animeData.forEach(a => a.genres.forEach(g => set.add(g)));
    return [...set].sort();
  }, []);

  const filteredAnime = useMemo(() => {
    let list = [...animeData];

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(a =>
        a.title.toLowerCase().includes(q) ||
        a.genres.some(g => g.toLowerCase().includes(q))
      );
    }

    if (genreFilter) {
      list = list.filter(a => a.genres.includes(genreFilter));
    }

    if (showRatedOnly) {
      list = list.filter(a => ratingsMap.has(a.rank));
    }

    list.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "rank":
          cmp = a.rank - b.rank;
          break;
        case "mal_score":
          cmp = a.mal_score - b.mal_score;
          break;
        case "title":
          cmp = a.title.localeCompare(b.title);
          break;
        case "userRating":
          cmp = (ratingsMap.get(a.rank) || 0) - (ratingsMap.get(b.rank) || 0);
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [search, genreFilter, showRatedOnly, sortField, sortDir, ratingsMap]);

  const recommendations = useMemo(
    () => generateRecommendations(animeData, ratingsMap),
    [ratingsMap],
  );

  const ratedCount = ratingsMap.size;
  const avgRating = ratedCount > 0
    ? ([...ratingsMap.values()].reduce((s, r) => s + r, 0) / ratedCount).toFixed(1)
    : "—";

  // Theme init
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "rank" || field === "title" ? "asc" : "desc");
    }
  };

  const SortButton = ({ field, label }: { field: SortField; label: string }) => (
    <button
      data-testid={`sort-${field}`}
      onClick={() => toggleSort(field)}
      className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
        sortField === field
          ? "bg-primary/15 text-primary"
          : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
      {sortField === field && (
        sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />
      )}
    </button>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-label="Anime Tracker">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="hsl(263,70%,58%)" opacity="0.9"/>
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight">AniTracker</h1>
              <p className="text-[10px] text-muted-foreground">MAL Top 250 TV</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <BarChart3 size={13} />
              <span>{ratedCount} rated</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Star size={13} className="fill-yellow-400 text-yellow-400" />
              <span>Avg {avgRating}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4" data-testid="main-tabs">
            <TabsTrigger value="browse" className="gap-1.5" data-testid="tab-browse">
              <ListOrdered size={14} />
              Browse & Rate
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="gap-1.5" data-testid="tab-recs">
              <Sparkles size={14} />
              Recommendations
              {recommendations.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {recommendations.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="browse" className="space-y-3">
            {/* Search and filters */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  data-testid="search-input"
                  type="search"
                  placeholder="Search anime or genre..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-8 h-8 text-sm"
                />
              </div>
              <Button
                data-testid="filter-rated"
                variant={showRatedOnly ? "default" : "outline"}
                size="sm"
                className="h-8 text-xs gap-1"
                onClick={() => setShowRatedOnly(!showRatedOnly)}
              >
                <Star size={12} />
                Rated only
              </Button>
            </div>

            {/* Genre filter */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <Filter size={12} className="text-muted-foreground shrink-0" />
              <button
                data-testid="genre-all"
                onClick={() => setGenreFilter(null)}
                className={`text-[10px] px-1.5 py-0.5 rounded transition-colors ${
                  !genreFilter ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All
              </button>
              {allGenres.map(g => (
                <button
                  key={g}
                  data-testid={`genre-filter-${g}`}
                  onClick={() => setGenreFilter(genreFilter === g ? null : g)}
                  className={`text-[10px] px-1.5 py-0.5 rounded transition-colors ${
                    genreFilter === g ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            {/* Sort controls */}
            <div className="flex items-center gap-1.5">
              <ArrowUpDown size={12} className="text-muted-foreground" />
              <SortButton field="rank" label="Rank" />
              <SortButton field="mal_score" label="MAL Score" />
              <SortButton field="title" label="Title" />
              <SortButton field="userRating" label="My Rating" />
            </div>

            {/* Anime list */}
            <div className="space-y-0.5" data-testid="anime-list">
              {filteredAnime.map(anime => (
                <AnimeRow
                  key={anime.rank}
                  anime={anime}
                  userRating={ratingsMap.get(anime.rank) || null}
                  onRate={handleRate}
                  onRemove={handleRemove}
                />
              ))}
              {filteredAnime.length === 0 && (
                <div className="text-center py-12 text-muted-foreground text-sm">
                  No anime found matching your filters.
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="recommendations" className="space-y-3">
            {ratedCount === 0 ? (
              <div className="text-center py-16">
                <Sparkles size={32} className="mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">
                  Rate some anime in the Browse tab to get personalized recommendations.
                </p>
              </div>
            ) : recommendations.length === 0 ? (
              <div className="text-center py-16">
                <Sparkles size={32} className="mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">
                  Rate a few more anime to improve recommendations.
                </p>
              </div>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">
                  Based on your {ratedCount} ratings, here's what you'd likely enjoy:
                </p>
                <div className="space-y-2">
                  {recommendations.map(rec => (
                    <RecommendationCard key={rec.anime.rank} rec={rec} />
                  ))}
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/30 mt-8 py-4 text-center">
        <p className="text-[10px] text-muted-foreground/50">
          Data sourced from{" "}
          <a href="https://myanimelist.net/topanime.php?type=tv" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
            MyAnimeList Top TV
          </a>
          {" "}&middot;{" "}
          <a href="https://www.perplexity.ai/computer" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
            Created with Perplexity Computer
          </a>
        </p>
      </footer>
    </div>
  );
}
