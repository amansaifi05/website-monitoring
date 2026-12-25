import { useState } from 'react';
import { Menu, Moon, Plus, Search, Sun, X, ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useTheme } from '@/context/ThemeContext';

type DashboardTopNavProps = {
  onAddMonitor: () => void;
  liveCount: number;
  onToggleMobileSidebar: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  showSearch?: boolean;
  showAdd?: boolean;
};

export function DashboardTopNav({
  onAddMonitor,
  liveCount,
  onToggleMobileSidebar,
  searchQuery,
  onSearchChange,
  showSearch = true,
  showAdd = true,
}: DashboardTopNavProps) {
  const { theme, toggleTheme } = useTheme();
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  const handleCloseMobileSearch = () => {
    setIsMobileSearchOpen(false);
    onSearchChange('');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/75 px-3 py-2.5 sm:px-6 lg:px-8 backdrop-blur-xl transition-colors duration-300">
      {/* 1. Mobile Search Active State Overlay */}
      {isMobileSearchOpen ? (
        <div className="flex items-center gap-3 w-full h-9 md:hidden">
          <Button
            size="icon"
            variant="ghost"
            type="button"
            onClick={handleCloseMobileSearch}
            className="size-9 shrink-0"
            aria-label="Back to dashboard header"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="search-monitors-mobile"
              name="search"
              type="text"
              placeholder="Search monitors..."
              value={searchQuery}
              aria-label="Search monitors on mobile"
              autoComplete="off"
              autoFocus
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-9 w-full rounded-md border border-border/70 bg-card/60 pl-9 pr-8 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all duration-200"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded focus-visible:outline-none"
                type="button"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : (
        /* 2. Default Header Layout */
        <div className="flex items-center gap-2 sm:gap-3">
          <Button
            className="lg:hidden size-8 sm:size-9"
            size="icon"
            variant="ghost"
            type="button"
            onClick={onToggleMobileSidebar}
          >
            <Menu className="size-4 sm:size-5" />
          </Button>
          
          <div className="min-w-0 flex-1">
            <p className="hidden sm:block text-xs uppercase tracking-[0.18em] text-muted-foreground">Website Monitoring Dashboard</p>
            <h1 className="truncate text-base font-semibold sm:text-xl md:text-2xl">Website Monitoring</h1>
          </div>

          {/* Desktop Persistent Search Input */}
          {showSearch && (
            <div className="relative hidden md:block flex-1 max-w-xs md:max-w-[180px] lg:max-w-xs">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="search-monitors"
                name="search"
                type="text"
                placeholder="Search monitors"
                value={searchQuery}
                aria-label="Search monitors"
                autoComplete="off"
                onChange={(e) => onSearchChange(e.target.value)}
                className="h-9 w-full rounded-md border border-border/70 bg-card/60 pl-9 pr-8 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all duration-200"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded focus-visible:outline-none"
                  type="button"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Mobile Search Trigger Icon Button */}
          {showSearch && (
            <Button
              onClick={() => setIsMobileSearchOpen(true)}
              size="icon"
              variant="outline"
              type="button"
              className="md:hidden size-8 sm:size-9"
              aria-label="Toggle search input"
            >
              <Search className="size-4" />
            </Button>
          )}

          {/* App Status (Live Count) */}
          <div className="hidden items-center gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-1.5 text-xs text-emerald-600 dark:text-emerald-400 sm:flex md:px-3 md:py-2 md:text-sm">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{liveCount} Up</span>
          </div>

          {/* Theme Toggle */}
          <Button onClick={toggleTheme} size="icon" variant="outline" type="button" className="size-8 sm:size-9">
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>

          {/* Add Monitor Button (Icon only on Mobile) */}
          {showAdd && (
            <Button 
              onClick={onAddMonitor} 
              type="button" 
              className="h-8 sm:h-9 px-2.5 sm:px-4 flex items-center gap-1.5"
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Add Monitor</span>
            </Button>
          )}
        </div>
      )}
    </header>
  );
}
