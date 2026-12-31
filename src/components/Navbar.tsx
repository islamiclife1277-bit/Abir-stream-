import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface NavbarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onGoHome: () => void;
  onNavigateSection: (sectionId: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  mobileSearchOpen: boolean;
  onMobileSearchOpenChange: (open: boolean) => void;
  isScrolled: boolean;
  hideNavLinks?: boolean;
}

export function Navbar({
  query,
  onQueryChange,
  onGoHome,
  onNavigateSection,
  searchInputRef,
  mobileSearchOpen,
  onMobileSearchOpenChange,
  isScrolled,
  hideNavLinks = false,
}: NavbarProps) {
  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = searchInputRef ?? internalInputRef;
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (mobileSearchOpen) {
      const frame = window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [mobileSearchOpen, inputRef]);

  const handleClear = () => {
    onQueryChange('');
    inputRef.current?.focus();
  };

  const handleCloseMobileSearch = () => {
    onQueryChange('');
    onMobileSearchOpenChange(false);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 pt-safe transition-colors duration-200 ${
        isScrolled || mobileSearchOpen || query.trim().length > 0
          ? 'bg-[#0A0A0A]/95 backdrop-blur-md border-b border-white/10'
          : 'bg-gradient-to-b from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6 lg:px-10">
        {mobileSearchOpen ? (
          <div className="flex w-full items-center gap-2 sm:hidden">
            <div className="relative flex flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-neutral-400"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Search movies or TV shows..."
                aria-label="Search movies and TV shows"
                className="h-10 w-full rounded-md bg-white/10 pl-9 pr-9 text-sm text-white placeholder:text-neutral-400 focus:bg-white/15 focus:outline-none focus:ring-1 focus:ring-[#E50914]"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear search"
                  className="absolute right-1 flex h-9 w-9 items-center justify-center rounded-md text-neutral-400 transition-colors hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleCloseMobileSearch}
              className="min-h-[44px] shrink-0 whitespace-nowrap px-2 text-sm font-medium text-neutral-300 transition-colors hover:text-white"
            >
              Cancel
            </button>
          </div>
        ) : null}

        <div
          className={`flex items-center gap-8 ${mobileSearchOpen ? 'hidden sm:flex' : 'flex'}`}
        >
          <button
            type="button"
            onClick={onGoHome}
            className="font-display shrink-0 whitespace-nowrap text-2xl font-bold tracking-tight text-[#E50914] transition-opacity hover:opacity-90 sm:text-[28px] min-h-[44px] flex items-center"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            CineStream
          </button>

          {!hideNavLinks && (
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-6 text-sm font-medium text-neutral-300 md:flex"
            >
              <button
                type="button"
                onClick={onGoHome}
                className="shrink-0 whitespace-nowrap py-2 transition-colors hover:text-white"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('section-popular-movies')}
                className="shrink-0 whitespace-nowrap py-2 transition-colors hover:text-white"
              >
                Movies
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('section-popular-tv')}
                className="shrink-0 whitespace-nowrap py-2 transition-colors hover:text-white"
              >
                TV Shows
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('section-top-rated')}
                className="shrink-0 whitespace-nowrap py-2 transition-colors hover:text-white"
              >
                Top Rated
              </button>
            </nav>
          )}
        </div>

        <div
          className={`items-center gap-3 shrink-0 ${mobileSearchOpen ? 'hidden sm:flex' : 'flex'}`}
        >
          <div
            className={`hidden sm:flex items-center relative rounded-md border transition-colors duration-200 ${
              focused || query.length > 0
                ? 'border-white/30 bg-[#141414]/95'
                : 'border-white/15 bg-black/55 hover:border-white/25'
            }`}
          >
            <Search
              className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-neutral-400"
              aria-hidden="true"
            />
            <input
              ref={mobileSearchOpen ? undefined : inputRef}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Search titles..."
              aria-label="Search movies and TV shows"
              className="h-10 w-52 bg-transparent px-2.5 text-sm text-white placeholder:text-neutral-400 focus:outline-none md:w-64 lg:w-72"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search"
                className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded text-neutral-400 transition-colors hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onMobileSearchOpenChange(true)}
            aria-label="Open search"
            className="flex h-11 w-11 items-center justify-center rounded-md text-neutral-200 transition-colors hover:bg-white/10 hover:text-white sm:hidden"
          >
            <Search className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
