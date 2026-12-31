interface FooterProps {
  onGoHome: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function Footer({ onGoHome, onNavigateSection }: FooterProps) {
  return (
    <footer className="mt-12 border-t border-white/10 bg-[#0A0A0A] pb-24 md:pb-10">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
        <div>
          <button
            type="button"
            onClick={onGoHome}
            className="text-xl font-bold tracking-tight text-[#E50914]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            CineStream
          </button>
          <p className="mt-1 text-xs text-neutral-500">
            Movie and series metadata provided by TMDB.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-6 text-sm text-neutral-400"
        >
          <button
            type="button"
            onClick={onGoHome}
            className="whitespace-nowrap transition-colors hover:text-white"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('section-popular-movies')}
            className="whitespace-nowrap transition-colors hover:text-white"
          >
            Popular Movies
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('section-top-rated')}
            className="whitespace-nowrap transition-colors hover:text-white"
          >
            Top Rated
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('section-popular-tv')}
            className="whitespace-nowrap transition-colors hover:text-white"
          >
            Popular TV Shows
          </button>
        </nav>
      </div>
    </footer>
  );
}
