import React from 'react';
import { Play } from 'lucide-react';
import { APP_NAME } from '../../version';

export type WebsiteTab = 'home' | 'downloads' | 'biomes' | 'realms';

interface WebsiteNavbarProps {
  activeTab: WebsiteTab;
  onSelectTab: (tab: WebsiteTab) => void;
  onPlayNow: () => void;
}

export const WebsiteNavbar: React.FC<WebsiteNavbarProps> = ({
  activeTab,
  onSelectTab,
  onPlayNow,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#0b111a]/95 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="text-left font-display font-bold text-base sm:text-lg text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {APP_NAME}
        </button>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'home'
                ? 'text-amber-400 font-semibold underline underline-offset-8'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('downloads')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'downloads'
                ? 'text-amber-400 font-semibold underline underline-offset-8'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Downloads &amp; APKs
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('biomes')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'biomes'
                ? 'text-amber-400 font-semibold underline underline-offset-8'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Biomes &amp; Lore
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('realms')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'realms'
                ? 'text-amber-400 font-semibold underline underline-offset-8'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Multiplayer Realms
          </button>
        </nav>

        {/* Zone 3: 1 primary action button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onPlayNow}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md hover:shadow-amber-500/20 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play Now (Chrome)</span>
          </button>
        </div>
      </div>
    </header>
  );
};
