import { Clapperboard, Home, Search, Tv } from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: 'home' | 'movies' | 'tv' | 'search';
  onGoHome: () => void;
  onGoMovies: () => void;
  onGoTv: () => void;
  onOpenSearch: () => void;
}

export function MobileBottomNav({
  activeTab,
  onGoHome,
  onGoMovies,
  onGoTv,
  onOpenSearch,
}: MobileBottomNavProps) {
  const tabs = [
    { id: 'home' as const, label: 'Home', icon: Home, onClick: onGoHome },
    { id: 'movies' as const, label: 'Movies', icon: Clapperboard, onClick: onGoMovies },
    { id: 'tv' as const, label: 'TV Shows', icon: Tv, onClick: onGoTv },
    { id: 'search' as const, label: 'Search', icon: Search, onClick: onOpenSearch },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0A0A0A]/95 pb-safe backdrop-blur-md md:hidden"
    >
      <div className="grid h-[60px] grid-cols-4 items-center">
        {tabs.map(({ id, label, icon: Icon, onClick }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={onClick}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#E50914]' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
