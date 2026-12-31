import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  Headphones,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchMediaDetails,
  fetchRecommendations,
  fetchSeasonEpisodes,
  formatFullDate,
  formatRating,
  formatRuntime,
  getBackdropUrl,
  getServerDefaultAdBlock,
  getStillUrl,
  getStreamEmbedUrl,
  STREAM_SERVERS,
  type StreamServerId,
} from '../services/tmdb';
import type { Episode, MediaDetails, MediaItem } from '../types/media';
import { MediaCarousel } from './MediaCarousel';

interface PlayerViewProps {
  item: MediaItem;
  initialSeason?: number;
  initialEpisode?: number;
  onBack: () => void;
  onSelectMedia: (item: MediaItem, season?: number, episode?: number) => void;
  onPlaybackChange?: (item: MediaItem, season?: number, episode?: number) => void;
}

export function PlayerView({
  item,
  initialSeason = 1,
  initialEpisode = 1,
  onBack,
  onSelectMedia,
  onPlaybackChange,
}: PlayerViewProps) {
  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [selectedSeason, setSelectedSeason] = useState<number>(
    Math.max(1, initialSeason),
  );
  const [selectedEpisode, setSelectedEpisode] = useState<number>(
    Math.max(1, initialEpisode),
  );

  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [episodesError, setEpisodesError] = useState<string | null>(null);
  const [stillErrors, setStillErrors] = useState<Set<number>>(new Set());

  const [recommendations, setRecommendations] = useState<MediaItem[]>([]);
  const [recsLoading, setRecsLoading] = useState(false);

  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [activeServer, setActiveServer] = useState<StreamServerId>('server1');
  const [enableAdBlock, setEnableAdBlock] = useState<boolean>(() =>
    getServerDefaultAdBlock('server1'),
  );
  // Extra vertical height on mobile portrait prevents 3rd-party embed menus
  // (e.g. 2Embed Audio list vs. Servers/Quality panel) from overlapping inside a ~200px 16:9 box.
  const [isTallMobile, setIsTallMobile] = useState(true);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);

  const isTv = item.media_type === 'tv';

  const handleEnterFullscreen = () => {
    const el = playerContainerRef.current as
      | (HTMLDivElement & {
          webkitRequestFullscreen?: () => Promise<void> | void;
        })
      | null;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
      return;
    }
    if (el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {
        // Ignore if browser/WebView blocks fullscreen on wrapper.
      });
    } else if (el.webkitRequestFullscreen) {
      void el.webkitRequestFullscreen();
    }
  };

  // Reset state when switching to a different movie or series.
  useEffect(() => {
    setSelectedSeason(Math.max(1, initialSeason));
    setSelectedEpisode(Math.max(1, initialEpisode));
    setEpisodes([]);
    setStillErrors(new Set());
    setIframeLoaded(false);
    setReloadNonce(0);
    setActiveServer('server1');
    setEnableAdBlock(getServerDefaultAdBlock('server1'));
  }, [item.id, item.media_type, initialSeason, initialEpisode]);

  const handleServerChange = (serverId: StreamServerId) => {
    setActiveServer(serverId);
    setEnableAdBlock(getServerDefaultAdBlock(serverId));
    setIframeLoaded(false);
  };

  // Fetch full details and recommendations.
  useEffect(() => {
    const controller = new AbortController();
    setDetailsLoading(true);
    setDetailsError(null);
    setRecsLoading(true);

    fetchMediaDetails(item.id, item.media_type, controller.signal)
      .then((data) => {
        setDetails(data);
        if (data.media_type === 'tv' && data.seasons.length > 0) {
          const hasRequestedSeason = data.seasons.some(
            (s) => s.season_number === Math.max(1, initialSeason),
          );
          if (!hasRequestedSeason) {
            setSelectedSeason(data.seasons[0].season_number);
            setSelectedEpisode(1);
          }
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setDetailsError('Unable to load full details right now.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailsLoading(false);
      });

    fetchRecommendations(item.id, item.media_type, controller.signal)
      .then((list) => {
        setRecommendations(list);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRecommendations([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setRecsLoading(false);
      });

    return () => controller.abort();
  }, [item.id, item.media_type, initialSeason]);

  // Fetch episodes for the selected TV season.
  useEffect(() => {
    if (!isTv) return;

    const controller = new AbortController();
    setEpisodesLoading(true);
    setEpisodesError(null);
    setStillErrors(new Set());

    fetchSeasonEpisodes(item.id, selectedSeason, controller.signal)
      .then((seasonData) => {
        setEpisodes(seasonData.episodes);
        if (
          seasonData.episodes.length > 0 &&
          !seasonData.episodes.some((ep) => ep.episode_number === selectedEpisode)
        ) {
          setSelectedEpisode(seasonData.episodes[0].episode_number);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setEpisodes([]);
        setEpisodesError('Could not load episodes for this season.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setEpisodesLoading(false);
      });

    return () => controller.abort();
  }, [isTv, item.id, selectedSeason]);

  // Track continue-watching history whenever title/season/episode changes.
  useEffect(() => {
    if (isTv) {
      onPlaybackChange?.(item, selectedSeason, selectedEpisode);
    } else {
      onPlaybackChange?.(item);
    }
  }, [item.id, item.media_type, isTv, selectedSeason, selectedEpisode]);

  const embedUrl = useMemo(
    () =>
      getStreamEmbedUrl(
        activeServer,
        item.id,
        item.media_type,
        selectedSeason,
        selectedEpisode,
      ),
    [activeServer, item.id, item.media_type, selectedSeason, selectedEpisode],
  );

  // Reset iframe loading state whenever the embed URL or sandbox setting changes.
  useEffect(() => {
    setIframeLoaded(false);
  }, [embedUrl, reloadNonce, enableAdBlock]);

  const displayTitle = details?.title || item.title;
  const displayOverview = details?.overview || item.overview;
  const displayDate = details?.release_date || item.release_date;
  const displayRating = details?.vote_average ?? item.vote_average;
  const displayBackdrop = getBackdropUrl(
    details?.backdrop_path || item.backdrop_path,
    'w1280',
  );
  const genresText =
    details && details.genres.length > 0
      ? details.genres.map((g) => g.name).join(', ')
      : '';

  const currentEpisodeIndex = episodes.findIndex(
    (ep) => ep.episode_number === selectedEpisode,
  );
  const currentEpisode =
    currentEpisodeIndex >= 0 ? episodes[currentEpisodeIndex] : undefined;
  const hasPrevEpisode = currentEpisodeIndex > 0;
  const hasNextEpisode =
    currentEpisodeIndex >= 0 && currentEpisodeIndex < episodes.length - 1;

  const seasonsList = useMemo(() => {
    if (details?.seasons && details.seasons.length > 0) {
      return details.seasons;
    }
    return [
      {
        id: selectedSeason,
        season_number: selectedSeason,
        name: `Season ${selectedSeason}`,
        episode_count: episodes.length,
        air_date: null,
        poster_path: null,
        overview: '',
      },
    ];
  }, [details?.seasons, selectedSeason, episodes.length]);

  const handleSeasonChange = (seasonNum: number) => {
    setSelectedSeason(seasonNum);
    setSelectedEpisode(1);
  };

  const handleEpisodeSelect = (episodeNum: number) => {
    setSelectedEpisode(episodeNum);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="min-h-screen w-full bg-[#0A0A0A] pt-14 sm:pt-16 pb-16">
      {/* Top Player Navigation Strip */}
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-md pr-3 text-sm font-medium text-neutral-300 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </button>

        {isTv && (
          <div className="truncate text-right text-xs font-medium text-neutral-400 tabular-nums sm:text-sm">
            Season {selectedSeason} · Episode {selectedEpisode}
          </div>
        )}
      </div>

      {/* Responsive Video Player (extra vertical room on mobile portrait for embed menus) */}
      <section aria-label="Video player" className="mx-auto w-full max-w-6xl sm:px-6 lg:px-8">
        <div
          ref={playerContainerRef}
          className={`relative w-full overflow-hidden bg-black sm:aspect-video sm:h-auto sm:min-h-0 sm:max-h-none sm:rounded-xl sm:border sm:border-white/10 ${
            isTallMobile ? 'h-[46vh] min-h-[340px] max-h-[440px]' : 'aspect-video'
          }`}
        >
          {!iframeLoaded && (
            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0F0F0F]">
              {displayBackdrop && (
                <img
                  src={displayBackdrop}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover opacity-25"
                />
              )}
              <div className="relative z-10 flex flex-col items-center gap-3">
                <Loader2
                  className="h-8 w-8 animate-spin text-[#E50914]"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-neutral-200">
                  Loading player...
                </span>
              </div>
            </div>
          )}

          <iframe
            key={`${embedUrl}-${reloadNonce}-${enableAdBlock ? 'sb' : 'open'}`}
            src={embedUrl}
            title={
              isTv
                ? `${displayTitle} Season ${selectedSeason} Episode ${selectedEpisode}`
                : displayTitle
            }
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            frameBorder={0}
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox={
              enableAdBlock
                ? 'allow-scripts allow-same-origin allow-forms allow-presentation'
                : undefined
            }
            onLoad={() => setIframeLoaded(true)}
            className="relative z-20 h-full w-full border-0"
          />
        </div>

        {/* Audio Track Helper Bar */}
        <div className="mx-4 mt-3 flex flex-col gap-2.5 rounded-lg border border-white/10 bg-[#141414] px-3.5 py-2.5 text-xs text-neutral-300 sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:text-sm">
          <div className="flex items-start gap-2.5 sm:items-center">
            <Headphones
              className="mt-0.5 h-4 w-4 shrink-0 text-[#E50914] sm:mt-0"
              aria-hidden="true"
            />
            <p className="leading-snug">
              <span className="font-semibold text-white">
                Change Audio (Hindi/English):
              </span>{' '}
              Tap Settings (⚙️) or Audio inside the player. If menus overlap on
              2Embed, use Tall View, Full Screen, or switch to Server 2 (VidLink).
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => setIsTallMobile((prev) => !prev)}
              aria-pressed={isTallMobile}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:bg-white/10 hover:text-white sm:hidden"
            >
              {isTallMobile ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  16:9 View
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Tall View
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleEnterFullscreen}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Full Screen
            </button>
          </div>
        </div>

        {/* Server Switcher Bar */}
        <div
          className="mx-4 mt-3 flex flex-col gap-3 rounded-lg border border-white/10 bg-[#141414] p-3 sm:mx-0 sm:px-4 sm:py-3.5"
          role="group"
          aria-label="Select streaming server"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="shrink-0 text-xs font-medium text-neutral-400 sm:text-sm">
              Servers
            </span>

            {/* Smart Sandbox Ad-Block Shield Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={enableAdBlock}
              onClick={() => setEnableAdBlock((prev) => !prev)}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                enableAdBlock
                  ? 'border-[#E50914]/50 bg-[#E50914]/15 text-white'
                  : 'border-white/15 bg-white/5 text-neutral-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {enableAdBlock ? (
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[#E50914]"
                  aria-hidden="true"
                />
              ) : (
                <ShieldOff
                  className="h-4 w-4 shrink-0 text-neutral-400"
                  aria-hidden="true"
                />
              )}
              <span>Ad-Block Shield</span>
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  enableAdBlock ? 'bg-[#E50914]' : 'bg-neutral-700'
                }`}
                aria-hidden="true"
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                    enableAdBlock ? 'translate-x-[18px]' : 'translate-x-1'
                  }`}
                />
              </span>
              <span
                className={`min-w-[26px] text-left text-[11px] font-semibold tabular-nums ${
                  enableAdBlock ? 'text-white' : 'text-neutral-400'
                }`}
              >
                {enableAdBlock ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {STREAM_SERVERS.map((server) => {
              const isActive = activeServer === server.id;
              return (
                <button
                  key={server.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleServerChange(server.id)}
                  className={`flex min-h-[44px] flex-col items-start justify-center rounded-md px-3.5 py-2 text-left transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#E50914] text-white'
                      : 'bg-white/5 text-neutral-200 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <span className="text-xs font-semibold leading-tight sm:text-sm">
                    {server.label}
                  </span>
                  <span
                    className={`mt-0.5 text-[11px] leading-tight sm:text-xs ${
                      isActive ? 'text-white/90' : 'text-neutral-400'
                    }`}
                  >
                    {server.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quiet Player Action Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-0">
          <div className="flex items-center gap-2">
            {isTv && (
              <>
                <button
                  type="button"
                  disabled={!hasPrevEpisode}
                  onClick={() =>
                    hasPrevEpisode &&
                    handleEpisodeSelect(episodes[currentEpisodeIndex - 1].episode_number)
                  }
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[#141414] px-3.5 py-2 text-xs font-medium text-neutral-200 transition-colors hover:bg-[#1E1E1E] hover:text-white disabled:pointer-events-none disabled:opacity-35 sm:text-sm"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={!hasNextEpisode}
                  onClick={() =>
                    hasNextEpisode &&
                    handleEpisodeSelect(episodes[currentEpisodeIndex + 1].episode_number)
                  }
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[#141414] px-3.5 py-2 text-xs font-medium text-neutral-200 transition-colors hover:bg-[#1E1E1E] hover:text-white disabled:pointer-events-none disabled:opacity-35 sm:text-sm"
                >
                  Next Episode
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium text-neutral-400 transition-colors hover:bg-white/5 hover:text-white sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reload Player
          </button>
        </div>
      </section>

      {/* Title, Metadata & Description */}
      <section className="mx-auto mt-6 max-w-6xl px-4 sm:mt-8 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h1
            className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {displayTitle}
          </h1>

          {isTv && currentEpisode && (
            <p className="mt-1.5 text-sm font-medium text-[#E50914] tabular-nums sm:text-base">
              Now playing: S{selectedSeason} E{currentEpisode.episode_number} — {currentEpisode.name}
            </p>
          )}

          {/* Unboxed metadata row (zero pills) */}
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-neutral-300 tabular-nums">
            <span>{isTv ? 'TV Series' : 'Movie'}</span>
            <span aria-hidden="true" className="text-neutral-600">
              ·
            </span>
            <span>{formatFullDate(displayDate)}</span>
            <span aria-hidden="true" className="text-neutral-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-white">
              <Star
                className="h-3.5 w-3.5 fill-[#E50914] text-[#E50914]"
                aria-hidden="true"
              />
              {formatRating(displayRating)} / 10
            </span>
            {details?.runtime ? (
              <>
                <span aria-hidden="true" className="text-neutral-600">
                  ·
                </span>
                <span>{formatRuntime(details.runtime)}</span>
              </>
            ) : null}
            {isTv && details && details.number_of_seasons > 0 && (
              <>
                <span aria-hidden="true" className="text-neutral-600">
                  ·
                </span>
                <span>
                  {details.number_of_seasons}{' '}
                  {details.number_of_seasons === 1 ? 'Season' : 'Seasons'}
                </span>
              </>
            )}
          </div>

          {genresText && (
            <p className="mt-2 text-sm text-neutral-400">
              <span className="text-neutral-500">Genres:</span> {genresText}
            </p>
          )}

          {details?.tagline && (
            <p className="mt-4 text-sm italic text-neutral-400">
              &ldquo;{details.tagline}&rdquo;
            </p>
          )}

          <p className="mt-4 text-[15px] leading-relaxed text-neutral-200 sm:text-base">
            {detailsLoading && !displayOverview
              ? 'Loading synopsis...'
              : displayOverview || 'No description available for this title.'}
          </p>

          {detailsError && (
            <p className="mt-3 text-sm text-amber-400">{detailsError}</p>
          )}
        </div>
      </section>

      {/* TV Show Season & Episode Selector */}
      {isTv && (
        <section
          aria-label="Seasons and episodes"
          className="mx-auto mt-10 max-w-6xl border-t border-white/10 px-4 pt-8 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                Episodes
              </h2>
              {episodes.length > 0 && !episodesLoading && (
                <p className="mt-0.5 text-sm text-neutral-400 tabular-nums">
                  {episodes.length} {episodes.length === 1 ? 'episode' : 'episodes'} in Season{' '}
                  {selectedSeason}
                </p>
              )}
            </div>

            <div className="relative w-full sm:w-56">
              <label htmlFor="season-select" className="sr-only">
                Select season
              </label>
              <select
                id="season-select"
                value={selectedSeason}
                onChange={(e) => handleSeasonChange(Number(e.target.value))}
                disabled={detailsLoading && !details}
                className="min-h-[44px] w-full appearance-none rounded-md border border-white/15 bg-[#141414] py-2.5 pl-4 pr-10 text-sm font-medium text-white transition-colors hover:border-white/30 focus:border-[#E50914] focus:outline-none disabled:opacity-50"
              >
                {seasonsList.map((season) => (
                  <option
                    key={season.season_number}
                    value={season.season_number}
                    className="bg-[#141414] text-white"
                  >
                    {season.name || `Season ${season.season_number}`}
                    {season.episode_count > 0
                      ? ` (${season.episode_count} ep)`
                      : ''}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
            </div>
          </div>

          {episodesError ? (
            <div className="mt-6 rounded-lg bg-[#141414] p-6 text-center">
              <p className="text-sm text-neutral-300">{episodesError}</p>
            </div>
          ) : episodesLoading ? (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="overflow-hidden rounded-lg bg-[#141414]">
                  <div className="aspect-video w-full animate-pulse bg-[#1E1E1E]" />
                  <div className="space-y-2 p-3.5">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-[#1F1F1F]" />
                    <div className="h-3 w-full animate-pulse rounded bg-[#1A1A1A]" />
                  </div>
                </div>
              ))}
            </div>
          ) : episodes.length === 0 ? (
            <div className="mt-6 rounded-lg bg-[#141414] p-6 text-center">
              <p className="text-sm text-neutral-400">
                No episodes listed for this season yet.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {episodes.map((ep) => {
                const isActive = ep.episode_number === selectedEpisode;
                const stillUrl = getStillUrl(ep.still_path, 'w500');
                const hasError = stillErrors.has(ep.id);

                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => handleEpisodeSelect(ep.episode_number)}
                    className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                      isActive
                        ? 'border-[#E50914] bg-[#191213]'
                        : 'border-white/10 bg-[#141414] hover:border-white/25 hover:bg-[#191919]'
                    }`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#1A1A1A]">
                      {stillUrl && !hasError ? (
                        <img
                          src={stillUrl}
                          alt={`Episode ${ep.episode_number}: ${ep.name}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setStillErrors((prev) => {
                              const next = new Set(prev);
                              next.add(ep.id);
                              return next;
                            })
                          }
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1F1F1F] to-[#111111]">
                          <Film
                            className="h-7 w-7 text-neutral-600"
                            aria-hidden="true"
                          />
                        </div>
                      )}

                      <div
                        className={`absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity ${
                          isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                        aria-hidden="true"
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E50914] text-white">
                          <Play className="ml-0.5 h-4 w-4 fill-current" />
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 text-sm font-semibold text-white">
                          <span className="mr-1.5 text-neutral-400 tabular-nums">
                            {ep.episode_number}.
                          </span>
                          {ep.name}
                        </h3>
                        {isActive && (
                          <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#E50914]">
                            Playing
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex items-center gap-2 text-xs text-neutral-400 tabular-nums">
                        {ep.runtime ? <span>{formatRuntime(ep.runtime)}</span> : null}
                        {ep.runtime && ep.air_date && (
                          <span aria-hidden="true">·</span>
                        )}
                        {ep.air_date && <span>{formatFullDate(ep.air_date)}</span>}
                      </div>

                      {ep.overview && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-400">
                          {ep.overview}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Back to Home Button below Details */}
      <div className="mx-auto mt-10 max-w-6xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md bg-white/10 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </button>
      </div>

      {/* Recommendations Carousel */}
      {(recsLoading || recommendations.length > 0) && (
        <div className="mt-10 border-t border-white/10 pt-4">
          <MediaCarousel
            title="More Like This"
            items={recommendations}
            loading={recsLoading}
            onSelect={(selected) => onSelectMedia(selected)}
          />
        </div>
      )}
    </main>
  );
}
