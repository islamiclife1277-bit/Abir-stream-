import type {
  Episode,
  MediaDetails,
  MediaItem,
  MediaType,
  SeasonDetails,
  SeasonSummary,
} from '../types/media';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

// Uses VITE_TMDB_API_KEY when provided, falling back to the app's configured TMDB key
// so client-only builds and Android WebView bundles work without extra setup.
const TMDB_API_KEY =
  (import.meta.env.VITE_TMDB_API_KEY as string | undefined)?.trim() ||
  '7e4cdd72135dcabece2be9425073b165';

const responseCache = new Map<string, { data: unknown; expiresAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

interface RawTmdbItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  original_language?: string;
}

interface RawTmdbDetails extends RawTmdbItem {
  genres?: { id: number; name: string }[];
  tagline?: string;
  status?: string;
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  seasons?: SeasonSummary[];
}

interface RawTmdbListResponse {
  results?: RawTmdbItem[];
}

interface RawTmdbSeasonResponse {
  id: number;
  season_number: number;
  name: string;
  overview?: string;
  episodes?: Episode[];
}

function normalizeItem(raw: RawTmdbItem, fallbackType: MediaType): MediaItem {
  const mediaType: MediaType =
    raw.media_type === 'tv' || raw.media_type === 'movie'
      ? raw.media_type
      : fallbackType;

  return {
    id: raw.id,
    media_type: mediaType,
    title: raw.title || raw.name || 'Untitled',
    overview: raw.overview || '',
    poster_path: raw.poster_path ?? null,
    backdrop_path: raw.backdrop_path ?? null,
    release_date: raw.release_date || raw.first_air_date || '',
    vote_average: typeof raw.vote_average === 'number' ? raw.vote_average : 0,
    vote_count: raw.vote_count,
    genre_ids: raw.genre_ids,
    original_language: raw.original_language,
  };
}

async function fetchTmdb<T>(
  path: string,
  params: Record<string, string | number | boolean> = {},
  signal?: AbortSignal,
  skipCache = false,
): Promise<T> {
  const searchParams = new URLSearchParams({
    api_key: TMDB_API_KEY,
    language: 'en-US',
  });

  for (const [key, value] of Object.entries(params)) {
    searchParams.set(key, String(value));
  }

  const url = `${TMDB_BASE_URL}${path}?${searchParams.toString()}`;

  if (!skipCache) {
    const cached = responseCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
  }

  const response = await fetch(url, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`TMDB request failed (${response.status})`);
  }

  const data = (await response.json()) as T;
  if (!skipCache) {
    responseCache.set(url, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  }
  return data;
}

export async function fetchTrending(
  scope: 'all' | 'movie' | 'tv' = 'all',
): Promise<MediaItem[]> {
  const data = await fetchTmdb<RawTmdbListResponse>(`/trending/${scope}/day`);
  const fallback: MediaType = scope === 'tv' ? 'tv' : 'movie';
  return (data.results ?? [])
    .filter((item) => item.media_type !== 'person')
    .map((item) => normalizeItem(item, fallback));
}

export async function fetchPopularMovies(): Promise<MediaItem[]> {
  const data = await fetchTmdb<RawTmdbListResponse>('/movie/popular');
  return (data.results ?? []).map((item) => normalizeItem(item, 'movie'));
}

export async function fetchTopRatedMovies(): Promise<MediaItem[]> {
  const data = await fetchTmdb<RawTmdbListResponse>('/movie/top_rated');
  return (data.results ?? []).map((item) => normalizeItem(item, 'movie'));
}

export async function fetchPopularTv(): Promise<MediaItem[]> {
  const data = await fetchTmdb<RawTmdbListResponse>('/tv/popular');
  return (data.results ?? []).map((item) => normalizeItem(item, 'tv'));
}

export async function searchMulti(
  query: string,
  signal?: AbortSignal,
): Promise<MediaItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const data = await fetchTmdb<RawTmdbListResponse>(
    '/search/multi',
    {
      query: trimmed,
      include_adult: false,
      page: 1,
    },
    signal,
    true,
  );

  return (data.results ?? [])
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .map((item) => normalizeItem(item, item.media_type === 'tv' ? 'tv' : 'movie'));
}

export async function fetchMediaDetails(
  id: number,
  mediaType: MediaType,
  signal?: AbortSignal,
): Promise<MediaDetails> {
  const raw = await fetchTmdb<RawTmdbDetails>(
    `/${mediaType}/${id}`,
    {},
    signal,
  );

  const base = normalizeItem({ ...raw, media_type: mediaType }, mediaType);
  const runtime =
    mediaType === 'movie'
      ? raw.runtime ?? null
      : Array.isArray(raw.episode_run_time) && raw.episode_run_time.length > 0
        ? raw.episode_run_time[0]
        : null;

  const validSeasons = (raw.seasons ?? [])
    .filter((season) => season.season_number > 0)
    .sort((a, b) => a.season_number - b.season_number);

  return {
    ...base,
    genres: raw.genres ?? [],
    tagline: raw.tagline || '',
    status: raw.status || '',
    runtime,
    number_of_seasons: raw.number_of_seasons ?? validSeasons.length,
    number_of_episodes: raw.number_of_episodes ?? 0,
    seasons: validSeasons,
  };
}

