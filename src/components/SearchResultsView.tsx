import { ArrowLeft, SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MediaItem } from '../types/media';
import { MediaCard, MediaCardSkeleton } from './MediaCard';

type SearchFilter = 'all' | 'movie' | 'tv';

interface SearchResultsViewProps {
  query: string;
  results: MediaItem[];
  loading: boolean;
  error: string | null;
  onSelect: (item: MediaItem) => void;
  onClearSearch: () => void;
  onRetry: () => void;
}

export function SearchResultsView({
  query,
  results,
  loading,
  error,
  onSelect,
  onClearSearch,
  onRetry,
}: SearchResultsViewProps) {
  const [filter, setFilter] = useState<SearchFilter>('all');

  const counts = useMemo(() => {
    let movie = 0;
    let tv = 0;
    for (const item of results) {
      if (item.media_type === 'movie') movie += 1;
      else if (item.media_type === 'tv') tv += 1;
    }
    return { all: results.length, movie, tv };
  }, [results]);

  const filtered = useMemo(() => {
    if (filter === 'all') return results;
    return results.filter((item) => item.media_type === filter);
  }, [results, filter]);

  const filterButtons: { id: SearchFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'movie', label: 'Movies', count: counts.movie },
    { id: 'tv', label: 'TV Shows', count: counts.tv },
  ];

  return (
    <main className="mx-auto min-h-[75vh] w-full max-w-[1440px] px-4 pb-24 pt-20 sm:px-6 sm:pt-24 md:pb-12 lg:px-10">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onClearSearch}
            className="mb-3 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-neutral-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Results for <span className="text-[#E50914]">&ldquo;{query.trim()}&rdquo;</span>
          </h1>
          {!loading && !error && (
            <p className="mt-1 text-sm text-neutral-400 tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'title' : 'titles'} found
            </p>
          )}
        </div>

        {!loading && !error && results.length > 0 && (
          <div
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#141414] p-1 self-start sm:self-auto"
            role="tablist"
            aria-label="Filter search results"
          >
            {filterButtons.map((btn) => {
              const active = filter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(btn.id)}
                  className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors tabular-nums sm:text-sm ${
                    active
                      ? 'bg-[#E50914] text-white'
                      : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {btn.label} ({btn.count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-base font-medium text-white">
            Could not load search results
          </p>
          <p className="mt-1.5 max-w-md text-sm text-neutral-400">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 min-h-[44px] rounded-md bg-[#E50914] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F6121D]"
          >
            Try Again
          </button>
        </div>
      ) : loading ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, index) => (
            <MediaCardSkeleton key={index} fluid />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <SearchX className="h-12 w-12 text-neutral-600" aria-hidden="true" />
          <p className="mt-4 text-lg font-semibold text-white">
            No matching titles found
          </p>
          <p className="mt-1.5 max-w-md text-sm text-neutral-400">
            {filter !== 'all'
              ? 'Try switching the filter to All or search for a different title.'
              : 'Try checking the spelling or searching for another movie or TV series.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {filter !== 'all' && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="min-h-[44px] rounded-md bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/20"
              >
                Show All Results
              </button>
            )}
            <button
              type="button"
              onClick={onClearSearch}
              className="min-h-[44px] rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F6121D]"
            >
              Back to Home
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filtered.map((item) => (
            <MediaCard
              key={`${item.media_type}-${item.id}`}
              item={item}
              onSelect={(selected) => onSelect(selected)}
              fluid
            />
          ))}
        </div>
      )}
    </main>
  );
}
