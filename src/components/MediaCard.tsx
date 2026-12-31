import { Film, Play, Star } from 'lucide-react';
import { useState } from 'react';
import {
  formatRating,
  formatYear,
  getPosterUrl,
} from '../services/tmdb';
import type { MediaItem } from '../types/media';

interface MediaCardProps {
  item: MediaItem;
  onSelect: (item: MediaItem, season?: number, episode?: number) => void;
  subtitleOverride?: string;
  season?: number;
  episode?: number;
  fluid?: boolean;
}

export function MediaCard({
  item,
  onSelect,
  subtitleOverride,
  season,
  episode,
  fluid = false,
}: MediaCardProps) {
  const [imgError, setImgError] = useState(false);
  const posterUrl = getPosterUrl(item.poster_path, 'w342');
  const year = formatYear(item.release_date);
  const rating = formatRating(item.vote_average);
  const typeLabel = item.media_type === 'tv' ? 'Series' : 'Movie';

  return (
    <button
      type="button"
      onClick={() => onSelect(item, season, episode)}
      className={`group text-left focus-visible:outline-none ${
        fluid ? 'w-full' : 'w-[140px] shrink-0 sm:w-[168px] md:w-[184px] lg:w-[196px]'
      }`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#141414] transition-transform duration-200 ease-out group-hover:scale-[1.03] group-active:scale-[0.98] group-focus-visible:ring-2 group-focus-visible:ring-[#E50914] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#0A0A0A]">
        {posterUrl && !imgError ? (
          <img
            src={posterUrl}
            alt={`${item.title} poster`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1C1C1C] to-[#0F0F0F] p-4 text-center">
            <Film className="h-8 w-8 text-neutral-600" aria-hidden="true" />
            <span className="line-clamp-3 text-xs font-medium text-neutral-400">
              {item.title}
            </span>
          </div>
        )}

        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          aria-hidden="true"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E50914] text-white shadow-lg">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </div>
      </div>

      <div className="mt-2.5 min-w-0 px-0.5">
        <h3 className="truncate text-sm font-medium text-[#F5F5F5] transition-colors group-hover:text-white">
          {item.title}
        </h3>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-400 tabular-nums">
          {subtitleOverride ? (
            <span className="truncate text-neutral-300">{subtitleOverride}</span>
          ) : (
            <>
              {year && <span>{year}</span>}
              {year && <span aria-hidden="true">·</span>}
              <span className="inline-flex items-center gap-0.5">
                <Star
                  className="h-3 w-3 fill-[#E50914] text-[#E50914]"
                  aria-hidden="true"
                />
                {rating}
              </span>
              <span aria-hidden="true">·</span>
              <span>{typeLabel}</span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}

export function MediaCardSkeleton({ fluid = false }: { fluid?: boolean }) {
  return (
    <div
      className={
        fluid ? 'w-full' : 'w-[140px] shrink-0 sm:w-[168px] md:w-[184px] lg:w-[196px]'
      }
      aria-hidden="true"
    >
      <div className="aspect-[2/3] w-full animate-pulse rounded-lg bg-[#1A1A1A]" />
      <div className="mt-2.5 h-4 w-4/5 animate-pulse rounded bg-[#1A1A1A]" />
      <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded bg-[#141414]" />
    </div>
  );
}
