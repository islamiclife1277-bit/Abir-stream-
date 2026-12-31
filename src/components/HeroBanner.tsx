import { Film, Info, Play, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatRating,
  formatYear,
  getBackdropUrl,
} from '../services/tmdb';
import type { MediaItem } from '../types/media';

interface HeroBannerProps {
  items: MediaItem[];
  loading: boolean;
  onWatchNow: (item: MediaItem) => void;
}

export function HeroBanner({ items, loading, onWatchNow }: HeroBannerProps) {
  const featured = items.slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imgErrorIds, setImgErrorIds] = useState<Set<number>>(new Set());

  const safeIndex = activeIndex < featured.length ? activeIndex : 0;
  const activeItem = featured[safeIndex];

  useEffect(() => {
    if (featured.length <= 1 || paused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featured.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [featured.length, paused]);

  if (loading) {
    return (
      <section
        aria-label="Featured title"
        className="relative flex min-h-[68vh] w-full items-end bg-[#0F0F0F] sm:min-h-[76vh] lg:min-h-[82vh]"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 pb-12 sm:px-6 sm:pb-16 lg:px-10">
          <div className="max-w-2xl space-y-4">
            <div className="h-4 w-44 animate-pulse rounded bg-[#1F1F1F]" />
            <div className="h-12 w-4/5 animate-pulse rounded bg-[#222222] sm:h-16" />
            <div className="h-4 w-full animate-pulse rounded bg-[#1B1B1B]" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-[#1B1B1B]" />
            <div className="pt-2 flex gap-3">
              <div className="h-12 w-36 animate-pulse rounded-md bg-[#2A2A2A]" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!activeItem) return null;

  const backdropUrl = getBackdropUrl(activeItem.backdrop_path, 'w1280');
  const hasBackdropError = imgErrorIds.has(activeItem.id);
  const year = formatYear(activeItem.release_date);
  const rating = formatRating(activeItem.vote_average);
  const typeLabel = activeItem.media_type === 'tv' ? 'Trending Series' : 'Trending Movie';

  return (
    <section
      aria-label="Featured title"
      className="relative flex min-h-[66vh] w-full items-end overflow-hidden bg-[#0A0A0A] pt-20 sm:min-h-[76vh] lg:min-h-[82vh]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="absolute inset-0">
        {backdropUrl && !hasBackdropError ? (
          <img
            key={activeItem.id}
            src={backdropUrl}
            alt={`${activeItem.title} backdrop`}
            referrerPolicy="no-referrer"
            onError={() =>
              setImgErrorIds((prev) => {
                const next = new Set(prev);
                next.add(activeItem.id);
                return next;
              })
            }
            className="h-full w-full object-cover object-center transition-opacity duration-500"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1C1010] via-[#121212] to-[#0A0A0A]">
            <Film className="h-20 w-20 text-neutral-800" aria-hidden="true" />
          </div>
        )}

        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/55 to-[#0A0A0A]/25"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-transparent"
          aria-hidden="true"
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pb-10 sm:px-6 sm:pb-14 lg:px-10 lg:pb-16">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-300 tabular-nums sm:text-sm">
            <span className="text-[#F5F5F5]">{typeLabel}</span>
            {year && (
              <>
                <span aria-hidden="true" className="text-neutral-500">
                  ·
                </span>
                <span>{year}</span>
              </>
            )}
            <span aria-hidden="true" className="text-neutral-500">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-[#F5F5F5]">
              <Star
                className="h-3.5 w-3.5 fill-[#E50914] text-[#E50914]"
                aria-hidden="true"
              />
              {rating} / 10
            </span>
          </div>

          <h1
            className="mt-2.5 text-balance text-4xl font-bold leading-[1.03] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {activeItem.title}
          </h1>

          {activeItem.overview && (
            <p className="mt-3.5 line-clamp-3 max-w-xl text-sm leading-relaxed text-neutral-200 sm:text-base">
              {activeItem.overview}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onWatchNow(activeItem)}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#E50914] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#F6121D] active:scale-[0.98] sm:px-7 sm:text-[15px]"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Watch Now
            </button>
            <button
              type="button"
              onClick={() => onWatchNow(activeItem)}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-white/15 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/25 active:scale-[0.98]"
            >
              <Info className="h-4 w-4" aria-hidden="true" />
              Details
            </button>
          </div>
        </div>

        {featured.length > 1 && (
          <div
            className="mt-7 flex items-center gap-2"
            role="tablist"
            aria-label="Featured titles"
          >
            {featured.map((item, index) => {
              const isActive = index === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show ${item.title}`}
                  onClick={() => setActiveIndex(index)}
                  className="group flex h-6 items-center py-2"
                >
                  <span
                    className={`block h-1 rounded-full transition-all duration-200 ${
                      isActive
                        ? 'w-8 bg-[#E50914]'
                        : 'w-4 bg-white/35 group-hover:bg-white/65'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