export async function fetchSeasonEpisodes(
  tvId: number,
  seasonNumber: number,
  signal?: AbortSignal,
): Promise<SeasonDetails> {
  const raw = await fetchTmdb<RawTmdbSeasonResponse>(
    `/tv/${tvId}/season/${seasonNumber}`,
    {},
    signal,
  );

  return {
    id: raw.id,
    season_number: raw.season_number,
    name: raw.name || `Season ${seasonNumber}`,
    overview: raw.overview || '',
    episodes: (raw.episodes ?? []).map((ep) => ({
      ...ep,
      overview: ep.overview || '',
      still_path: ep.still_path ?? null,
      air_date: ep.air_date ?? null,
      runtime: ep.runtime ?? null,
      vote_average: typeof ep.vote_average === 'number' ? ep.vote_average : 0,
    })),
  };
}

export async function fetchRecommendations(
  id: number,
  mediaType: MediaType,
  signal?: AbortSignal,
): Promise<MediaItem[]> {
  const data = await fetchTmdb<RawTmdbListResponse>(
    `/${mediaType}/${id}/recommendations`,
    { page: 1 },
    signal,
  );
  return (data.results ?? [])
    .slice(0, 16)
    .map((item) => normalizeItem(item, mediaType));
}

export function getPosterUrl(
  path: string | null | undefined,
  size: 'w342' | 'w500' | 'w780' = 'w500',
): string | null {
  return path ? `${TMDB_IMAGE_BASE}/${size}${path}` : null;
}

export function getBackdropUrl(
  path: string | null | undefined,
  size: 'w780' | 'w1280' | 'original' = 'w1280',
): string | null {
  return path ? `${TMDB_IMAGE_BASE}/${size}${path}` : null;
}

export function getStillUrl(
  path: string | null | undefined,
  size: 'w300' | 'w500' = 'w500',
): string | null {
  return path ? `${TMDB_IMAGE_BASE}/${size}${path}` : null;
}

export type StreamServerId = 'server1' | 'server2' | 'server3' | 'server4';

export interface StreamServerOption {
  id: StreamServerId;
  label: string;
  subtitle: string;
  defaultAdBlock: boolean;
}

export const STREAM_SERVERS: StreamServerOption[] = [
  {
    id: 'server1',
    label: 'Server 1',
    subtitle: 'Hindi / Multi-Audio',
    defaultAdBlock: false,
  },
  {
    id: 'server2',
    label: 'Server 2',
    subtitle: 'VidLink - Multi-Audio & Ad-Free',
    defaultAdBlock: true,
  },
  {
    id: 'server3',
    label: 'Server 3',
    subtitle: 'BingeAPI - Ad-Free',
    defaultAdBlock: true,
  },
  {
    id: 'server4',
    label: 'Server 4',
    subtitle: 'VidSrc - Backup',
    defaultAdBlock: true,
  },
];

export function getServerDefaultAdBlock(serverId: StreamServerId): boolean {
  return (
    STREAM_SERVERS.find((server) => server.id === serverId)?.defaultAdBlock ??
    true
  );
}

export function getStreamEmbedUrl(
  serverId: StreamServerId,
  id: number,
  mediaType: MediaType,
  season = 1,
  episode = 1,
): string {
  const safeId = encodeURIComponent(String(id).trim());
  const safeSeason = Math.max(1, Math.floor(Number(season) || 1));
  const safeEpisode = Math.max(1, Math.floor(Number(episode) || 1));

  switch (serverId) {
    case 'server1':
      return mediaType === 'tv'
        ? `https://www.2embed.cc/embedtv/${safeId}&s=${safeSeason}&e=${safeEpisode}`
        : `https://www.2embed.cc/embed/${safeId}`;
    case 'server2':
      return mediaType === 'tv'
        ? `https://vidlink.pro/tv/${safeId}/${safeSeason}/${safeEpisode}?primaryColor=e50914&autoplay=true`
        : `https://vidlink.pro/movie/${safeId}?primaryColor=e50914&autoplay=true`;
    case 'server3':
      return mediaType === 'tv'
        ? `https://bingeapi.st/embed/tv/${safeId}/${safeSeason}/${safeEpisode}?color=e50914&autoplay=1`
        : `https://bingeapi.st/embed/movie/${safeId}?color=e50914&autoplay=1`;
    case 'server4':
      return mediaType === 'tv'
        ? `https://vidsrc.cc/v2/embed/tv/${safeId}/${safeSeason}/${safeEpisode}`
        : `https://vidsrc.cc/v2/embed/movie/${safeId}`;
  }
}

export function getBingeEmbedUrl(
  id: number,
  mediaType: MediaType,
  season = 1,
  episode = 1,
): string {
  return getStreamEmbedUrl('server3', id, mediaType, season, episode);
}

export function formatYear(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const match = dateStr.match(/^(\d{4})/);
  return match ? match[1] : '';
}

export function formatFullDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Release date unavailable';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return '';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatRating(rating: number | null | undefined): string {
  if (!rating || rating <= 0) return 'NR';
  return rating.toFixed(1);
}
