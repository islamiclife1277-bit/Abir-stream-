import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ContinueWatchingItem, MediaItem } from '../types/media';
import { MediaCard, MediaCardSkeleton } from './MediaCard';

interface MediaCarouselProps {
  id?: string;
  title: string;
  items: MediaItem[];
  loading?: boolean;
  onSelect: (item: MediaItem, season?: number, episode?: number) => void;
  getSubtitle?: (item: MediaItem) => string | undefined;
  isContinueWatching?: boolean;
}

export function MediaCarousel({
  id,
  title,
  items,
  loading = false,
  onSelect,
  getSubtitle,
  isContinueWatching = false,
}: MediaCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollerRef.current;
    if (!el) return;

    const handleResize = () => updateScrollState();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [items.length, loading, updateScrollState]);

  const scrollByDirection = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.78, 280);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  if (!loading && items.length === 0) return null;

  return (
    <section
      id={id}
      className="group/row relative scroll-mt-20 py-5 sm:py-6"
      aria-label={title}
    >
      <div className="mx-auto flex max-w-[1440px] items-baseline justify-between px-4 sm:px-6 lg:px-10">
        <h2 className="text-lg font-semibold tracking-tight text-[#F5F5F5] sm:text-xl md:text-[22px]">
          {title}
        </h2>
        {!loading && items.length > 0 && (
          <div className="hidden items-center gap-1 sm:flex">
            <button
              type="button"
              onClick={() => scrollByDirection('left')}
              disabled={!canScrollLeft}
              aria-label={`Scroll ${title} left`}
              className="flex h-9 w-9 items-center justify-center rounded-md text-neutral-300 transition-colors hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-25"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollByDirection('right')}
              disabled={!canScrollRight}
              aria-label={`Scroll ${title} right`}
              className="flex h-9 w-9 items-center justify-center rounded-md text-neutral-300 transition-colors hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-25"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      <div className="relative mx-auto mt-3.5 max-w-[1440px]">
        <div
          ref={scrollerRef}
          onScroll={updateScrollState}
          className="scrollbar-hide flex gap-3 overflow-x-auto px-4 pb-2 scroll-pl-4 snap-x snap-proximity sm:gap-4 sm:px-6 sm:scroll-pl-6 lg:gap-5 lg:px-10 lg:scroll-pl-10"
        >
          {loading
            ? Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="snap-start">
                  <MediaCardSkeleton />
                </div>
              ))
            : items.map((item) => {
                const cw = isContinueWatching
                  ? (item as ContinueWatchingItem)
                  : undefined;
                return (
                  <div
                    key={`${item.media_type}-${item.id}`}
                    className="snap-start"
                  >
                    <MediaCard
                      item={item}
                      onSelect={onSelect}
                      season={cw?.season}
                      episode={cw?.episode}
                      subtitleOverride={getSubtitle?.(item)}
                    />
                  </div>
                );
              })}
        </div>
      </div>
    </section>
  );
}
