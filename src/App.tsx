import { useCallback, useEffect, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { HeroBanner } from './components/HeroBanner';
import { MediaCarousel } from './components/MediaCarousel';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Navbar } from './components/Navbar';
import { PlayerView } from './components/PlayerView';
import { SearchResultsView } from './components/SearchResultsView';
import {
  fetchPopularMovies,
  fetchPopularTv,
  fetchTopRatedMovies,
  fetchTrending,
  searchMulti,
} from './services/tmdb';
import {
  loadContinueWatching,
  saveContinueWatching,
} from './services/watchHistory';
import type { ContinueWatchingItem, MediaItem } from './types/media';

interface ActivePlayerState {
  item: MediaItem;
  season?: number;
  episode?: number;
}

export default function App() {
  const [trending, setTrending] = useState<MediaItem[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<MediaItem[]>([]);
  const [popularMovies, setPopularMovies] = useState<MediaItem[]>([]);
  const [topRatedMovies, setTopRatedMovies] = useState<MediaItem[]>([]);
  const [popularTv, setPopularTv] = useState<MediaItem[]>([]);
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState<string | null>(null);

  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>(
    () => loadContinueWatching(),
  );

  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchRetryNonce, setSearchRetryNonce] = useState(0);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const [activePlayer, setActivePlayer] = useState<ActivePlayerState | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<
    'home' | 'movies' | 'tv' | 'search'
  >('home');

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const loadHomeCatalog = useCallback(async () => {
    setHomeLoading(true);
    setHomeError(null);

    const results = await Promise.allSettled([
      fetchTrending('movie'),
      fetchTrending('all'),
      fetchPopularMovies(),
      fetchTopRatedMovies(),
      fetchPopularTv(),
    ]);

    const [tMovies, tAll, pMovies, trMovies, pTv] = results;

    if (tMovies.status === 'fulfilled') setTrendingMovies(tMovies.value);
    if (tAll.status === 'fulfilled') setTrending(tAll.value);
    if (pMovies.status === 'fulfilled') setPopularMovies(pMovies.value);
    if (trMovies.status === 'fulfilled') setTopRatedMovies(trMovies.value);
    if (pTv.status === 'fulfilled') setPopularTv(pTv.value);

    const allFailed = results.every((r) => r.status === 'rejected');
    if (allFailed) {
      setHomeError(
        'Could not connect to TMDB. Please check your internet connection and try again.',
      );
    }

    setHomeLoading(false);
  }, []);

  useEffect(() => {
    void loadHomeCatalog();
  }, [loadHomeCatalog]);

  // Track page scroll for translucent navbar transition.
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close player cleanly with hardware/browser Back button (important for Android WebView).
  useEffect(() => {
    const handlePopState = () => {
      if (activePlayer) {
        setActivePlayer(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activePlayer]);

  // Escape key closes player when viewing a title.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && activePlayer) {
        setActivePlayer(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePlayer]);

  // Debounced live multi-search against TMDB.
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    setSearchLoading(true);
    setSearchError(null);

    const timer = window.setTimeout(() => {
      searchMulti(trimmed, controller.signal)
        .then((items) => {
          setSearchResults(items);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setSearchError('Something went wrong while searching. Please try again.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearchLoading(false);
        });
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchRetryNonce]);

  const handleSelectMedia = useCallback(
    (item: MediaItem, season?: number, episode?: number) => {
      setMobileSearchOpen(false);
      if (!activePlayer) {
        try {
          window.history.pushState({ view: 'player', id: item.id }, '');
        } catch {
          // Ignore history pushState restrictions in sandboxed iframes.
        }
      }
      setActivePlayer({
        item,
        season: item.media_type === 'tv' ? season ?? 1 : undefined,
        episode: item.media_type === 'tv' ? episode ?? 1 : undefined,
      });
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activePlayer],
  );

  const handlePlaybackChange = useCallback(
    (item: MediaItem, season?: number, episode?: number) => {
      const updated = saveContinueWatching(item, season, episode);
      setContinueWatching(updated);
    },
    [],
  );

  const handleBackToHome = useCallback(() => {
    setActivePlayer(null);
    setQuery('');
    setMobileSearchOpen(false);
    setActiveMobileTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBackFromPlayer = useCallback(() => {
    setActivePlayer(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value);
    if (value.trim().length > 0) {
      setActivePlayer(null);
      setActiveMobileTab('search');
    } else {
      setActiveMobileTab('home');
    }
  }, []);

  const handleNavigateSection = useCallback((sectionId: string) => {
    setActivePlayer(null);
    setQuery('');
    setMobileSearchOpen(false);
    if (sectionId === 'section-popular-movies') setActiveMobileTab('movies');
    else if (sectionId === 'section-popular-tv') setActiveMobileTab('tv');
    else setActiveMobileTab('home');

    window.setTimeout(() => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  }, []);

  const handleOpenMobileSearch = useCallback(() => {
    setActivePlayer(null);
    setMobileSearchOpen(true);
    setActiveMobileTab('search');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const isSearching = query.trim().length > 0 && !activePlayer;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#0A0A0A] text-[#F5F5F5]">
      <Navbar
        query={query}
        onQueryChange={handleQueryChange}
        onGoHome={handleBackToHome}
        onNavigateSection={handleNavigateSection}
        searchInputRef={searchInputRef}
        mobileSearchOpen={mobileSearchOpen}
        onMobileSearchOpenChange={setMobileSearchOpen}
        isScrolled={isScrolled}
        hideNavLinks={Boolean(activePlayer)}
      />

      {activePlayer ? (
        <PlayerView
          item={activePlayer.item}
          initialSeason={activePlayer.season}
          initialEpisode={activePlayer.episode}
          onBack={handleBackFromPlayer}
          onSelectMedia={handleSelectMedia}
          onPlaybackChange={handlePlaybackChange}
        />
      ) : isSearching ? (
        <SearchResultsView
          query={query}
          results={searchResults}
          loading={searchLoading}
          error={searchError}
          onSelect={(item) => handleSelectMedia(item)}
          onClearSearch={handleBackToHome}
          onRetry={() => setSearchRetryNonce((n) => n + 1)}
        />
      ) : (
        <main className="w-full pb-20 md:pb-8">
          <HeroBanner
            items={trendingMovies.length > 0 ? trendingMovies : trending}
            loading={homeLoading}
            onWatchNow={(item) => handleSelectMedia(item)}
          />

          {homeError && (
            <div className="mx-auto mt-6 max-w-[1440px] px-4 sm:px-6 lg:px-10">
              <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-white/10 bg-[#141414] p-5 sm:flex-row sm:items-center">
                <p className="text-sm text-neutral-200">{homeError}</p>
                <button
                  type="button"
                  onClick={() => void loadHomeCatalog()}
                  className="min-h-[40px] shrink-0 rounded-md bg-[#E50914] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#F6121D]"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          <div className="relative z-10 -mt-4 space-y-1 sm:-mt-6">
            {continueWatching.length > 0 && (
              <MediaCarousel
                title="Continue Watching"
                items={continueWatching}
                isContinueWatching
                onSelect={handleSelectMedia}
                getSubtitle={(entry) => {
                  const cw = entry as ContinueWatchingItem;
                  if (cw.media_type === 'tv') {
                    return `Resume S${cw.season ?? 1} E${cw.episode ?? 1}`;
                  }
                  return 'Resume Movie';
                }}
              />
            )}

            <MediaCarousel
              id="section-trending"
              title="Trending Now"
              items={trending}
              loading={homeLoading}
              onSelect={handleSelectMedia}
            />

            <MediaCarousel
              id="section-popular-movies"
              title="Popular Movies"
              items={popularMovies}
              loading={homeLoading}
              onSelect={handleSelectMedia}
            />

            <MediaCarousel
              id="section-top-rated"
              title="Top Rated Movies"
              items={topRatedMovies}
              loading={homeLoading}
              onSelect={handleSelectMedia}
            />

            <MediaCarousel
              id="section-popular-tv"
              title="Popular TV Shows"
              items={popularTv}
              loading={homeLoading}
              onSelect={handleSelectMedia}
            />
          </div>
        </main>
      )}

      {!activePlayer && (
        <>
          <Footer
            onGoHome={handleBackToHome}
            onNavigateSection={handleNavigateSection}
          />
          <MobileBottomNav
            activeTab={isSearching ? 'search' : activeMobileTab}
            onGoHome={handleBackToHome}
            onGoMovies={() => handleNavigateSection('section-popular-movies')}
            onGoTv={() => handleNavigateSection('section-popular-tv')}
            onOpenSearch={handleOpenMobileSearch}
          />
        </>
      )}
    </div>
  );
}
