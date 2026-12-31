export type MediaType = 'movie' | 'tv';

export interface Genre {
  id: number;
  name: string;
}

export interface MediaItem {
  id: number;
  media_type: MediaType;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count?: number;
  genre_ids?: number[];
  original_language?: string;
}

export interface SeasonSummary {
  id: number;
  season_number: number;
  name: string;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
  overview: string;
}

export interface MediaDetails extends MediaItem {
  genres: Genre[];
  tagline: string;
  status: string;
  runtime: number | null;
  number_of_seasons: number;
  number_of_episodes: number;
  seasons: SeasonSummary[];
}

export interface Episode {
  id: number;
  episode_number: number;
  season_number: number;
  name: string;
  overview: string;
  still_path: string | null;
  air_date: string | null;
  runtime: number | null;
  vote_average: number;
}

export interface SeasonDetails {
  id: number;
  season_number: number;
  name: string;
  overview: string;
  episodes: Episode[];
}

export interface ContinueWatchingItem extends MediaItem {
  season?: number;
  episode?: number;
  updatedAt: number;
}
